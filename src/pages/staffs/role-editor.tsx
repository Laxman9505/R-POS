import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { EditorScreen } from "../../components/catalogue/EditorScreen";
import { CheckboxField, TextField } from "../../components/form-items";
import { ConfirmDialog, ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { getRoleFormData, type PermissionOption } from "../../services/formDataApi";
import { createRole, deleteRole, getRole, updateRole } from "../../services/roleApi";
import { requireText } from "./model";
import { PermissionPicker } from "./PermissionPicker";
import { HistoryPanel } from "../../components/catalogue/HistoryPanel";
import type { DocumentEvent } from "../../services/listApi";
import { useLocationAccess } from "../../hooks/useLocationAccess";

type FormState = {
  name: string;
  code: string;
  isActive: boolean;
  permissionIds: string[];
  isSystem: boolean;
  isLocked: boolean;
};

const emptyForm: FormState = {
  name: "",
  code: "",
  isActive: true,
  permissionIds: [],
  isSystem: false,
  isLocked: false,
};

export default function RoleEditor() {
  const locationAccess = useLocationAccess();
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [permissions, setPermissions] = useState<PermissionOption[]>([]);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formDataReady, setFormDataReady] = useState(false);
  const [recordReady, setRecordReady] = useState(!id);
  const [events, setEvents] = useState<DocumentEvent[]>([]);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const ready = formDataReady && recordReady;

  useEffect(() => {
    let live = true;
    getRoleFormData()
      .then((result) => {
        if (!live) {
          return;
        }
        setPermissions(result.permissions);
        setFormDataReady(true);
      })
      .catch((error) => {
        if (!live) {
          return;
        }
        toast.error(readApiError(error));
        setFormDataReady(true);
      });
    return () => {
      live = false;
    };
  }, [toast]);

  useEffect(() => {
    if (!id) {
      return;
    }
    let live = true;
    getRole(id)
      .then((record) => {
        if (!live) {
          return;
        }
        setForm({
          name: record.name,
          code: record.code || "",
          isActive: record.isActive,
          permissionIds: record.permissionIds,
          isSystem: record.isSystem,
          isLocked: record.isLocked,
        });
        setEvents(record.events);
        setRecordReady(true);
      })
      .catch((error) => {
        if (!live) {
          return;
        }
        toast.error(readApiError(error));
        navigate("/staffs/roles");
      });
    return () => {
      live = false;
    };
  }, [id, navigate, toast]);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function submit() {
    if (form.isLocked) {
      toast.error("This role is locked.");
      return;
    }
    const next: Record<string, string> = {};
    const nameError = requireText(form.name, "Role name is required.", "Role name is too long.");
    if (nameError) {
      next.name = nameError;
    }
    if (form.code.trim().length > 50) {
      next.code = "Role code is too long.";
    }
    setErrors(next);
    if (Object.keys(next).length > 0) {
      return;
    }

    const request = {
      name: form.name.trim(),
      code: form.code.trim() || null,
      isActive: form.isActive,
      permissionIds: form.permissionIds,
    };
    setSaving(true);
    const save = id ? updateRole(id, request) : createRole(request);
    save
      .then(() => {
        toast.success(id ? "Role updated." : "Role saved.");
        navigate("/staffs/roles");
      })
      .catch((error) => {
        toast.error(readApiError(error));
        setSaving(false);
      });
  }

  async function remove() {
    if (!id) {
      return;
    }
    setDeleting(true);
    try {
      await deleteRole(id);
      toast.success("Role deleted.");
      navigate("/staffs/roles");
    } catch (error) {
      toast.error(readApiError(error));
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  if (!ready) {
    return <ScreenLoader label="Loading role" />;
  }

  return (
    <>
      <EditorScreen
        readOnly={!locationAccess.all}
        wide
        title={id ? "Edit role" : "Add role"}
        backTo="/staffs/roles"
        backLabel="Roles"
        saving={saving}
        saveLabel="Save"
        onSubmit={submit}
        onDelete={id && !form.isSystem ? () => setConfirmDelete(true) : undefined}
      >
        <div className="form setup-form">
          <div className="form-row">
            <TextField
              label="Name"
              placeholder="Role name"
              value={form.name}
              autoFocus
              readOnly={form.isLocked}
              maxLength={200}
              error={errors.name}
              onChange={(value) => set("name", value)}
            />
            <TextField
              label="Code"
              placeholder="Role code"
              tip="Optional. Each code is used once. Admin, Manager, and Cashier keep their codes."
              value={form.code}
              readOnly={form.isSystem || form.isLocked}
              maxLength={50}
              error={errors.code}
              onChange={(value) => set("code", value)}
            />
          </div>
          <div className="form-row align-end">
            <CheckboxField label="Active" checked={form.isActive} onChange={(value) => (form.isLocked ? undefined : set("isActive", value))} />
          </div>
        </div>
        <PermissionPicker
          permissions={permissions}
          selected={form.permissionIds}
          readOnly={form.isLocked || !locationAccess.all}
          onChange={(ids) => set("permissionIds", ids)}
        />
        {id ? <HistoryPanel events={events} /> : null}
      </EditorScreen>
      <ConfirmDialog
        open={confirmDelete}
        title="Delete role"
        message={`Delete ${form.name || "this role"}? This stays blocked while staff still use it.`}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={remove}
        onClose={() => setConfirmDelete(false)}
      />
    </>
  );
}
