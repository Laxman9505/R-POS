import type { TabItem } from "../../components/ui";
import type { RecallFormData, StockAreaOption, ValueOption } from "../../services/formDataApi";
import type { Recall, RecallSave, RecallStatus } from "../../services/recallApi";
import type { StockTransferLocationOption } from "../../services/formDataApi";
import type { CountScope, StocktakeStatus, StocktakeUnit } from "../../services/stocktakeApi";
import type { StockPlace, StockTransferBatch, StockTransferItem, TransferStatus } from "../../services/stockTransferApi";
import type { AdjustmentType, StockAdjustmentSave, StockBatchOption, StockItemOption, StockStatus } from "../../services/stockApi";
import type { ReplenishmentOffer, ReplenishmentOrderLine, ReplenishmentSuggestion, StockLevel, StockLevelSave } from "../../services/replenishmentApi";

export const MODULE_TABS = [
  { id: "adjustments", label: "Stock adjustments" },
  { id: "movements", label: "Stock history" },
  { id: "transfers", label: "Transfers" },
  { id: "stocktakes", label: "Stocktakes" },
  { id: "recalls", label: "Recalls" },
  { id: "replenishment", label: "Replenishment" },
  { id: "stock-levels", label: "Stock levels" },
] as const;

export type InventoryTab = (typeof MODULE_TABS)[number]["id"];

const INVENTORY_CODES = ["inventory.view", "inventory.manage"];
const REPLENISHMENT_CODES = [...INVENTORY_CODES, "purchasing.view", "purchasing.manage"];

export const TAB_PERMISSIONS: Record<InventoryTab, readonly string[]> = {
  adjustments: INVENTORY_CODES,
  movements: INVENTORY_CODES,
  transfers: INVENTORY_CODES,
  stocktakes: INVENTORY_CODES,
  recalls: INVENTORY_CODES,
  replenishment: REPLENISHMENT_CODES,
  "stock-levels": REPLENISHMENT_CODES,
};

export function inventoryTabFromPath(pathname: string): InventoryTab {
  const found = MODULE_TABS.find((item) => item.id !== "adjustments" && pathname.startsWith(`/inventory/${item.id}`));
  return found ? found.id : "adjustments";
}

export const STATUS_LABEL: Record<StockStatus, string> = {
  sellable: "Sellable",
  damaged: "Damaged",
  quarantine: "Quarantine",
};

export const TYPE_LABEL: Record<AdjustmentType, string> = {
  add: "Add stock",
  remove: "Remove stock",
  status: "Change status",
  batch: "Change batch",
  area: "Move between areas",
};

export const NEW_BATCH = "new";

const EXPIRING_DATE_TYPES = ["use_by", "expiry"];

export type AdjustmentLineDraft = {
  key: string;
  variantId: string;
  sku: string;
  name: string;
  sellingUnit: string;
  trackBatches: boolean;
  batches: StockBatchOption[];
  batchId: string;
  toBatchId: string;
  areaId: string;
  toAreaId: string;
  newLotCode: string;
  newDateType: string;
  newExpiryDate: string;
  quantity: string;
  status: StockStatus;
  toStatus: StockStatus;
  unitCost: string;
};

export type AdjustmentForm = {
  locationId: string;
  type: AdjustmentType;
  reason: string;
  note: string;
  lines: AdjustmentLineDraft[];
};

type ReasonLists = { addReasons: ValueOption[]; removeReasons: ValueOption[]; statusReasons: ValueOption[]; batchReasons: ValueOption[]; areaReasons: ValueOption[] };

export function emptyAdjustment(locationId: string, type: AdjustmentType, data: ReasonLists): AdjustmentForm {
  return { locationId, type, reason: reasonsFor(type, data)[0]?.value || "", note: "", lines: [] };
}

export function reasonsFor(type: AdjustmentType, data: ReasonLists) {
  return { add: data.addReasons, remove: data.removeReasons, status: data.statusReasons, batch: data.batchReasons, area: data.areaReasons }[type];
}

