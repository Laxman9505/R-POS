import { useState } from "react";
import { Button, CheckboxField, Field, SelectField, TextField } from "../../components/form-items";
import { ConfirmDialog, Panel, Sheet, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { readFileBase64 } from "../../helpers/download";
import type { GiftCardFormData } from "../../services/formDataApi";
import { createGiftCardDesign, deleteGiftCardDesign, updateGiftCardDesign, type GiftCardDesign } from "../../services/giftCardApi";
import { moneyText } from "../inventory/model";
import { GiftCardFace } from "./bits";
import { themeOf } from "./model";

type Props = { data: GiftCardFormData; onChanged: () => void };

type DesignForm = {
  name: string;
  group: string;
  theme: string;
  amounts: string;
  allowCustom: boolean;
  sortOrder: string;
  isActive: boolean;
  imageBase64: string | null;
  fileName: string | null;
  preview: string | null;
  isImageDeleted: boolean;
};

function formFrom(design: GiftCardDesign | null, count: number): DesignForm {
  return {
    name: design?.name ?? "",
    group: design?.group ?? "everyday",
    theme: design?.theme ?? "teal",
    amounts: design ? design.amounts.join(", ") : "25, 50, 100",
    allowCustom: design?.allowCustom ?? true,
    sortOrder: String(design?.sortOrder ?? count),
    isActive: design?.isActive ?? true,
    imageBase64: null,
    fileName: null,
    preview: design?.imageUrl ?? null,
    isImageDeleted: false,
  };
}

function amountsFrom(text: string) {
  return text
    .split(/[,\s]+/)
    .map((value) => value.replace("$", ""))
    .filter(Boolean)
    .map(Number);
}

export function DesignList({ data, onChanged }: Props) {
  const toast = useToast();
  const [editing, setEditing] = useState<GiftCardDesign | "new" | null>(null);
  const [form, setForm] = useState<DesignForm>(formFrom(null, 0));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [fileKey, setFileKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState<GiftCardDesign | null>(null);
  const manage = data.canManageSetup;

  function open(design: GiftCardDesign | null) {
    setEditing(design ?? "new");
    setForm(formFrom(design, data.designs.length));
    setErrors({});
    setFileKey((key) => key + 1);
  }

  async function choosePicture(file: File | undefined) {
    if (!file) {
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors({ ...errors, picture: "The picture must be 5MB or smaller." });
      setFileKey((key) => key + 1);
      return;
    }
    const base64 = await readFileBase64(file);
    setForm({ ...form, imageBase64: base64, fileName: file.name, preview: URL.createObjectURL(file), isImageDeleted: false });
    setErrors({ ...errors, picture: "" });
  }

  async function save() {
    const amounts = amountsFrom(form.amounts);
    const found: Record<string, string> = {};
    if (!form.name.trim()) {
      found.name = "Design name is required.";
    }
    if (amounts.some((value) => !Number.isFinite(value) || value <= 0)) {
      found.amounts = "Enter amounts like 25, 50, 100.";
    } else if (amounts.length > 8) {
      found.amounts = "A design can have up to 8 preset amounts.";
    } else if (amounts.length === 0 && !form.allowCustom) {
      found.amounts = "Add a preset amount or allow a custom amount.";
    }
    setErrors(found);
    if (Object.keys(found).length > 0 || !editing) {
      return;
    }
    const request = {
      name: form.name.trim(),
      group: form.group,
      theme: form.theme,
      amounts,
      allowCustom: form.allowCustom,
      sortOrder: Number(form.sortOrder) || 0,
      isActive: form.isActive,
      imageBase64: form.imageBase64,
      fileName: form.fileName,
      isImageDeleted: form.isImageDeleted,
    };
    setBusy(true);
    try {
      if (editing === "new") {
        await createGiftCardDesign(request);
        toast.success("Design saved.");
      } else {
        await updateGiftCardDesign(editing.id, request);
        toast.success("Design updated.");
      }
      setEditing(null);
      onChanged();
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!deleting) {
      return;
    }
    setBusy(true);
    try {
      await deleteGiftCardDesign(deleting.id);
      toast.success("Design deleted.");
      setDeleting(null);
      onChanged();
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setBusy(false);
    }
  }

  const editingDesign = editing && editing !== "new" ? editing : null;

  return (
    <>
      <Panel
        title="Card designs"
        note="Designs give e-gift cards their colour, picture and preset amounts. Turned-off designs stay on cards already sent."
        action={
          manage ? (
            <Button variant="primary" onClick={() => open(null)}>
              Add design
            </Button>
          ) : null
        }
      >
        {data.designs.length === 0 ? (
          <p className="calc-line">No designs yet.</p>
        ) : (
          <div className="gift-designs">
            {data.designs.map((design) => (
              <button key={design.id} type="button" className={design.isActive ? "gift-design" : "gift-design is-off"} disabled={!manage} onClick={() => open(design)}>
                <GiftCardFace
                  small
                  businessName={data.business.name}
                  designName={design.name}
                  theme={themeOf(data.themes, design.theme)}
                  imageUrl={design.imageUrl}
                  number="EGC-0000-0000"
                  balance={design.amounts[0] ?? data.settings.minValue}
                  expiresOn={null}
                />
                <span className="cell-strong">{`${design.name}${design.isActive ? "" : " · off"}`}</span>
                <span className="cell-sub">
                  {[design.groupLabel, ...design.amounts.map(moneyText), design.allowCustom ? "Custom" : null, `${design.cardCount} ${design.cardCount === 1 ? "card" : "cards"}`]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </button>
            ))}
          </div>
        )}
      </Panel>
      <Sheet
        open={editing !== null}
        title={editing === "new" ? "Add design" : "Edit design"}
        description="Recommended picture 800 × 600, PNG or JPG. Without a picture the card uses the colour."
        onClose={() => setEditing(null)}
        footer={
          <>
            {editingDesign && editingDesign.cardCount === 0 ? (
              <Button variant="ghost" onClick={() => setDeleting(editingDesign)}>
                Delete
              </Button>
            ) : null}
            <Button variant="secondary" onClick={() => setEditing(null)}>
              Close
            </Button>
            <Button variant="primary" loading={busy} onClick={save}>
              Save design
            </Button>
          </>
        }
      >
        <div className="form">
          <GiftCardFace
            businessName={data.business.name}
            designName={form.name || "New design"}
            theme={themeOf(data.themes, form.theme)}
            imageUrl={form.isImageDeleted ? null : form.preview}
            number="EGC-0000-0000"
            balance={amountsFrom(form.amounts)[0] || data.settings.minValue}
            expiresOn={null}
          />
          <div className="form-row">
            <TextField label="Design name" value={form.name} maxLength={60} error={errors.name} onChange={(name) => setForm({ ...form, name })} />
            <SelectField label="Group" value={form.group} options={data.designGroups} onChange={(group) => setForm({ ...form, group })} />
          </div>
          <div className="form-row">
            <SelectField label="Colour" value={form.theme} options={data.themes.map((theme) => ({ value: theme.value, label: theme.label }))} onChange={(theme) => setForm({ ...form, theme })} />
            <TextField label="Sort order" type="number" inputMode="numeric" value={form.sortOrder} onChange={(sortOrder) => setForm({ ...form, sortOrder })} />
          </div>
          <TextField label="Preset amounts" value={form.amounts} hint="Separated by commas, for example 25, 50, 100." error={errors.amounts} onChange={(amounts) => setForm({ ...form, amounts })} />
          <CheckboxField label="Allow a custom amount" checked={form.allowCustom} onChange={(allowCustom) => setForm({ ...form, allowCustom })} />
          <CheckboxField label="Active" checked={form.isActive} onChange={(isActive) => setForm({ ...form, isActive })} />
          <Field label="Picture" tip="PNG, JPG, GIF or WEBP, up to 5MB." error={errors.picture}>
            <div className="logo-actions">
              <input
                key={fileKey}
                className="field-control"
                type="file"
                accept="image/png,image/jpeg,image/gif,image/webp"
                onChange={(event) => void choosePicture(event.target.files?.[0])}
              />
              {form.preview && !form.isImageDeleted ? (
                <button type="button" className="text-btn" onClick={() => setForm({ ...form, imageBase64: null, fileName: null, preview: null, isImageDeleted: true })}>
                  Remove picture
                </button>
              ) : null}
            </div>
          </Field>
        </div>
      </Sheet>
      <ConfirmDialog
        open={deleting !== null}
        title="Delete design"
        message={`Delete ${deleting?.name ?? "this design"}? This cannot be undone.`}
        confirmLabel="Delete"
        busy={busy}
        onConfirm={remove}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}
