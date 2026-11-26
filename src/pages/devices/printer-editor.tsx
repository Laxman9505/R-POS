import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { EditorScreen } from "../../components/catalogue/EditorScreen";
import { CheckboxField, SelectField, TextField } from "../../components/form-items";
import { ConfirmDialog, ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { createPrinter, deletePrinter, getPrinter, updatePrinter } from "../../services/deviceApi";
import { getDeviceFormData, primaryLocationId, type LocationOption, type NamedOption } from "../../services/formDataApi";
import { KINDS, addressTip, requireText } from "./model";

type FormState = {
  name: string;
  kind: string;
  locationId: string;
  printerTypeId: string;
  address: string;
  paperWidthId: string;
  isActive: boolean;
};

const emptyForm: FormState = {
  name: "",
  kind: "receipt",
  locationId: "",
  printerTypeId: "",
  address: "",
  paperWidthId: "",
  isActive: true,
};

export default function PrinterEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [printerTypes, setPrinterTypes] = useState<NamedOption[]>([]);
  const [paperWidths, setPaperWidths] = useState<NamedOption[]>([]);
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formDataReady, setFormDataReady] = useState(false);
  const [recordReady, setRecordReady] = useState(!id);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const ready = formDataReady && recordReady;

  useEffect(() => {
    let live = true;
    getDeviceFormData()
      .then((result) => {
        if (!live) {
          return;
        }
        setPrinterTypes(result.printerTypes);
        setPaperWidths(result.paperWidths);
        setLocations(result.locations);
        if (!id) {
          const locationId = primaryLocationId(result.locations);
          setForm((current) => (current.locationId ? current : { ...current, locationId }));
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
    getPrinter(id)
      .then((record) => {
        if (!live) {
          return;
        }
        setForm({
          name: record.name,
          kind: record.kind,
          locationId: record.locationId,
          printerTypeId: record.printerTypeId,
          address: record.address,
          paperWidthId: record.paperWidthId,
          isActive: record.isActive,
        });
        setRecordReady(true);
      })
      .catch((error) => {
        if (!live) {
          return;
        }
        toast.error(readApiError(error));
        navigate("/devices");
      });
    return () => {
      live = false;
    };
  }, [id, navigate, toast]);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function submit() {
    const next: Record<string, string> = {};
    const nameError = requireText(form.name, "Name is required.", "Name is too long.");
    if (nameError) {
      next.name = nameError;
    }
    if (!form.kind) {
      next.kind = "Select a printer kind.";
    }
    if (!form.locationId) {
      next.locationId = "Select a location.";
    }
    if (!form.printerTypeId) {
      next.printerTypeId = "Select a printer type.";
    }
    const addressError = requireText(form.address, "Address is required.", "Address is too long.");
    if (addressError) {
      next.address = addressError;
    }
    if (!form.paperWidthId) {
      next.paperWidthId = "Select a paper width.";
    }
    setErrors(next);
    if (Object.keys(next).length > 0) {
      return;
    }

    const request = {
      name: form.name.trim(),
      kind: form.kind,
      locationId: form.locationId,
      printerTypeId: form.printerTypeId,
      address: form.address.trim(),
      paperWidthId: form.paperWidthId,
      isActive: form.isActive,
    };
    setSaving(true);
    const save = id ? updatePrinter(id, request) : createPrinter(request);
    save
      .then(() => {
        toast.success(id ? "Printer updated." : "Printer saved.");
        navigate("/devices");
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
      await deletePrinter(id);
      toast.success("Printer deleted.");
      navigate("/devices");
    } catch (error) {
      toast.error(readApiError(error));
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  const typeName = printerTypes.find((item) => item.id === form.printerTypeId)?.name || "";
  const locationOptions = form.locationId && !locations.some((item) => item.id === form.locationId)
    ? [{ id: form.locationId, name: "Location", isPrimary: false }, ...locations]
    : locations;

  if (!ready) {
    return <ScreenLoader label="Loading printer" />;
  }

  return (
    <>
      <EditorScreen
        title={id ? "Edit printer" : "Add printer"}
        backTo="/devices"
        backLabel="Printers"
        saving={saving}
        saveLabel="Save"
        onSubmit={submit}
        onDelete={id ? () => setConfirmDelete(true) : undefined}
      >
        <div className="form setup-form">
          <div className="form-row">
            <TextField label="Name" placeholder="Counter printer" value={form.name} autoFocus maxLength={200} error={errors.name} onChange={(value) => set("name", value)} />
            <SelectField
              label="Location"
              value={form.locationId}
              options={locationOptions.map((item) => ({ value: item.id, label: item.name }))}
              error={errors.locationId}
              onChange={(value) => set("locationId", value)}
            />
          </div>
          <div className="form-row">
            <SelectField label="Kind" value={form.kind} options={KINDS} error={errors.kind} onChange={(value) => set("kind", value)} />
            <SelectField
              label="Printer type"
              value={form.printerTypeId}
              options={printerTypes.map((item) => ({ value: item.id, label: item.name }))}
              error={errors.printerTypeId}
              onChange={(value) => set("printerTypeId", value)}
            />
          </div>
          <div className="form-row">
            <TextField
              label="Address"
              placeholder={typeName === "USB" ? "Printer name" : typeName === "Bluetooth" ? "Bluetooth id" : "192.168.1.20"}
              tip={addressTip(typeName)}
              value={form.address}
              maxLength={200}
              error={errors.address}
              onChange={(value) => set("address", value)}
            />
            <SelectField
              label="Paper width"
              value={form.paperWidthId}
              options={paperWidths.map((item) => ({ value: item.id, label: item.name }))}
              error={errors.paperWidthId}
              onChange={(value) => set("paperWidthId", value)}
            />
          </div>
          <div className="form-row align-end">
            <CheckboxField label="Active" checked={form.isActive} onChange={(value) => set("isActive", value)} />
          </div>
        </div>
      </EditorScreen>
      <ConfirmDialog
        open={confirmDelete}
        title="Delete printer"
        message={`Delete ${form.name || "this printer"}? A printer used by a register cannot be deleted.`}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={remove}
        onClose={() => setConfirmDelete(false)}
      />
    </>
  );
}