export function batchLabel(batch: StockBatchOption, dateTypes: ValueOption[]) {
  const dateType = dateTypes.find((option) => option.value === batch.dateType)?.label.toLowerCase();
  const date = batch.expiryDate ? ` · ${dateType || "date"} ${new Date(batch.expiryDate).toLocaleDateString()}` : "";
  return `${batch.lotCode}${date}${batch.isExpired ? " · expired" : ""}${batch.isRecalled ? " · recalled" : ""}`;
}

export function usesNewBatch(type: AdjustmentType, line: AdjustmentLineDraft) {
  return (type === "add" && line.batchId === NEW_BATCH) || (type === "batch" && line.toBatchId === NEW_BATCH);
}

function firstUsable(batches: StockBatchOption[]) {
  return batches.find((batch) => !batch.isExpired && !batch.isRecalled) || batches[0];
}

export function lineBatches(type: AdjustmentType, line: Pick<AdjustmentLineDraft, "trackBatches" | "batches">) {
  const usable = firstUsable(line.batches);
  if (type === "add") {
    return { batchId: usable ? usable.id : line.trackBatches ? NEW_BATCH : "", toBatchId: "" };
  }
  if (type === "batch") {
    return { batchId: "", toBatchId: usable ? usable.id : NEW_BATCH };
  }
  return { batchId: usable ? usable.id : "", toBatchId: "" };
}

export function retype(type: AdjustmentType, line: AdjustmentLineDraft): AdjustmentLineDraft {
  return {
    ...line,
    ...lineBatches(type, line),
    toStatus: type === "status" && line.status === line.toStatus ? (line.status === "sellable" ? "damaged" : "sellable") : line.toStatus,
  };
}

export function quantityText(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(3).replace(/0+$/, "");
}

export function plural(value: number, one: string, many: string) {
  return `${quantityText(value)} ${value === 1 ? one : many}`;
}

export function signedText(value: number) {
  return `${value > 0 ? "+" : ""}${quantityText(value)}`;
}

export function moneyText(value: number) {
  return `${value < 0 ? "-" : ""}$${Math.abs(value).toFixed(2)}`;
}

export function lineKey() {
  return Math.random().toString(36).slice(2);
}

function lineError(form: AdjustmentForm, line: AdjustmentLineDraft, index: number) {
  const label = `Line ${index + 1}`;
  const quantity = Number(line.quantity);
  if (!line.quantity.trim() || Number.isNaN(quantity) || quantity <= 0) {
    return `${label}: quantity must be greater than zero.`;
  }
  if (form.type === "add" && line.trackBatches && !line.batchId) {
    return `${label}: choose a batch for ${line.sku}.`;
  }
  if (usesNewBatch(form.type, line) && !line.newLotCode.trim()) {
    return `${label}: enter the batch or lot number.`;
  }
  if (usesNewBatch(form.type, line) && EXPIRING_DATE_TYPES.includes(line.newDateType) && !line.newExpiryDate) {
    return `${label}: enter the use-by or expiry date.`;
  }
  if (form.type === "batch" && !line.toBatchId) {
    return `${label}: choose the batch to move it to.`;
  }
  if (form.type === "batch" && line.toBatchId === line.batchId) {
    return `${label}: choose a different batch.`;
  }
  if (form.type === "area" && line.areaId === line.toAreaId) {
    return `${label}: choose a different area to move it to.`;
  }
  if (form.type === "status" && line.status === line.toStatus) {
    return `${label}: choose a different status to move to.`;
  }
  if (form.type === "add" && line.unitCost.trim() && (Number.isNaN(Number(line.unitCost)) || Number(line.unitCost) < 0)) {
    return `${label}: unit cost cannot be negative.`;
  }
  return "";
}

