import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { EditorScreen } from "../../components/catalogue/EditorScreen";
import { CheckboxField, Field, SelectField, TextField } from "../../components/form-items";
import { ConfirmDialog, ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { createPosDevice, deletePosDevice, getPosDevice, updatePosDevice } from "../../services/deviceApi";
import { getDeviceFormData, type DeviceRegisterOption } from "../../services/formDataApi";
import { LAYOUTS, PLATFORMS, requireDeviceCode, requireText } from "./model";

type FormState = {
  name: string;
  deviceCode: string;
  deviceIdentifier: string;
  platform: string;
  layoutDirection: string;
  lockScreenMinutes: string;
  showProductImage: boolean;
  showPriceOnTiles: boolean;
  newItemsAtTop: boolean;
  loginWithPin: boolean;
  loginWithRfid: boolean;
  stockLocation: string;
  registerId: string;
  registerName: string;
  locationName: string;
  isActive: boolean;
};

const emptyForm: FormState = {
  name: "",
  deviceCode: "",
  deviceIdentifier: "",
  platform: "windows",
  layoutDirection: "ltr",
  lockScreenMinutes: "",
  showProductImage: true,
  showPriceOnTiles: true,
  newItemsAtTop: false,
  loginWithPin: true,
  loginWithRfid: false,
  stockLocation: "",
  registerId: "",
  registerName: "",
  locationName: "",
  isActive: true,
};

export default function PosDeviceEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [registers, setRegisters] = useState<DeviceRegisterOption[]>([]);
  const [locations, setLocations] = useState<Record<string, string>>({});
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
        setRegisters(result.registers);
        setLocations(Object.fromEntries(result.locations.map((item) => [item.id, item.name])));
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
    getPosDevice(id)
      .then((record) => {
        if (!live) {
          return;
        }
        setForm({
          name: record.name,
          deviceCode: record.deviceCode || "",
          deviceIdentifier: record.deviceIdentifier,
          platform: record.platform || "windows",
          layoutDirection: record.layoutDirection || "ltr",
          lockScreenMinutes: record.lockScreenMinutes ? String(record.lockScreenMinutes) : "",
          showProductImage: record.showProductImage,
          showPriceOnTiles: record.showPriceOnTiles,
          newItemsAtTop: record.newItemsAtTop,
          loginWithPin: record.loginWithPin,
          loginWithRfid: record.loginWithRfid,
          stockLocation: record.stockLocation || "",
          registerId: record.registerId,
          registerName: record.registerName,
          locationName: record.locationName,
          isActive: record.isActive,
        });
        setRecordReady(true);
      })
      .catch((error) => {
        if (!live) {
          return;
        }
        toast.error(readApiError(error));
        navigate("/devices/pos-devices");
      });
    return () => {
      live = false;
    };
  }, [id, navigate, toast]);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function changeRegister(registerId: string) {
    const register = registers.find((item) => item.id === registerId);
    setForm((current) => ({
      ...current,
      registerId,
      locationName: register ? locations[register.locationId] || current.locationName : "",
    }));
  }

  function submit() {
    const next: Record<string, string> = {};
    const nameError = requireText(form.name, "Name is required.", "Name is too long.");
    if (nameError) {
      next.name = nameError;
    }
    const codeError = requireDeviceCode(form.deviceCode);
    if (codeError) {
      next.deviceCode = codeError;
    }
    const identifierError = requireText(form.deviceIdentifier, "Device identifier is required.", "Device identifier is too long.", 100);
    if (identifierError) {
      next.deviceIdentifier = identifierError;
    }
    if (!form.platform) {
      next.platform = "Select Windows or Android.";
    }
    if (!form.layoutDirection) {
      next.layoutDirection = "Select a screen layout.";
    }
    const minutes = form.lockScreenMinutes.trim();
    const lockMinutes = minutes ? Number(minutes) : null;
    if (minutes && (lockMinutes == null || !Number.isInteger(lockMinutes) || lockMinutes < 1 || lockMinutes > 480)) {
      next.lockScreenMinutes = "Use 1 to 480 minutes, or leave it blank.";
    }
    if (!form.loginWithPin && !form.loginWithRfid) {
      next.login = "Choose PIN, RFID, or both.";
    }
    if (form.stockLocation.trim().length > 200) {
      next.stockLocation = "Stock location is too long.";
    }
    if (!form.registerId) {
      next.registerId = "Select a register.";
    }
    setErrors(next);
    if (Object.keys(next).length > 0) {
      return;
    }

    const request = {
      name: form.name.trim(),
      deviceCode: form.deviceCode.trim().toLowerCase(),
      deviceIdentifier: form.deviceIdentifier.trim(),
      platform: form.platform,
      layoutDirection: form.layoutDirection,
      lockScreenMinutes: lockMinutes,
      showProductImage: form.showProductImage,
      showPriceOnTiles: form.showPriceOnTiles,
      newItemsAtTop: form.newItemsAtTop,
      loginWithPin: form.loginWithPin,
      loginWithRfid: form.loginWithRfid,
      stockLocation: form.stockLocation.trim() || null,
      registerId: form.registerId,
      isActive: form.isActive,
    };
    setSaving(true);
    const save = id ? updatePosDevice(id, request) : createPosDevice(request);
    save
      .then(() => {
        toast.success(id ? "Device updated." : "Device saved.");
        navigate("/devices/pos-devices");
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
      await deletePosDevice(id);
      toast.success("Device deleted.");
      navigate("/devices/pos-devices");
    } catch (error) {
      toast.error(readApiError(error));
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  const registerOptions = form.registerId && !registers.some((item) => item.id === form.registerId)
    ? [{ id: form.registerId, name: form.registerName || "Register", locationId: "" }, ...registers]
    : registers;
  const selected = registers.find((item) => item.id === form.registerId);
  const locationName = selected ? locations[selected.locationId] || form.locationName : form.locationName;

  if (!ready) {
    return <ScreenLoader label="Loading device" />;
  }

  return (
    <>
      <EditorScreen
        title={id ? "Edit device" : "Add device"}
        backTo="/devices/pos-devices"
        backLabel="POS devices"
        saving={saving}
        saveLabel="Save"
        onSubmit={submit}
        onDelete={id ? () => setConfirmDelete(true) : undefined}
      >
        <div className="form setup-form">
          <div className="form-row">
            <TextField label="Name" placeholder="Front counter PC" value={form.name} autoFocus maxLength={200} error={errors.name} onChange={(value) => set("name", value)} />
            <TextField
              label="Device code"
              placeholder="front-pc"
              tip="A short code for this machine. Each code is used once in this business."
              value={form.deviceCode}
              maxLength={50}
              error={errors.deviceCode}
              onChange={(value) => set("deviceCode", value)}
            />
          </div>
          <div className="form-row">
            <TextField
              label="Identifier"
              placeholder="Machine id"
              tip="The id this computer or tablet sends when it signs in. Each identifier is used once in this business."
              value={form.deviceIdentifier}
              maxLength={100}
              error={errors.deviceIdentifier}
              onChange={(value) => set("deviceIdentifier", value)}
            />
            <SelectField
              label="Platform"
              value={form.platform}
              options={PLATFORMS.map((item) => ({ value: item.value, label: item.label }))}
              error={errors.platform}
              onChange={(value) => set("platform", value)}
            />
          </div>
          <div className="form-row">
            <SelectField
              label="Register"
              value={form.registerId}
              options={registerOptions.map((item) => ({ value: item.id, label: item.name }))}
              error={errors.registerId}
              onChange={changeRegister}
            />
            <TextField label="Location" value={locationName} readOnly />
          </div>
          <div className="form-row">
            <SelectField
              label="Screen layout"
              tip="Which way the POS screen is arranged on this device."
              value={form.layoutDirection}
              options={LAYOUTS.map((item) => ({ value: item.value, label: item.label }))}
              error={errors.layoutDirection}
              onChange={(value) => set("layoutDirection", value)}
            />
            <TextField
              label="Lock screen after"
              type="number"
              placeholder="Minutes"
              tip="Minutes of inactivity before this screen locks. Leave blank to keep it open."
              value={form.lockScreenMinutes}
              error={errors.lockScreenMinutes}
              onChange={(value) => set("lockScreenMinutes", value)}
            />
          </div>
          <div className="form-row">
            <TextField
              label="Stock location"
              placeholder="Main warehouse"
              tip="The stock this device sells from. This is separate from the shop on the register."
              value={form.stockLocation}
              maxLength={200}
              error={errors.stockLocation}
              onChange={(value) => set("stockLocation", value)}
            />
          </div>
          <div className="form-row align-end">
            <CheckboxField
              label="Show product image"
              tip="Show the product photo on each product card."
              checked={form.showProductImage}
              onChange={(value) => set("showProductImage", value)}
            />
            <CheckboxField
              label="Show price on menu tiles"
              tip="Show the price on each product tile."
              checked={form.showPriceOnTiles}
              onChange={(value) => set("showPriceOnTiles", value)}
            />
          </div>
          <div className="form-row align-end">
            <CheckboxField
              label="New items at top of cart"
              tip="Put the latest scanned item at the top of the cart."
              checked={form.newItemsAtTop}
              onChange={(value) => set("newItemsAtTop", value)}
            />
            <CheckboxField
              label="Active"
              tip="Only one device on a register can be active. Turn the other one off first."
              checked={form.isActive}
              onChange={(value) => set("isActive", value)}
            />
          </div>
          <Field label="Staff sign-in" error={errors.login} tip="Ways staff can sign in on this device. PIN and RFID can both be on.">
            <div className="check-row">
              <CheckboxField label="PIN" checked={form.loginWithPin} onChange={(value) => set("loginWithPin", value)} />
              <CheckboxField label="RFID" checked={form.loginWithRfid} onChange={(value) => set("loginWithRfid", value)} />
            </div>
          </Field>
        </div>
      </EditorScreen>
      <ConfirmDialog
        open={confirmDelete}
        title="Delete device"
        message={`Delete ${form.name || "this device"}? The register and its sales stay.`}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={remove}
        onClose={() => setConfirmDelete(false)}
      />
    </>
  );
}
