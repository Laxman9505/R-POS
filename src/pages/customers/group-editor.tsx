import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { EditorScreen } from "../../components/catalogue/EditorScreen";
import { CheckboxField, TextAreaField, TextField } from "../../components/form-items";
import { ConfirmDialog, ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { createCustomerGroup, deleteCustomerGroup, getCustomerGroup, updateCustomerGroup } from "../../services/customerApi";
import { buildGroup, emptyGroup, groupFromRecord, type GroupForm } from "./model";

export default function GroupEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState<GroupForm>(emptyGroup());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [ready, setReady] = useState(!id);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!id) {
      return;
    }
    let live = true;
    getCustomerGroup(id)
      .then((record) => {
        if (!live) {
          return;
        }
        setForm(groupFromRecord(record));
        setReady(true);
      })
      .catch((error) => {
        if (!live) {
          return;
        }
        toast.error(readApiError(error));
        navigate("/customers/groups");
      });
    return () => {
      live = false;
    };
  }, [id, navigate, toast]);

  function set<K extends keyof GroupForm>(key: K, value: GroupForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function submit() {
    const built = buildGroup(form);
    setErrors(built.errors);
    if (Object.keys(built.errors).length > 0) {
      toast.error(Object.values(built.errors)[0]);
      return;
    }
    setSaving(true);
    const save = id ? updateCustomerGroup(id, built.request) : createCustomerGroup(built.request);
    save
      .then(() => {
        toast.success(id ? "Customer group updated." : "Customer group saved.");
        navigate("/customers/groups");
      })
      .catch((error) => {
        const message = readApiError(error);
        toast.error(message);
        if (message.toLowerCase().includes("name")) {
          setErrors({ name: message });
        } else if (message.toLowerCase().includes("code")) {
          setErrors({ code: message });
        } else if (message.toLowerCase().includes("default")) {
          setErrors({ isDefault: message });
        }
        setSaving(false);
      });
  }

  async function remove() {
    if (!id) {
      return;
    }
    setDeleting(true);
    try {
      await deleteCustomerGroup(id);
      toast.success("Customer group deleted.");
      navigate("/customers/groups");
    } catch (error) {
      toast.error(readApiError(error));
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  if (!ready) {
    return <ScreenLoader label="Loading customer group" />;
  }

  return (
    <>
      <EditorScreen
        title={id ? "Edit customer group" : "Add customer group"}
        backTo="/customers/groups"
        backLabel="Customer groups"
        saving={saving}
        saveLabel="Save"
        onSubmit={submit}
        onDelete={id ? () => setConfirmDelete(true) : undefined}
      >
        <div className="form">
          <div className="form-row">
            <TextField label="Name" placeholder="Group name" value={form.name} autoFocus maxLength={200} error={errors.name} onChange={(value) => set("name", value)} />
            <TextField label="Code" placeholder="Group code" tip="A short code for this group. Leave blank if you do not use one." value={form.code} maxLength={50} error={errors.code} onChange={(value) => set("code", value)} />
          </div>
          <TextAreaField label="Description" placeholder="Describe this group" value={form.description} maxLength={2000} error={errors.description} onChange={(value) => set("description", value)} />
          <div className="form-row">
            <TextField
              label="Discount %"
              placeholder="0"
              type="number"
              value={form.discountPercent}
              tip="Percent off for customers in this group. Leave blank for none. It does not replace a special price."
              error={errors.discountPercent}
              onChange={(value) => set("discountPercent", value)}
            />
            <TextField label="Sort order" placeholder="0" type="number" tip="Lower numbers are shown first in the group list." value={form.sortOrder} error={errors.sortOrder} onChange={(value) => set("sortOrder", value)} />
          </div>
          <div className="check-grid">
            <CheckboxField label="Active group" tip="Turn this off to keep the group on file without offering it on new customers." checked={form.isActive} onChange={(value) => set("isActive", value)} />
            <CheckboxField label="Default group" tip="New customers can start in this group. Only one default is kept." checked={form.isDefault} onChange={(value) => set("isDefault", value)} />
          </div>
          {errors.isDefault ? <p className="field-error">{errors.isDefault}</p> : null}
        </div>
      </EditorScreen>
      <ConfirmDialog
        open={confirmDelete}
        title="Delete customer group"
        message={`Delete ${form.name || "this group"}? This stays blocked while customers or special prices still use it.`}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={remove}
        onClose={() => setConfirmDelete(false)}
      />
    </>
  );
}