export function buildAdjustment(form: AdjustmentForm) {
  const errors: Record<string, string> = {};
  if (!form.locationId) {
    errors.locationId = "Choose a location.";
  }
  if (!form.reason) {
    errors.reason = "Choose a reason.";
  }
  if (form.note.trim().length > 500) {
    errors.note = "The note is too long.";
  }
  if (form.lines.length === 0) {
    errors.lines = "Add at least one item.";
  }
  form.lines.forEach((line, index) => {
    const error = lineError(form, line, index);
    if (error) {
      errors[`line-${line.key}`] = error;
    }
  });
  const request: StockAdjustmentSave = {
    locationId: form.locationId,
    type: form.type,
    reason: form.reason,
    note: form.note.trim() || null,
    lines: form.lines.map((line) => ({
      variantId: line.variantId,
      batchId: line.batchId && line.batchId !== NEW_BATCH ? line.batchId : null,
      toBatchId: form.type === "batch" && line.toBatchId !== NEW_BATCH ? line.toBatchId || null : null,
      areaId: line.areaId || null,
      toAreaId: form.type === "area" ? line.toAreaId || null : null,
      newBatch: usesNewBatch(form.type, line) ? { lotCode: line.newLotCode.trim(), dateType: line.newDateType, expiryDate: line.newExpiryDate || null } : null,
      quantity: Number(line.quantity),
      status: line.status,
      toStatus: form.type === "status" ? line.toStatus : null,
      unitCostExTax: form.type === "add" && line.unitCost.trim() ? Number(line.unitCost) : null,
    })),
  };
  return { errors, request };
}

export function optionLabel(options: ValueOption[], value: string | null | undefined) {
  return options.find((option) => option.value === value)?.label || value || "";
}

export const RECALL_STATUS: Record<RecallStatus, { label: string; className: string }> = {
  draft: { label: "Draft", className: "pill pill-off" },
  active: { label: "Active", className: "pill pill-warn" },
  closed: { label: "Closed", className: "pill" },
};

export const RECALL_TABS: TabItem[] = [
  { id: "details", label: "Recall details" },
  { id: "products", label: "Affected products" },
  { id: "review", label: "Review and activate" },
];

export const CLOSE_CHECKS = [
  { key: "stockAccounted", label: "All on-hand, reserved, transferred and returned stock is accounted for" },
  { key: "customersResolved", label: "Affected customers were contacted and refunds or replacements recorded" },
  { key: "supplierRecovered", label: "Supplier recovery, destruction or credit evidence is attached" },
  { key: "authorityClosed", label: "Recall initiator or regulator closeout is recorded where required" },
] as const;

export const ACTIVATION_ACTIONS = [
  { label: "Block every listed product and batch from becoming sellable", now: true },
  { label: "Quarantine sellable and damaged stock at every location in scope", now: true },
  { label: "Record supplier returns and destruction against the recall", now: true },
  { label: "Require the closeout checklist and an approver to close", now: true },
  { label: "Stop the till, online orders and automatic reordering", now: false },
  { label: "Prepare customer email, SMS and app messages", now: false },
];

export type RecallLineDraft = {
  key: string;
  variantId: string;
  productId: string;
  sku: string;
  name: string;
  batchId: string;
  batches: StockBatchOption[];
};

export type RecallForm = {
  name: string;
  supplierId: string;
  reference: string;
  reason: string;
  level: string;
  scope: string;
  locationIds: string[];
  locationGroupIds: string[];
  customerResolution: string;
  owner: string;
  supplierRecovery: string;
  notes: string;
  lines: RecallLineDraft[];
};

export function emptyRecall(data: RecallFormData): RecallForm {
  return {
    name: "",
    supplierId: "",
    reference: "",
    reason: data.reasons[0]?.value || "",
    level: data.levels[0]?.value || "",
    scope: data.scopes[0]?.value || "all",
    locationIds: [],
    locationGroupIds: [],
    customerResolution: data.customerResolutions[0]?.value || "",
    owner: data.owners[0]?.value || "",
    supplierRecovery: data.supplierRecoveries[0]?.value || "",
    notes: "",
    lines: [],
  };
}

