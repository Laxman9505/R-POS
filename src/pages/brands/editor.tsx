import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { EditorScreen } from "../../components/catalogue/EditorScreen";
import { TextAreaField, TextField } from "../../components/form-items";
import { ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { createBrand, getBrand, updateBrand } from "../../services/brandApi";

export default function BrandEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [ready, setReady] = useState(!id);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) {
      return;
    }
    let live = true;
    getBrand(id)
      .then((record) => {
        if (!live) {
          return;
        }
        setName(record.name);
        setDescription(record.description || "");
        setReady(true);
      })
      .catch((error) => {
        if (!live) {
          return;
        }
        toast.error(readApiError(error));
        navigate("/brands");
      });
    return () => {
      live = false;
    };
  }, [id, navigate, toast]);

  function submit() {
    const next: Record<string, string> = {};
    const trimmed = name.trim();
    if (!trimmed) {
      next.name = "Brand name is required.";
    } else if (trimmed.length > 200) {
      next.name = "Brand name is too long.";
    }
    if (description.trim().length > 2000) {
      next.description = "Description is too long.";
    }
    setErrors(next);
    if (Object.keys(next).length > 0) {
      return;
    }

    const request = { name: trimmed, description: description.trim() || null };
    setSaving(true);
    const save = id ? updateBrand(id, request) : createBrand(request);
    save
      .then(() => {
        toast.success(id ? "Brand updated." : "Brand saved.");
        navigate("/brands");
      })
      .catch((error) => {
        toast.error(readApiError(error));
        setSaving(false);
      });
  }

  if (!ready) {
    return <ScreenLoader label="Loading brand" />;
  }

  return (
    <EditorScreen
      title={id ? "Edit brand" : "Add brand"}
      backTo="/brands"
      backLabel="Brands"
      saving={saving}
      saveLabel="Save"
      onSubmit={submit}
    >
      <div className="form">
        <TextField label="Name" placeholder="Brand name" value={name} autoFocus maxLength={200} error={errors.name} onChange={setName} />
        <TextAreaField
          label="Description"
          placeholder="Describe this brand"
          value={description}
          maxLength={2000}
          hint="Optional."
          error={errors.description}
          onChange={setDescription}
        />
      </div>
    </EditorScreen>
  );
}
