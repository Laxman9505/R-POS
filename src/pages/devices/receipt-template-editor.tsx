import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { EditorScreen } from "../../components/catalogue/EditorScreen";
import { CheckboxField, Field, SelectField, TextAreaField, TextField } from "../../components/form-items";
import { ConfirmDialog, ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { useLocationAccess } from "../../hooks/useLocationAccess";
import { createReceiptTemplate, deleteReceiptTemplate, getReceiptTemplate, updateReceiptTemplate } from "../../services/deviceApi";
import { getDeviceFormData, type LocationOption } from "../../services/formDataApi";
import { COPIES, DISCOUNT_DISPLAYS, RECEIPT_STYLES, requireText, webAddress } from "./model";

type FormState = {
  name: string;
  locationId: string;
  style: string;
  headerText: string;
  footerText: string;
  websiteUrl: string;
  facebookUrl: string;
  instagram: string;
  showShopDetails: boolean;
  showAbn: boolean;
  showTaxInvoice: boolean;
  taxInvoiceLabel: string;
  showServedBy: boolean;
  servedByLabel: string;
  showTaxPerLine: boolean;
  showTaxTotal: boolean;
  discountDisplay: string;
  showDiscountPercent: boolean;
  showProductAttributes: boolean;
  hideZeroAmount: boolean;
  hideZeroQuantity: boolean;
  showBarcode: boolean;
  showLoyalty: boolean;
  showGiftCard: boolean;
  showPaymentHistory: boolean;
  bankAccountName: string;
  bankBsb: string;
  bankAccountNumber: string;
  copies: string;
  isActive: boolean;
};

const emptyForm: FormState = {
  name: "",
  locationId: "",
  style: "thermal",
  headerText: "",
  footerText: "Thank you.\nVisit Again",
  websiteUrl: "",
  facebookUrl: "",
  instagram: "",
  showShopDetails: true,
  showAbn: true,
  showTaxInvoice: false,
  taxInvoiceLabel: "TAX INVOICE",
  showServedBy: false,
  servedByLabel: "Served by",
  showTaxPerLine: false,
  showTaxTotal: true,
  discountDisplay: "total",
  showDiscountPercent: false,
  showProductAttributes: false,
  hideZeroAmount: false,
  hideZeroQuantity: false,
  showBarcode: false,
  showLoyalty: false,
  showGiftCard: false,
  showPaymentHistory: false,
  bankAccountName: "",
  bankBsb: "",
  bankAccountNumber: "",
  copies: "1",
  isActive: true,
};

const logoTypes = ["image/png", "image/jpeg", "image/gif", "image/webp"];

function readLogo(file: File) {
  return new Promise<{ base64: string; preview: string }>((resolve, reject) => {
    if (!logoTypes.includes(file.type)) {
      reject(new Error("Choose a PNG, JPG, GIF, or WEBP logo."));
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      reject(new Error("The logo must be 2MB or smaller."));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Choose a PNG, JPG, GIF, or WEBP logo."));
    reader.onload = () => {
      const result = String(reader.result || "");
      const image = new Image();
      image.onerror = () => reject(new Error("Choose a PNG, JPG, GIF, or WEBP logo."));
      image.onload = () => {
        if (image.width > 576) {
          reject(new Error("The logo must be 576px wide or less."));
          return;
        }
        const comma = result.indexOf(",");
        resolve({ base64: comma >= 0 ? result.slice(comma + 1) : result, preview: result });
      };
      image.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export default function ReceiptTemplateEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const locationAccess = useLocationAccess();
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [logoUrl, setLogoUrl] = useState("");
  const [preview, setPreview] = useState("");
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [imageDeleted, setImageDeleted] = useState(false);
  const [fileKey, setFileKey] = useState(0);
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
        if (!id && !locationAccess.all) {
          setForm((current) => (current.locationId ? current : { ...current, locationId: result.locations[0]?.id || "" }));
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
  }, [id, locationAccess.all, toast]);

  useEffect(() => {
    if (!id) {
      return;
    }
    let live = true;
    getReceiptTemplate(id)
      .then((record) => {
        if (!live) {
          return;
        }
        setForm({
          name: record.name,
          locationId: record.locationId || "",
          style: record.style,
          headerText: record.headerText || "",
          footerText: record.footerText || "",
          websiteUrl: record.websiteUrl || "",
          facebookUrl: record.facebookUrl || "",
          instagram: record.instagram || "",
          showShopDetails: record.showShopDetails,
          showAbn: record.showAbn,
          showTaxInvoice: record.showTaxInvoice,
          taxInvoiceLabel: record.taxInvoiceLabel,
          showServedBy: record.showServedBy,
          servedByLabel: record.servedByLabel,
          showTaxPerLine: record.showTaxPerLine,
          showTaxTotal: record.showTaxTotal,
          discountDisplay: record.discountDisplay,
          showDiscountPercent: record.showDiscountPercent,
          showProductAttributes: record.showProductAttributes,
          hideZeroAmount: record.hideZeroAmount,
          hideZeroQuantity: record.hideZeroQuantity,
          showBarcode: record.showBarcode,
          showLoyalty: record.showLoyalty,
          showGiftCard: record.showGiftCard,
          showPaymentHistory: record.showPaymentHistory,
          bankAccountName: record.bankAccountName || "",
          bankBsb: record.bankBsb || "",
          bankAccountNumber: record.bankAccountNumber || "",
          copies: String(record.copies),
          isActive: record.isActive,
        });
        setLogoUrl(record.logoUrl || "");
        setRecordReady(true);
      })
      .catch((error) => {
        if (!live) {
          return;
        }
        toast.error(readApiError(error));
        navigate("/devices/receipt-templates");
      });
    return () => {
      live = false;
    };
  }, [id, navigate, toast]);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function chooseLogo(file: File | undefined) {
    if (!file) {
      return;
    }
    try {
      const logo = await readLogo(file);
      setImageBase64(logo.base64);
      setFileName(file.name || "receipt-logo");
      setPreview(logo.preview);
      setImageDeleted(false);
      setErrors((current) => ({ ...current, logo: "" }));
    } catch (error) {
      setFileKey((current) => current + 1);
      setErrors((current) => ({ ...current, logo: error instanceof Error ? error.message : "Choose a PNG, JPG, GIF, or WEBP logo." }));
    }
  }

  function removeLogo() {
    setImageBase64(null);
    setFileName(null);
    setPreview("");
    setImageDeleted(true);
    setFileKey((current) => current + 1);
    setErrors((current) => ({ ...current, logo: "" }));
  }

  function submit() {
    const next: Record<string, string> = {};
    const nameError = requireText(form.name, "Name is required.", "Name is too long.");
    if (nameError) {
      next.name = nameError;
    }
    const headerError = form.headerText.trim().length > 2000 ? "Header text is too long." : "";
    if (headerError) {
      next.headerText = headerError;
    }
    const footerError = form.footerText.trim().length > 2000 ? "Footer text is too long." : "";
    if (footerError) {
      next.footerText = footerError;
    }
    const websiteError = webAddress(form.websiteUrl, "website");
    if (websiteError) {
      next.websiteUrl = websiteError;
    }
    const facebookError = webAddress(form.facebookUrl, "Facebook address");
    if (facebookError) {
      next.facebookUrl = facebookError;
    }
    if (form.instagram.trim().length > 100) {
      next.instagram = "Instagram is too long.";
    }
    const taxError = requireText(form.taxInvoiceLabel, "Tax invoice text is required.", "Tax invoice text is too long.", 50);
    if (taxError) {
      next.taxInvoiceLabel = taxError;
    }
    const servedError = requireText(form.servedByLabel, "Served by label is required.", "Served by label is too long.", 50);
    if (servedError) {
      next.servedByLabel = servedError;
    }
    if (form.bankAccountName.trim().length > 200) {
      next.bankAccountName = "Account name is too long.";
    }
    if (form.bankBsb.trim().length > 20) {
      next.bankBsb = "BSB is too long.";
    }
    if (form.bankAccountNumber.trim().length > 30) {
      next.bankAccountNumber = "Account number is too long.";
    }
    const copies = Number(form.copies);
    if (!Number.isInteger(copies) || copies < 1 || copies > 5) {
      next.copies = "Print between 1 and 5 copies.";
    }
    setErrors(next);
    if (Object.keys(next).some((key) => next[key])) {
      return;
    }

    const request = {
      name: form.name.trim(),
      locationId: form.locationId || null,
      style: form.style,
      headerText: form.headerText.trim() || null,
      footerText: form.footerText.trim() || null,
      websiteUrl: form.websiteUrl.trim() || null,
      facebookUrl: form.facebookUrl.trim() || null,
      instagram: form.instagram.trim().replace(/^@+/, "") || null,
      showShopDetails: form.showShopDetails,
      showAbn: form.showAbn,
      showTaxInvoice: form.showTaxInvoice,
      taxInvoiceLabel: form.taxInvoiceLabel.trim(),
      showServedBy: form.showServedBy,
      servedByLabel: form.servedByLabel.trim(),
      showTaxPerLine: form.showTaxPerLine,
      showTaxTotal: form.showTaxTotal,
      discountDisplay: form.discountDisplay,
      showDiscountPercent: form.showDiscountPercent,
      showProductAttributes: form.showProductAttributes,
      hideZeroAmount: form.hideZeroAmount,
      hideZeroQuantity: form.hideZeroQuantity,
      showBarcode: form.showBarcode,
      showLoyalty: form.showLoyalty,
      showGiftCard: form.showGiftCard,
      showPaymentHistory: form.showPaymentHistory,
      bankAccountName: form.bankAccountName.trim() || null,
      bankBsb: form.bankBsb.trim() || null,
      bankAccountNumber: form.bankAccountNumber.trim() || null,
      copies,
      isActive: form.isActive,
      imageBase64,
      fileName,
      isImageDeleted: imageDeleted,
    };
    setSaving(true);
    const save = id ? updateReceiptTemplate(id, request) : createReceiptTemplate(request);
    save
      .then(() => {
        toast.success(id ? "Receipt template updated." : "Receipt template saved.");
        navigate("/devices/receipt-templates");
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
      await deleteReceiptTemplate(id);
      toast.success("Receipt template deleted.");
      navigate("/devices/receipt-templates");
    } catch (error) {
      toast.error(readApiError(error));
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  const locationOptions = form.locationId && !locations.some((item) => item.id === form.locationId)
    ? [{ id: form.locationId, name: "Location", isPrimary: false }, ...locations]
    : locations;
  const shownLogo = preview || (!imageDeleted ? logoUrl : "");

  if (!ready) {
    return <ScreenLoader label="Loading receipt template" />;
  }

  return (
    <>
      <EditorScreen
        title={id ? "Edit receipt template" : "Add receipt template"}
        backTo="/devices/receipt-templates"
        backLabel="Receipt templates"
        saving={saving}
        saveLabel="Save"
        onSubmit={submit}
        onDelete={id ? () => setConfirmDelete(true) : undefined}
      >
        <div className="form setup-form">
          <p className="form-section">Template</p>
          <div className="form-row">
            <TextField label="Name" placeholder="Counter receipt" value={form.name} autoFocus maxLength={200} error={errors.name} onChange={(value) => set("name", value)} />
            <SelectField
              label="Location"
              tip="Leave this as the business default. Pick a shop only when that shop needs its own receipt."
              value={form.locationId}
              options={[
                ...(locationAccess.all || !form.locationId ? [{ value: "", label: "Business default" }] : []),
                ...locationOptions.map((item) => ({ value: item.id, label: item.name })),
              ]}
              onChange={(value) => set("locationId", value)}
            />
          </div>
          <div className="form-row">
            <SelectField
              label="Style"
              value={form.style}
              options={RECEIPT_STYLES.map((item) => ({ value: item.value, label: item.label }))}
              onChange={(value) => set("style", value)}
            />
            <SelectField
              label="Copies"
              tip="How many copies print each time."
              value={form.copies}
              options={COPIES.map((item) => ({ value: item.value, label: item.label }))}
              error={errors.copies}
              onChange={(value) => set("copies", value)}
            />
          </div>
          <Field label="Logo" tip="PNG, JPG, GIF, or WEBP. Maximum width 576px and 2MB." error={errors.logo}>
            {shownLogo ? <img className="logo-preview" src={shownLogo} alt="" /> : null}
            <div className="logo-actions">
              <input
                key={fileKey}
                className="field-control"
                type="file"
                accept="image/png,image/jpeg,image/gif,image/webp"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  void chooseLogo(file);
                }}
              />
              {shownLogo ? (
                <button type="button" className="text-btn" onClick={removeLogo}>
                  Remove logo
                </button>
              ) : null}
            </div>
          </Field>
          <CheckboxField label="Active" checked={form.isActive} onChange={(value) => set("isActive", value)} />

          <p className="form-section">Header and footer</p>
          <TextAreaField label="Header text" placeholder="Welcome" value={form.headerText} maxLength={2000} hint="Optional." error={errors.headerText} onChange={(value) => set("headerText", value)} />
          <TextAreaField label="Footer text" value={form.footerText} maxLength={2000} error={errors.footerText} onChange={(value) => set("footerText", value)} />
          <div className="form-row">
            <TextField label="Website" placeholder="https://" value={form.websiteUrl} maxLength={300} error={errors.websiteUrl} onChange={(value) => set("websiteUrl", value)} />
            <TextField label="Facebook" placeholder="https://" value={form.facebookUrl} maxLength={300} error={errors.facebookUrl} onChange={(value) => set("facebookUrl", value)} />
          </div>
          <TextField label="Instagram" placeholder="shopname" tip="The name without the web address." value={form.instagram} maxLength={100} error={errors.instagram} onChange={(value) => set("instagram", value)} />

          <p className="form-section">What to print</p>
          <div className="check-grid">
            <CheckboxField label="Show shop details" tip="Shop name, address, and phone come from the location." checked={form.showShopDetails} onChange={(value) => set("showShopDetails", value)} />
            <CheckboxField label="Show ABN" tip="The ABN is the business number on the business." checked={form.showAbn} onChange={(value) => set("showAbn", value)} />
            <CheckboxField label="Show tax invoice text" checked={form.showTaxInvoice} onChange={(value) => set("showTaxInvoice", value)} />
          </div>
          <div className="form-row">
            <TextField label="Tax invoice text" value={form.taxInvoiceLabel} maxLength={50} error={errors.taxInvoiceLabel} onChange={(value) => set("taxInvoiceLabel", value)} />
            <TextField label="Served by label" value={form.servedByLabel} maxLength={50} error={errors.servedByLabel} onChange={(value) => set("servedByLabel", value)} />
          </div>
          <div className="check-grid">
            <CheckboxField label="Show served by" checked={form.showServedBy} onChange={(value) => set("showServedBy", value)} />
            <CheckboxField label="Show tax on each line" checked={form.showTaxPerLine} onChange={(value) => set("showTaxPerLine", value)} />
            <CheckboxField label="Show tax total" checked={form.showTaxTotal} onChange={(value) => set("showTaxTotal", value)} />
            <CheckboxField label="Show discount percent" checked={form.showDiscountPercent} onChange={(value) => set("showDiscountPercent", value)} />
            <CheckboxField label="Show product attributes" checked={form.showProductAttributes} onChange={(value) => set("showProductAttributes", value)} />
            <CheckboxField label="Don't print zero dollar amounts" checked={form.hideZeroAmount} onChange={(value) => set("hideZeroAmount", value)} />
            <CheckboxField label="Don't print zero quantities" checked={form.hideZeroQuantity} onChange={(value) => set("hideZeroQuantity", value)} />
            <CheckboxField label="Show barcode" checked={form.showBarcode} onChange={(value) => set("showBarcode", value)} />
            <CheckboxField label="Show loyalty" checked={form.showLoyalty} onChange={(value) => set("showLoyalty", value)} />
            <CheckboxField label="Show gift card" checked={form.showGiftCard} onChange={(value) => set("showGiftCard", value)} />
            <CheckboxField label="Show payment history" checked={form.showPaymentHistory} onChange={(value) => set("showPaymentHistory", value)} />
          </div>
          <SelectField
            label="Discounts"
            value={form.discountDisplay}
            options={DISCOUNT_DISPLAYS.map((item) => ({ value: item.value, label: item.label }))}
            onChange={(value) => set("discountDisplay", value)}
          />

          <p className="form-section">Bank details</p>
          <TextField label="Account name" value={form.bankAccountName} maxLength={200} hint="Optional. Printed on invoice style receipts." error={errors.bankAccountName} onChange={(value) => set("bankAccountName", value)} />
          <div className="form-row">
            <TextField label="BSB" value={form.bankBsb} maxLength={20} error={errors.bankBsb} onChange={(value) => set("bankBsb", value)} />
            <TextField label="Account number" value={form.bankAccountNumber} maxLength={30} error={errors.bankAccountNumber} onChange={(value) => set("bankAccountNumber", value)} />
          </div>
        </div>
      </EditorScreen>
      <ConfirmDialog
        open={confirmDelete}
        title="Delete receipt template"
        message={`Delete ${form.name || "this receipt template"}?`}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={remove}
        onClose={() => setConfirmDelete(false)}
      />
    </>
  );
}