export function recallLineFrom(item: StockItemOption, batchId = ""): RecallLineDraft {
  return { key: lineKey(), variantId: item.variantId, productId: item.productId, sku: item.sku, name: item.name, batchId, batches: item.batches };
}

export function recallFromRecord(record: Recall, batchesByVariant: Record<string, StockBatchOption[]>): RecallForm {
  return {
    name: record.name,
    supplierId: record.supplierId || "",
    reference: record.reference || "",
    reason: record.reason,
    level: record.level,
    scope: record.scope,
    locationIds: record.targets.filter((target) => !target.isGroup).map((target) => target.id),
    locationGroupIds: record.targets.filter((target) => target.isGroup).map((target) => target.id),
    customerResolution: record.customerResolution,
    owner: record.owner,
    supplierRecovery: record.supplierRecovery,
    notes: record.notes || "",
    lines: record.lines.map((line) => ({
      key: line.id,
      variantId: line.variantId,
      productId: line.productId,
      sku: line.sku,
      name: line.productName,
      batchId: line.batchId || "",
      batches:
        batchesByVariant[line.variantId] ||
        (line.batchId
          ? [{ id: line.batchId, variantId: line.variantId, lotCode: line.lotCode || "", dateType: "", expiryDate: line.expiryDate, isExpired: false, isRecalled: false }]
          : []),
    })),
  };
}

export function buildRecall(form: RecallForm) {
  const errors: Record<string, string> = {};
  if (!form.name.trim()) {
    errors.name = "Recall name is required.";
  } else if (form.name.trim().length > 150) {
    errors.name = "Recall name is too long.";
  }
  if (form.reference.trim().length > 100) {
    errors.reference = "The notice or shipment reference is too long.";
  }
  if (form.scope === "selected" && form.locationIds.length + form.locationGroupIds.length === 0) {
    errors.scope = "Choose at least one store or store group.";
  }
  if (form.lines.length === 0) {
    errors.lines = "Add at least one affected product.";
  }
  const seen = new Set<string>();
  form.lines.forEach((line) => {
    const key = `${line.variantId}:${line.batchId}`;
    if (seen.has(key)) {
      errors.lines = `${line.sku} is listed twice with the same batch.`;
    }
    seen.add(key);
  });
  const selected = form.scope === "selected";
  const request: RecallSave = {
    name: form.name.trim(),
    supplierId: form.supplierId || null,
    reference: form.reference.trim() || null,
    reason: form.reason,
    level: form.level,
    scope: form.scope,
    locationIds: selected ? form.locationIds : [],
    locationGroupIds: selected ? form.locationGroupIds : [],
    customerResolution: form.customerResolution,
    owner: form.owner,
    supplierRecovery: form.supplierRecovery,
    notes: form.notes.trim() || null,
    lines: form.lines.map((line) => ({ variantId: line.variantId, batchId: line.batchId || null })),
  };
  return { errors, request };
}

export const TRANSFERS = "/inventory/transfers";

export const TRANSFER_STATUS: Record<TransferStatus, string> = {
  draft: "pill pill-off",
  scheduled: "pill pill-zone",
  blocked: "pill pill-bad",
  in_transit: "pill pill-zone",
  variance: "pill pill-warn",
  received: "pill",
  cancelled: "pill pill-off",
};

export const TRANSFER_FILTER = [
  { value: "", label: "All transfers" },
  { value: "open", label: "Awaiting receipt" },
  { value: "draft", label: "Draft" },
  { value: "scheduled", label: "Scheduled" },
  { value: "blocked", label: "Blocked" },
  { value: "in_transit", label: "In transit" },
  { value: "variance", label: "Variance" },
  { value: "received", label: "Received" },
  { value: "cancelled", label: "Cancelled" },
];

export const TRANSFER_EDITABLE: TransferStatus[] = ["draft", "scheduled", "blocked"];

