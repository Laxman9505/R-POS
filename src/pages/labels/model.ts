import { type LabelFormData, type LabelSizeOption, primaryLocationId } from "../../services/formDataApi";
import type { LabelJob, LabelLine, LabelRequest, LabelSource } from "../../services/labelApi";
import type { BarcodeFormat } from "../../helpers/barcode";
import { lineKey } from "../inventory/model";

export const LABELS = "/labels";

export const MODULE_TABS = [
  { id: "create", label: "Create labels" },
  { id: "history", label: "Print history" },
] as const;

export const TAB_PATH: Record<(typeof MODULE_TABS)[number]["id"], string> = {
  create: LABELS,
  history: `${LABELS}/history`,
};

export const STEPS = ["Choose items", "Design label", "Preview", "Print"];

export function tabFromPath(pathname: string) {
  return pathname.startsWith(`${LABELS}/history`) ? "history" : "create";
}

export type LabelLineDraft = {
  key: string;
  variantId: string;
  sku: string;
  name: string;
  batchId: string;
  quantity: string;
  grams: string;
};

export type LabelForm = {
  locationId: string;
  template: string;
  size: string;
  format: BarcodeFormat;
  fields: string[];
  embed: string;
  memberGroupId: string;
  labelsPerItem: string;
  copies: string;
  printerId: string;
  source: LabelSource;
  sourceNumber: string;
  reprintOf: string;
  lines: LabelLineDraft[];
};

export function emptyLabelForm(data: LabelFormData, templates: LabelFormData["templates"]): LabelForm {
  const template = templates[0];
  const locationId = primaryLocationId(data.locations);
  return {
    locationId,
    template: template?.value || "",
    size: template?.defaultSize || data.sizes[0]?.value || "",
    format: "ean13",
    fields: template?.fields || [],
    embed: "price",
    memberGroupId: "",
    labelsPerItem: "1",
    copies: "1",
    printerId: data.printers.find((printer) => printer.locationId === locationId)?.id || "",
    source: "search",
    sourceNumber: "",
    reprintOf: "",
    lines: [],
  };
}

export function lineDraft(line: LabelLine, sku = "", name = ""): LabelLineDraft {
  return {
    key: lineKey(),
    variantId: line.variantId,
    sku,
    name,
    batchId: line.batchId || "",
    quantity: line.quantity == null ? "" : String(line.quantity),
    grams: line.grams == null ? "" : String(line.grams),
  };
}

export function formFromJob(job: LabelJob, form: LabelForm): LabelForm {
  return {
    ...form,
    locationId: job.locationId,
    template: job.template,
    size: job.size,
    format: job.format,
    fields: job.fields,
    embed: job.embed || "price",
    memberGroupId: job.memberGroupId || "",
    labelsPerItem: "1",
    copies: String(job.copies),
    printerId: job.printerId || "",
    source: job.source,
    sourceNumber: job.sourceNumber || "",
    reprintOf: job.id,
    lines: job.lines.map((line) => lineDraft(line)),
  };
}

export function buildLabelRequest(form: LabelForm): { request: LabelRequest; errors: string[] } {
  const errors: string[] = [];
  const perItem = Number(form.labelsPerItem);
  const copies = Number(form.copies);
  if (!form.locationId) {
    errors.push("Choose the store the labels are for.");
  }
  if (form.lines.length === 0) {
    errors.push("Choose at least one item to print.");
  }
  if (!Number.isInteger(perItem) || perItem < 1 || perItem > 999) {
    errors.push("Labels per item must be from 1 to 999.");
  }
  if (!Number.isInteger(copies) || copies < 1 || copies > 99) {
    errors.push("Copies must be from 1 to 99.");
  }
  if (form.fields.includes("member_price") && !form.memberGroupId) {
    errors.push("Choose the customer group whose price is the member price.");
  }
  const lines = form.lines.map((line) => {
    const quantity = line.quantity.trim() === "" ? null : Number(line.quantity);
    if (quantity != null && (!Number.isInteger(quantity) || quantity < 1 || quantity > 999)) {
      errors.push(`${line.sku || "An item"}: labels must be from 1 to 999.`);
    }
    const grams = line.grams.trim() === "" ? null : Number(line.grams);
    return { variantId: line.variantId, batchId: line.batchId || null, quantity, grams: grams == null || Number.isNaN(grams) ? null : Math.round(grams) };
  });
  return {
    errors,
    request: {
      locationId: form.locationId,
      template: form.template,
      size: form.size,
      format: form.format,
      fields: form.fields,
      embed: form.template === "weighted" ? form.embed : null,
      memberGroupId: form.fields.includes("member_price") ? form.memberGroupId || null : null,
      labelsPerItem: Number.isInteger(perItem) ? perItem : 1,
      copies: Number.isInteger(copies) ? copies : 1,
      lines,
    },
  };
}

export function sizeOf(sizes: LabelSizeOption[], value: string) {
  return sizes.find((size) => size.value === value) || sizes[0];
}

export function dateText(value: string | null) {
  return value ? new Date(value).toLocaleDateString() : "";
}
