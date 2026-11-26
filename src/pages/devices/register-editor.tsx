import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { EditorScreen } from "../../components/catalogue/EditorScreen";
import { CheckboxField, SelectField, TextField } from "../../components/form-items";
import { ConfirmDialog, ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { createRegister, deleteRegister, getRegister, updateRegister } from "../../services/deviceApi";
import { getDeviceFormData, primaryLocationId, type DevicePrinterOption, type LocationOption } from "../../services/formDataApi";
import { requirePrefix, requireText } from "./model";

type FormState = {
  name: string;
  code: string;
  locationId: string;
  printerId: string;
  printerName: string;
  receiptPrefix: string;
  printReceipt: boolean;
  openCashDrawer: boolean;
  cashManagement: boolean;
  promptForStaff: boolean;
  isActive: boolean;
};

const emptyForm: FormState = {
  name: "",
  code: "",
  locationId: "",
  printerId: "",
  printerName: "",
  receiptPrefix: "",
  printReceipt: true,
  openCashDrawer: true,
  cashManagement: true,
  promptForStaff: false,
  isActive: true,
};

export default function RegisterEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const [printers, setPrinters] = useState<DevicePrinterOption[]>([]);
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
        setLocations(result.locations);
        setPrinters(result.printers);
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
    getRegister(id)
      .then((record) => {
        if (!live) {
          return;
        }
        setForm({
          name: record.name,
          code: record.code || "",
          locationId: record.locationId,
          printerId: record.printerId || "",
          printerName: record.printerName || "",
          receiptPrefix: record.receiptPrefix || "",
          printReceipt: record.printReceipt,
          openCashDrawer: record.openCashDrawer,
          cashManagement: record.cashManagement,
          promptForStaff: record.promptForStaff,
          isActive: record.isActive,
        });
        setRecordReady(true);
      })
      .catch((error) => {
        if (!live) {
          return;
        }
        toast.error(readApiError(error));
        navigate("/devices/registers");
      });
    return () => {
      live = false;
    };
  }, [id, navigate, toast]);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function changeLocation(locationId: string) {
    setForm((current) => ({
      ...current,
      locationId,
      printerId: printers.some((item) => item.id === current.printerId && item.locationId.toLowerCase() === locationId.toLowerCase() && item.kind === "receipt") ? current.printerId : "",
    }));
  }

  function submit() {
    const next: Record<string, string> = {};
    const nameError = requireText(form.name, "Name is required.", "Name is too long.");
    if (nameError) {
      next.name = nameError;
    }
    if (form.code.trim().length > 50) {
      next.code = "Code is too long.";
    }
    const prefixError = requirePrefix(form.receiptPrefix);
    if (prefixError) {
      next.receiptPrefix = prefixError;
    }
    if (!form.locationId) {
      next.locationId = "Select a location.";
    }
    setErrors(next);
    if (Object.keys(next).length > 0) {
      return;
    }

    const request = {
      name: form.name.trim(),
      code: form.code.trim().toLowerCase() || null,
      locationId: form.locationId,
      printerId: form.printerId || null,
      receiptPrefix: form.receiptPrefix.trim().toLowerCase() || null,
      printReceipt: form.printReceipt,
      openCashDrawer: form.openCashDrawer,
      cashManagement: form.cashManagement,
      promptForStaff: form.promptForStaff,
      isActive: form.isActive,
    };
    setSaving(true);
    const save = id ? updateRegister(id, request) : createRegister(request);
    save
      .then(() => {
        toast.success(id ? "Register updated." : "Register saved.");
        navigate("/devices/registers");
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
      await deleteRegister(id);
      toast.success("Register deleted.");
      navigate("/devices/registers");
    } catch (error) {
      toast.error(readApiError(error));
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  const receiptPrinters = printers.filter((item) => item.kind === "receipt" && item.locationId.toLowerCase() === form.locationId.toLowerCase());
  const printerOptions = form.printerId && !receiptPrinters.some((item) => item.id === form.printerId)
    ? [{ id: form.printerId, name: form.printerName || "Printer" }, ...receiptPrinters]
    : receiptPrinters;
  const locationOptions = form.locationId && !locations.some((item) => item.id === form.locationId)
    ? [{ id: form.locationId, name: "Location", isPrimary: false }, ...locations]
    : locations;

  if (!ready) {
    return <ScreenLoader label="Loading register" />;
  }

  return (
    <>
      <EditorScreen
        title={id ? "Edit register" : "Add register"}
        backTo="/devices/registers"
        backLabel="Registers"
        saving={saving}
        saveLabel="Save"
        onSubmit={submit}
        onDelete={id ? () => setConfirmDelete(true) : undefined}
      >
        <div className="form setup-form">
          <div className="form-row">
            <TextField label="Name" placeholder="Front counter" value={form.name} autoFocus maxLength={200} error={errors.name} onChange={(value) => set("name", value)} />
            <TextField
              label="Code"
              placeholder="register_1"
              tip="Optional short code. Each code is used once at this location."
              value={form.code}
              maxLength={50}
              error={errors.code}
              onChange={(value) => set("code", value)}
            />
          </div>
          <div className="form-row">
            <TextField
              label="Receipt prefix"
              placeholder="fc"
              tip="Printed at the start of receipt numbers from this till, so two registers are easy to tell apart."
              value={form.receiptPrefix}
              maxLength={10}
              error={errors.receiptPrefix}
              onChange={(value) => set("receiptPrefix", value)}
            />
          </div>
          <div className="form-row">
            <SelectField
              label="Location"
              value={form.locationId}
              options={locationOptions.map((item) => ({ value: item.id, label: item.name }))}
              error={errors.locationId}
              onChange={changeLocation}
            />
            <SelectField
              label="Receipt printer"
              tip="A receipt printer at this location. Leave blank until the printer is set up."
              value={form.printerId}
              options={[{ value: "", label: "No printer" }, ...printerOptions.map((item) => ({ value: item.id, label: item.name }))]}
              onChange={(value) => set("printerId", value)}
            />
          </div>
          <div className="form-row align-end">
            <CheckboxField
              label="Print receipt"
              tip="Print a receipt when a sale is finished."
              checked={form.printReceipt}
              onChange={(value) => set("printReceipt", value)}
            />
            <CheckboxField
              label="Open cash drawer"
              tip="Opens the drawer on a cash sale. The drawer is plugged into the receipt printer."
              checked={form.openCashDrawer}
              onChange={(value) => set("openCashDrawer", value)}
            />
          </div>
          <div className="form-row align-end">
            <CheckboxField
              label="Cash management"
              tip="This till tracks an opening float and a cash-up. Turn it off for a card-only lane."
              checked={form.cashManagement}
              onChange={(value) => set("cashManagement", value)}
            />
            <CheckboxField
              label="Ask who is serving"
              tip="After each sale, ask which staff member is taking the next one. Use this when several people share the till."
              checked={form.promptForStaff}
              onChange={(value) => set("promptForStaff", value)}
            />
          </div>
          <div className="form-row align-end">
            <CheckboxField label="Active" checked={form.isActive} onChange={(value) => set("isActive", value)} />
          </div>
        </div>
      </EditorScreen>
      <ConfirmDialog
        open={confirmDelete}
        title="Delete register"
        message={`Delete ${form.name || "this register"}? A register used by a device cannot be deleted.`}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={remove}
        onClose={() => setConfirmDelete(false)}
      />
    </>
  );
}