export function transferAction(status: TransferStatus) {
  if (status === "variance") {
    return "Resolve";
  }
  if (status === "in_transit") {
    return "Receive";
  }
  return TRANSFER_EDITABLE.includes(status) ? "Continue" : "View";
}

function ownerKey(location: StockTransferLocationOption) {
  return location.ownership === "franchise" ? `franchisee:${location.companyId}` : "head_office";
}

export function transferPolicy(from: StockTransferLocationOption | undefined, to: StockTransferLocationOption | undefined) {
  if (!from || !to || from.id === to.id) {
    return null;
  }
  if (ownerKey(from) !== ownerKey(to)) {
    return {
      blocked: true,
      title: "Different owners · use a franchise stock order",
      text: `${from.name} and ${to.name} have different owners. Stock moves between different owners on a franchise stock order, not a transfer.`,
    };
  }
  return from.companyId === to.companyId
    ? { blocked: false, title: "Same-owner transfer", text: "No sale or bill is created. Stock changes location and keeps its average cost." }
    : {
        blocked: false,
        title: "Same owner, different legal entity",
        text: "Both locations belong to the same owner. Stock and cost move between its entities; record any intercompany charge in accounting.",
      };
}

export type TransferLineDraft = {
  key: string;
  variantId: string;
  sku: string;
  name: string;
  sellingUnit: string;
  trackBatches: boolean;
  batches: StockTransferBatch[];
  availableWithoutBatch: number;
  destinationOnHand: number;
  places: StockPlace[];
  batchId: string;
  fromAreaId: string;
  toAreaId: string;
  quantity: string;
};

export function transferLineFrom(item: StockTransferItem, quantity = "", batchId?: string | null, fromAreaId?: string | null, toAreaId?: string | null): TransferLineDraft {
  const usable = item.batches.find((batch) => batch.available > 0 && !batch.isExpired && !batch.isRecalled) || item.batches.find((batch) => batch.available > 0);
  const chosenBatch = batchId !== undefined ? batchId || "" : item.availableWithoutBatch > 0 || !usable ? "" : usable.id;
  return {
    key: lineKey(),
    variantId: item.variantId,
    sku: item.sku,
    name: item.name,
    sellingUnit: item.sellingUnit,
    trackBatches: item.trackBatches,
    batches: item.batches,
    availableWithoutBatch: item.availableWithoutBatch,
    destinationOnHand: item.destinationOnHand,
    places: item.places,
    batchId: chosenBatch,
    fromAreaId: fromAreaId !== undefined ? fromAreaId || "" : fullestArea(item, chosenBatch),
    toAreaId: toAreaId || "",
    quantity,
  };
}

export function fullestArea(line: Pick<TransferLineDraft, "places">, batchId: string) {
  return line.places.filter((place) => (place.batchId || "") === batchId).sort((a, b) => b.available - a.available)[0]?.areaId || "";
}

export function placeAvailable(places: StockPlace[], batchId: string, areaId: string) {
  return places.filter((place) => (place.batchId || "") === batchId && (place.areaId || "") === areaId).reduce((sum, place) => sum + place.available, 0);
}

export function lineAvailable(line: TransferLineDraft, byArea: boolean) {
  if (byArea) {
    return placeAvailable(line.places, line.batchId, line.fromAreaId);
  }
  return line.batchId ? line.batches.find((batch) => batch.id === line.batchId)?.available || 0 : line.availableWithoutBatch;
}

export function dateTimeInput(value: string | null | undefined) {
  if (!value) {
    return { date: "", time: "" };
  }
  const local = new Date(value);
  const pad = (number: number) => String(number).padStart(2, "0");
  return { date: `${local.getFullYear()}-${pad(local.getMonth() + 1)}-${pad(local.getDate())}`, time: `${pad(local.getHours())}:${pad(local.getMinutes())}` };
}

export function isoFrom(date: string, time: string) {
  return date ? new Date(`${date}T${time || "09:00"}`).toISOString() : null;
}

export const STOCKTAKES = "/inventory/stocktakes";

