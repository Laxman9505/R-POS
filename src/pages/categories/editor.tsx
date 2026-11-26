import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { EditorScreen } from "../../components/catalogue/EditorScreen";
import { SelectField, TextField } from "../../components/form-items";
import { ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { createCategory, getCategory, updateCategory } from "../../services/categoryApi";
import { getCategoryFormData, type CategoryOption } from "../../services/formDataApi";

type FormState = {
  name: string;
  parentCategoryId: string;
  sortOrder: string;
};

const emptyForm: FormState = { name: "", parentCategoryId: "", sortOrder: "0" };

export default function CategoryEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState<FormState>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [parents, setParents] = useState<CategoryOption[]>([]);
  const [formDataReady, setFormDataReady] = useState(false);
  const [recordReady, setRecordReady] = useState(!id);
  const [saving, setSaving] = useState(false);
  const ready = formDataReady && recordReady;

  useEffect(() => {
    let live = true;
    getCategoryFormData()
      .then((result) => {
        if (live) {
          setParents(result.parentCategories);
          setFormDataReady(true);
        }
      })
      .catch((error) => {
        if (live) {
          toast.error(readApiError(error));
          setFormDataReady(true);
        }
      });

    if (!id) {
      return () => {
        live = false;
      };
    }

    getCategory(id)
      .then((record) => {
        if (!live) {
          return;
        }
        setForm({
          name: record.name,
          parentCategoryId: record.parentCategoryId || "",
          sortOrder: String(record.sortOrder),
        });
        setRecordReady(true);
      })
      .catch((error) => {
        if (!live) {
          return;
        }
        toast.error(readApiError(error));
        navigate("/categories");
      });

    return () => {
      live = false;
    };
  }, [id, navigate, toast]);

  const options = useMemo(() => {
    const blocked = descendantIds(parents, id);
    const choices = parents
      .filter((item) => !blocked.has(item.id))
      .map((item) => ({ value: item.id, label: item.parentName ? `${item.parentName} / ${item.name}` : item.name }));
    return [{ value: "", label: "No parent" }, ...choices];
  }, [parents, id]);

  function submit() {
    const next: Record<string, string> = {};
    const name = form.name.trim();
    if (!name) {
      next.name = "Category name is required.";
    } else if (name.length > 200) {
      next.name = "Category name is too long.";
    }
    if (form.sortOrder !== "" && !/^\d+$/.test(form.sortOrder)) {
      next.sortOrder = "Sort order must be a whole number.";
    }
    setErrors(next);
    if (Object.keys(next).length > 0) {
      return;
    }

    const request = {
      name,
      parentCategoryId: form.parentCategoryId || null,
      sortOrder: Number(form.sortOrder || 0),
    };

    setSaving(true);
    const save = id ? updateCategory(id, request) : createCategory(request);
    save
      .then(() => {
        toast.success(id ? "Category updated." : "Category saved.");
        navigate("/categories");
      })
      .catch((error) => {
        toast.error(readApiError(error));
        setSaving(false);
      });
  }

  if (!ready) {
    return <ScreenLoader label="Loading category" />;
  }

  return (
    <EditorScreen
      title={id ? "Edit category" : "Add category"}
      backTo="/categories"
      backLabel="Categories"
      saving={saving}
      saveLabel="Save"
      onSubmit={submit}
    >
      <div className="form">
        <TextField
          label="Name"
          placeholder="Category name"
          value={form.name}
          autoFocus
          maxLength={200}
          error={errors.name}
          onChange={(name) => setForm((current) => ({ ...current, name }))}
        />
        <SelectField
          label="Parent category"
          placeholder="Select a parent category"
          value={form.parentCategoryId}
          options={options.filter((item) => item.value !== "")}
          hint="Leave this empty for a top-level category."
          error={errors.parentCategoryId}
          onChange={(parentCategoryId) => setForm((current) => ({ ...current, parentCategoryId }))}
        />
        <TextField
          label="Sort order"
          placeholder="0"
          type="number"
          value={form.sortOrder}
          hint="Lower numbers appear first."
          error={errors.sortOrder}
          onChange={(sortOrder) => setForm((current) => ({ ...current, sortOrder }))}
        />
      </div>
    </EditorScreen>
  );
}

function descendantIds(categories: CategoryOption[], selfId?: string) {
  const blocked = new Set<string>();
  if (!selfId) {
    return blocked;
  }

  const children = new Map<string, string[]>();
  categories.forEach((category) => {
    if (!category.parentCategoryId) {
      return;
    }
    const list = children.get(category.parentCategoryId) ?? [];
    list.push(category.id);
    children.set(category.parentCategoryId, list);
  });

  const stack = [selfId];
  blocked.add(selfId);
  while (stack.length > 0) {
    const current = stack.pop() as string;
    (children.get(current) ?? []).forEach((child) => {
      if (!blocked.has(child)) {
        blocked.add(child);
        stack.push(child);
      }
    });
  }

  return blocked;
}
