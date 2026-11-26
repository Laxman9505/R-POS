import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { EditorScreen } from "../../components/catalogue/EditorScreen";
import { CheckboxField, Field, PasswordField, SelectField, TextField } from "../../components/form-items";
import { ConfirmDialog, ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { getStaffFormData, businessPrimaryLocationId, type LocationOption, type NamedOption } from "../../services/formDataApi";
import { createStaff, deleteStaff, getStaff, updateStaff } from "../../services/staffApi";
import { requireEmail, requirePassword, requireText, requireUsername } from "./model";
import { HistoryPanel } from "../../components/catalogue/HistoryPanel";
import type { DocumentEvent } from "../../services/listApi";
import { useLocationAccess } from "../../hooks/useLocationAccess";

type FormState = {
  displayName: string;
  username: string;
  code: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  invite: boolean;
  roleId: string;
  roleName: string;
  allLocations: boolean;
  locationIds: string[];
  savedLocations: NamedOption[];
  isActive: boolean;
  isOwner: boolean;
};

const emptyForm: FormState = {
  displayName: "",
  username: "",
  code: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
  invite: true,
  roleId: "",
  roleName: "",
  allLocations: false,
  locationIds: [],
  savedLocations: [],
  isActive: true,
  isOwner: false,
};

export default function StaffEditor() {
  const locationAccess = useLocationAccess();
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [roles, setRoles] = useState<NamedOption[]>([]);
  const [locations, setLocations] = useState<LocationOption[]>([]);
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
    getStaffFormData()
      .then((result) => {
        if (!live) {
          return;
        }
        setRoles(result.roles);
        setLocations(result.locations);
        if (!id) {
          const locationId = businessPrimaryLocationId(result.locations);
          setForm((current) => (current.locationIds.length > 0 || !locationId ? current : { ...current, locationIds: [locationId] }));
        }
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
  }, [id, toast]);

  useEffect(() => {
    if (!id) {
      return;
    }
    let live = true;
    getStaff(id)
      .then((record) => {
        if (!live) {
          return;
        }
        setForm({
          displayName: record.displayName,
          username: record.username,
          code: record.code || "",
          email: record.email,
          phone: record.phone || "",
          password: "",
          confirmPassword: "",
          invite: false,
          roleId: record.roleId,
          roleName: record.roleName,
          allLocations: record.allLocations,
          locationIds: record.locationIds,
          savedLocations: record.locations,
          isActive: record.isActive,
          isOwner: record.isOwner,
        });
        setEvents(record.events);
        setRecordReady(true);
      })
      .catch((error) => {
        if (!live) {
          return;
        }
        toast.error(readApiError(error));
        navigate("/staffs");
      });
    return () => {
      live = false;
    };
  }, [id, navigate, toast]);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function toggleLocation(locationId: string) {
    setForm((current) => ({
      ...current,
      locationIds: current.locationIds.includes(locationId)
        ? current.locationIds.filter((item) => item !== locationId)
        : [...current.locationIds, locationId],
    }));
  }

  function submit() {
    const next: Record<string, string> = {};
    const nameError = requireText(form.displayName, "Name is required.", "Name is too long.");
    if (nameError) {
      next.displayName = nameError;
    }
    const usernameError = requireUsername(form.username);
    if (usernameError) {
      next.username = usernameError;
    }
    if (form.code.trim().length > 50) {
      next.code = "Code is too long.";
    }
    const emailError = requireEmail(form.email);
    if (emailError) {
      next.email = emailError;
    }
    if (form.phone.trim().length > 30) {
      next.phone = "Phone is too long.";
    }
    const passwordRequired = !id && !form.invite;
    const passwordError = requirePassword(form.password, passwordRequired);
    if (passwordError) {
      next.password = passwordError;
    } else if (form.password !== form.confirmPassword) {
      next.confirmPassword = "Passwords do not match.";
    } else if (!form.password && form.confirmPassword) {
      next.password = "Enter the password as well as the confirmation.";
    }
    if (!form.roleId) {
      next.roleId = "Select a role.";
    }
    if (!form.allLocations && form.locationIds.length === 0) {
      next.locations = "Select at least one location.";
    }
    setErrors(next);
    if (Object.keys(next).length > 0) {
      return;
    }

    const request = {
      displayName: form.displayName.trim(),
      username: form.username.trim().toLowerCase(),
      code: form.code.trim() || null,
      email: form.email.trim().toLowerCase(),
      phone: form.phone.trim() || null,
      password: form.password || null,
      confirmPassword: form.confirmPassword || null,
      invite: !id && form.invite,
      roleId: form.roleId,
      allLocations: form.allLocations,
      locationIds: form.allLocations ? [] : form.locationIds,
      isActive: form.isActive,
    };
    setSaving(true);
    const save = id ? updateStaff(id, request) : createStaff(request);
    save
      .then(() => {
        toast.success(id ? "Staff updated." : form.invite ? "Staff saved. An invite was sent." : "Staff saved.");
        navigate("/staffs");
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
      await deleteStaff(id);
      toast.success("Staff deleted.");
      navigate("/staffs");
    } catch (error) {
      toast.error(readApiError(error));
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  const roleOptions = form.roleId && !roles.some((role) => role.id === form.roleId) ? [{ id: form.roleId, name: form.roleName }, ...roles] : roles;
  const locationOptions = [
    ...locations,
    ...form.savedLocations.filter((saved) => !locations.some((location) => location.id === saved.id)),
  ];

  if (!ready) {
    return <ScreenLoader label="Loading staff" />;
  }

  return (
    <>
      <EditorScreen
        readOnly={!locationAccess.all}
        title={id ? "Edit staff" : "Add staff"}
        backTo="/staffs"
        backLabel="Staff"
        saving={saving}
        saveLabel="Save"
        onSubmit={submit}
        onDelete={id && !form.isOwner ? () => setConfirmDelete(true) : undefined}
      >
        <div className="form setup-form">
          <div className="form-row">
            <TextField
              label="Name"
              placeholder="Full name"
              value={form.displayName}
              autoFocus
              maxLength={200}
              error={errors.displayName}
              onChange={(value) => set("displayName", value)}
            />
            <TextField
              label="Username"
              placeholder="register name"
              tip="Used to sign in at the register. Each username is used once in this business."
              value={form.username}
              maxLength={50}
              error={errors.username}
              onChange={(value) => set("username", value)}
            />
          </div>
          <div className="form-row">
            <TextField
              label="Code"
              placeholder="Staff code"
              tip="Optional short code. Each code is used once."
              value={form.code}
              maxLength={50}
              error={errors.code}
              onChange={(value) => set("code", value)}
            />
            <TextField label="Phone" placeholder="Phone" type="tel" value={form.phone} maxLength={30} error={errors.phone} onChange={(value) => set("phone", value)} />
          </div>
          <div className="form-row">
            <TextField label="Email" placeholder="name@company.com" type="email" value={form.email} maxLength={200} error={errors.email} onChange={(value) => set("email", value)} />
            {form.isOwner ? (
              <TextField label="Role" value={form.roleName} readOnly />
            ) : (
              <SelectField
                label="Role"
                value={form.roleId}
                options={roleOptions.map((role) => ({ value: role.id, label: role.name }))}
                error={errors.roleId}
                onChange={(value) => set("roleId", value)}
              />
            )}
          </div>
          <div className="form-row">
            <PasswordField
              label="Password"
              placeholder={id ? "Leave blank to keep the current password" : "Optional override"}
              autoComplete="new-password"
              hint={id ? "Leave blank to keep the current password." : "Optional override. At least 8 characters, with a letter and a number."}
              value={form.password}
              error={errors.password}
              onChange={(value) => set("password", value)}
            />
            <PasswordField
              label="Confirm password"
              placeholder="Re-enter the password"
              autoComplete="new-password"
              value={form.confirmPassword}
              error={errors.confirmPassword}
              onChange={(value) => set("confirmPassword", value)}
            />
          </div>
          {id ? null : (
            <div className="form-row align-end">
              <CheckboxField
                label="Invite by email"
                tip="Email them their username and a link to set their own password."
                checked={form.invite}
                onChange={(value) => set("invite", value)}
              />
            </div>
          )}
          <div className="form-row align-end">
            <CheckboxField
              label="All locations"
              tip="This person can use every location, including locations added later."
              checked={form.allLocations}
              onChange={(value) => set("allLocations", value)}
            />
            <CheckboxField label="Active" checked={form.isActive} onChange={(value) => (form.isOwner ? undefined : set("isActive", value))} />
          </div>
          {form.allLocations ? null : (
            <Field label="Locations" error={errors.locations}>
              {locationOptions.length === 0 ? (
                <p className="calc-line">Add a location first.</p>
              ) : (
                <div className="check-row">
                  {locationOptions.map((location) => (
                    <CheckboxField
                      key={location.id}
                      label={location.name}
                      checked={form.locationIds.includes(location.id)}
                      onChange={() => toggleLocation(location.id)}
                    />
                  ))}
                </div>
              )}
            </Field>
          )}
        </div>
        {id ? <HistoryPanel events={events} /> : null}
      </EditorScreen>
      <ConfirmDialog
        open={confirmDelete}
        title="Delete staff"
        message={`Delete ${form.displayName || "this staff member"}? The login is removed when this person is not used by another business.`}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={remove}
        onClose={() => setConfirmDelete(false)}
      />
    </>
  );
}