export const STOCKTAKE_STATUS: Record<StocktakeStatus, string> = {
  scheduled: "pill pill-zone",
  in_progress: "pill pill-warn",
  completed: "pill",
  cancelled: "pill pill-off",
};

export const STOCKTAKE_FILTER = [
  { value: "", label: "All stocktakes" },
  { value: "completed", label: "Completed" },
  { value: "in_progress", label: "In progress" },
  { value: "scheduled", label: "Scheduled" },
  { value: "cancelled", label: "Cancelled" },
];

export const STOCKTAKE_KIND_NOTE: Record<string, string> = {
  quick: "Count priority items with the biggest effect on margin and availability.",
  full: "Count every tracked product. Best for weekly or month-end stocktaking.",
  cycle: "Count one category or brand at a time, so the whole range is covered over several counts.",
  low_stock: "Count items at or near their minimum, before reordering.",
};

export const RECOUNT_STATUS: Record<string, string> = {
  Verified: "pill",
  "Needs recount": "pill pill-warn",
  "Not counted": "pill pill-off",
};

export function stocktakeAction(status: StocktakeStatus) {
  return status === "in_progress" ? "Resume" : status === "scheduled" ? "Start" : "View";
}

export function minutesText(minutes: number) {
  return `About ${minutes} min`;
}

export function signedMoney(value: number) {
  return `${value > 0 ? "+" : ""}${moneyText(value)}`;
}

export function unitTotal(units: StocktakeUnit[], parts: Record<string, string>) {
  const total = units.reduce((sum, unit) => sum + (Number(parts[unit.name]) || 0) * unit.baseQuantity, 0) + (Number(parts.loose) || 0);
  return Math.round(total * 1000) / 1000;
}

export function countScopeOptions(areas: StockAreaOption[], locationId: string) {
  return [
    { value: "all", label: "Entire store" },
    { value: "unassigned", label: "Unassigned stock" },
    ...areas.filter((area) => area.locationId === locationId).map((area) => ({ value: area.id, label: area.path })),
  ];
}

export function countScope(value: string): CountScope {
  if (value === "all" || value === "unassigned") {
    return { areaScope: value, areaId: null };
  }
  return { areaScope: "area", areaId: value };
}

export function countScopeValue(areaScope: string, areaId: string | null) {
  return areaScope === "area" && areaId ? areaId : areaScope || "all";
}

export const REPLENISHMENT = "/inventory/replenishment";
export const STOCK_LEVELS = "/inventory/stock-levels";

export type ReplenishmentPick = { ticked: boolean; supplierId: string; quantity: string };
export type ReplenishmentPicks = Record<string, ReplenishmentPick>;

export type ReplenishmentGroup = {
  key: string;
  name: string;
  lines: ReplenishmentSuggestion[];
  ticked: number;
  value: number;
  leadTimeDays: number;
  minimumOrderValue: number | null;
  underMinimum: boolean;
};

export function initialPicks(lines: ReplenishmentSuggestion[]): ReplenishmentPicks {
  return Object.fromEntries(
    lines.map((line) => {
      const offer = line.offers[0];
      return [line.variantId, { ticked: Boolean(offer) && !line.draftOrderId, supplierId: offer?.supplierId ?? "", quantity: offer ? quantityText(offer.quantity) : "" }];
    }),
  );
}

export function offerOf(line: ReplenishmentSuggestion, pick: ReplenishmentPick | undefined): ReplenishmentOffer | undefined {
  return line.offers.find((offer) => offer.supplierId === pick?.supplierId) ?? line.offers[0];
}

export function orderLines(lines: ReplenishmentSuggestion[], picks: ReplenishmentPicks): ReplenishmentOrderLine[] {
  return lines.flatMap((line) => {
    const pick = picks[line.variantId];
    const offer = offerOf(line, pick);
    if (!pick?.ticked || !offer) {
      return [];
    }
    return [{ variantId: line.variantId, supplierId: offer.supplierId, unitName: offer.unitName, quantity: Number(pick.quantity), unitCost: offer.unitCost }];
  });
}

export function orderGroups(lines: ReplenishmentSuggestion[], picks: ReplenishmentPicks): ReplenishmentGroup[] {
  const groups = new Map<string, ReplenishmentGroup>();
  lines.forEach((line) => {
    const pick = picks[line.variantId];
    const offer = offerOf(line, pick);
    const key = offer?.supplierId ?? "";
    const group = groups.get(key) ?? {
      key: key || "none",
      name: offer?.supplierName ?? "No supplier",
      lines: [],
      ticked: 0,
      value: 0,
      leadTimeDays: 0,
      minimumOrderValue: offer?.minimumOrderValue ?? null,
      underMinimum: false,
    };
    group.lines.push(line);
    if (offer && pick?.ticked) {
      group.ticked += 1;
      group.value += (Number(pick.quantity) || 0) * offer.unitCost;
      group.leadTimeDays = Math.max(group.leadTimeDays, offer.leadTimeDays);
    }
    groups.set(key, group);
  });
  return [...groups.values()]
    .map((group) => ({ ...group, value: Math.round(group.value * 100) / 100, underMinimum: group.ticked > 0 && group.minimumOrderValue != null && group.value < group.minimumOrderValue }))
    .sort((a, b) => (a.key === "none" ? 1 : b.key === "none" ? -1 : a.name.localeCompare(b.name)));
}

export type StockLevelDraft = {
  replenishmentMethod: string;
  minimumStock: string;
  maximumStock: string;
  reorderPoint: string;
  reorderQuantity: string;
  safetyStock: string;
  presentationMinimum: string;
  shelfCapacity: string;
};

export type StockLevelDrafts = Record<string, StockLevelDraft>;

function levelText(value: number | null) {
  return value == null ? "" : quantityText(value);
}

function levelNumber(value: string) {
  return value.trim() === "" ? null : Number(value);
}

export function stockLevelDraft(row: StockLevel): StockLevelDraft {
  return {
    replenishmentMethod: row.replenishmentMethod || "min_max",
    minimumStock: levelText(row.minimumStock),
    maximumStock: levelText(row.maximumStock),
    reorderPoint: levelText(row.reorderPoint),
    reorderQuantity: levelText(row.reorderQuantity),
    safetyStock: levelText(row.safetyStock),
    presentationMinimum: levelText(row.presentationMinimum),
    shelfCapacity: levelText(row.shelfCapacity),
  };
}

export function stockLevelProblem(sku: string, draft: StockLevelDraft) {
  const values = [draft.minimumStock, draft.maximumStock, draft.reorderPoint, draft.reorderQuantity, draft.safetyStock, draft.presentationMinimum, draft.shelfCapacity];
  if (values.some((value) => value.trim() !== "" && (Number.isNaN(Number(value)) || Number(value) < 0))) {
    return `${sku}: stock levels must be 0 or more.`;
  }
  const minimum = levelNumber(draft.minimumStock);
  const maximum = levelNumber(draft.maximumStock);
  if (draft.replenishmentMethod === "min_max" && minimum != null && maximum != null && maximum < minimum) {
    return `${sku}: Maximum stock cannot be below the minimum.`;
  }
  return "";
}

export function stockLevelSave(variantId: string, draft: StockLevelDraft): StockLevelSave {
  const reorder = draft.replenishmentMethod === "reorder";
  return {
    variantId,
    replenishmentMethod: draft.replenishmentMethod,
    minimumStock: reorder ? null : levelNumber(draft.minimumStock),
    maximumStock: reorder ? null : levelNumber(draft.maximumStock),
    reorderPoint: reorder ? levelNumber(draft.reorderPoint) : null,
    reorderQuantity: reorder ? levelNumber(draft.reorderQuantity) : null,
    safetyStock: levelNumber(draft.safetyStock),
    presentationMinimum: levelNumber(draft.presentationMinimum),
    shelfCapacity: levelNumber(draft.shelfCapacity),
  };
}
