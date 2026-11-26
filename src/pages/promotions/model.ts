import type { PromotionFormData } from "../../services/formDataApi";
import type { Promotion, PromotionDisplayStatus, PromotionSave, PromotionTargetKind, PromotionTargetRole } from "../../services/promotionApi";
import { dateTimeInput, isoFrom, lineKey } from "../inventory/model";

export const PROMOTIONS = "/promotions";

export const STEPS = ["Offer type", "Set reward", "Who & where", "Dates & limits", "Test & finish"];

export const STATUS_PILL: Record<PromotionDisplayStatus, string> = {
  draft: "pill pill-off",
  scheduled: "pill pill-zone",
  active: "pill",
  paused: "pill pill-warn",
  expired: "pill pill-off",
  archived: "pill pill-off",
};

export const FAVOURITES = [
  { buy: 1, label: "Buy 1 get 1 free" },
  { buy: 2, label: "Buy 2 get 1 free" },
  { buy: 5, label: "Buy 5 get 1 free" },
];

const PERCENT_TYPES = ["percent_off_products", "percent_off_order", "cheapest_item"];
const TIER_TYPES = ["tiered", "spend_tiers"];
const SET_TYPES = ["mix_and_match", "cheapest_item"];
const REWARD_ITEM_TYPES = ["buy_x_get_y", "spend_get_item"];
const NO_VALUE_TYPES = ["buy_x_get_y", "tiered", "spend_tiers", "spend_get_item"];

export type TargetDraft = {
  key: string;
  role: PromotionTargetRole;
  kind: PromotionTargetKind;
  targetId: string;
  name: string;
  detail: string;
  quantity: string;
};

export type TierDraft = { key: string; threshold: string; percent: string };

export type PromotionForm = {
  name: string;
  type: string;
  method: string;
  code: string;
  value: string;
  amountOncePerOrder: boolean;
  buyQuantity: string;
  getQuantity: string;
  rewardKind: string;
  rewardValue: string;
  setQuantity: string;
  requirement: string;
  minimumSpend: string;
  minimumQuantity: string;
  channelId: string;
  audience: string;
  locationScope: string;
  franchiseParticipation: string;
  funding: string;
  headOfficeSharePercent: string;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  weekdays: number;
  dailyStart: string;
  dailyEnd: string;
  maxUses: string;
  maxPerOrder: string;
  oncePerCustomer: boolean;
  budget: string;
  minimumMarginPercent: string;
  combinesWithProduct: boolean;
  combinesWithOrder: boolean;
  customerMessage: string;
  targets: TargetDraft[];
  tiers: TierDraft[];
  locationIds: string[];
  locationGroupIds: string[];
  customerGroupIds: string[];
  customers: { id: string; name: string }[];
};

export function isPercentType(type: string) {
  return PERCENT_TYPES.includes(type);
}

export function hasTiers(type: string) {
  return TIER_TYPES.includes(type);
}

export function usesSets(type: string) {
  return SET_TYPES.includes(type);
}

export function hasRewardItems(type: string) {
  return REWARD_ITEM_TYPES.includes(type);
}

export function hasValue(type: string) {
  return !NO_VALUE_TYPES.includes(type);
}

export function valueLabel(type: string) {
  switch (type) {
    case "percent_off_products":
    case "percent_off_order":
      return "Percentage off";
    case "amount_off_products":
    case "amount_off_order":
      return "Amount off";
    case "fixed_price":
      return "Sale price for each item";
    case "bundle_price":
      return "Price of one complete bundle";
    case "mix_and_match":
      return "Price for the whole set";
    case "cheapest_item":
      return "Discount on the cheapest item (%)";
    default:
      return "Value";
  }
}

export function qualifyLabel(type: string) {
  if (type === "bundle_price") {
    return "Which items make the bundle?";
  }
  if (type === "buy_x_get_y") {
    return "What must the customer buy?";
  }
  if (type === "spend_get_item" || type === "percent_off_order" || type === "amount_off_order" || type === "spend_tiers") {
    return "Which items count towards the spend? (empty = everything)";
  }
  return "Which items get the offer? (empty = everything)";
}

export function typeLabel(data: PromotionFormData, type: string) {
  return data.types.find((item) => item.value === type)?.label || type;
}

export function optionLabel(options: { value: string; label: string }[], value: string) {
  return options.find((option) => option.value === value)?.label || value;
}

function today() {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  return { date: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`, time: `${pad(now.getHours())}:${pad(now.getMinutes())}` };
}

export function emptyPromotion(): PromotionForm {
  const start = today();
  return {
    name: "",
    type: "percent_off_products",
    method: "automatic",
    code: "",
    value: "10",
    amountOncePerOrder: false,
    buyQuantity: "1",
    getQuantity: "1",
    rewardKind: "free",
    rewardValue: "",
    setQuantity: "3",
    requirement: "none",
    minimumSpend: "",
    minimumQuantity: "",
    channelId: "",
    audience: "everyone",
    locationScope: "all",
    franchiseParticipation: "required",
    funding: "head_office",
    headOfficeSharePercent: "",
    startDate: start.date,
    startTime: start.time,
    endDate: "",
    endTime: "",
    weekdays: 0,
    dailyStart: "",
    dailyEnd: "",
    maxUses: "",
    maxPerOrder: "",
    oncePerCustomer: false,
    budget: "",
    minimumMarginPercent: "",
    combinesWithProduct: false,
    combinesWithOrder: false,
    customerMessage: "",
    targets: [],
    tiers: [],
    locationIds: [],
    locationGroupIds: [],
    customerGroupIds: [],
    customers: [],
  };
}

export function withType(form: PromotionForm, type: string): PromotionForm {
  const next = { ...form, type };
  if (type === "cheapest_item") {
    next.value = "100";
  } else if (isPercentType(type)) {
    next.value = form.value && Number(form.value) <= 100 ? form.value : "10";
  }
  if (usesSets(type) && !(Number(form.setQuantity) >= 2)) {
    next.setQuantity = "3";
  }
  if (hasTiers(type) && form.tiers.length === 0) {
    next.tiers =
      type === "tiered"
        ? [
            { key: lineKey(), threshold: "3", percent: "10" },
            { key: lineKey(), threshold: "5", percent: "15" },
          ]
        : [
            { key: lineKey(), threshold: "100", percent: "10" },
            { key: lineKey(), threshold: "200", percent: "15" },
          ];
  }
  if (type === "spend_get_item") {
    next.requirement = "spend";
    next.getQuantity = "1";
  }
  if (!hasRewardItems(type)) {
    next.targets = form.targets.filter((target) => target.role !== "reward");
  }
  if (type !== "bundle_price") {
    next.targets = next.targets.map((target) => ({ ...target, quantity: "1" }));
  }
  return next;
}

export function promotionFromRecord(record: Promotion): PromotionForm {
  const start = dateTimeInput(record.startsAt);
  const end = dateTimeInput(record.endsAt);
  const text = (value: number | null) => (value == null ? "" : String(value));
  return {
    name: record.name,
    type: record.type,
    method: record.method,
    code: record.code || "",
    value: String(record.value),
    amountOncePerOrder: record.amountOncePerOrder,
    buyQuantity: String(record.buyQuantity || 1),
    getQuantity: String(record.getQuantity || 1),
    rewardKind: record.rewardKind,
    rewardValue: record.rewardValue ? String(record.rewardValue) : "",
    setQuantity: String(record.setQuantity || 3),
    requirement: record.requirement,
    minimumSpend: text(record.minimumSpend),
    minimumQuantity: text(record.minimumQuantity),
    channelId: record.channelId || "",
    audience: record.audience,
    locationScope: record.locationScope,
    franchiseParticipation: record.franchiseParticipation,
    funding: record.funding,
    headOfficeSharePercent: text(record.headOfficeSharePercent),
    startDate: start.date,
    startTime: start.time,
    endDate: end.date,
    endTime: end.time,
    weekdays: record.weekdays,
    dailyStart: record.dailyStart || "",
    dailyEnd: record.dailyEnd || "",
    maxUses: text(record.maxUses),
    maxPerOrder: text(record.maxPerOrder),
    oncePerCustomer: record.oncePerCustomer,
    budget: text(record.budget),
    minimumMarginPercent: text(record.minimumMarginPercent),
    combinesWithProduct: record.combinesWithProduct,
    combinesWithOrder: record.combinesWithOrder,
    customerMessage: record.customerMessage || "",
    targets: record.targetRows.map((row) => ({
      key: lineKey(),
      role: row.role,
      kind: row.kind,
      targetId: row.targetId,
      name: row.name,
      detail: row.detail || "",
      quantity: row.quantity == null ? "1" : String(row.quantity),
    })),
    tiers: record.tiers.map((tier) => ({ key: lineKey(), threshold: String(tier.threshold), percent: String(tier.percent) })),
    locationIds: record.locationIds,
    locationGroupIds: record.locationGroupIds,
    customerGroupIds: record.customerGroupIds,
    customers: record.customerRows,
  };
}

function number(value: string) {
  const parsed = Number(value);
  return value.trim() === "" || Number.isNaN(parsed) ? null : parsed;
}

function whole(value: string) {
  const parsed = number(value);
  return parsed == null ? null : Math.trunc(parsed);
}

export const STEP_OF_FIELD: Record<string, number> = {
  type: 1,
  name: 2,
  code: 2,
  value: 2,
  quantities: 2,
  rewardValue: 2,
  setQuantity: 2,
  tiers: 2,
  targets: 2,
  requirement: 2,
  audience: 3,
  locations: 3,
  share: 3,
  dates: 4,
  hours: 4,
  limits: 4,
};

export function buildPromotion(form: PromotionForm): { request: PromotionSave; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const name = form.name.trim();
  if (!name) {
    errors.name = "Give this offer a name.";
  } else if (name.length > 150) {
    errors.name = "The offer name is too long.";
  }
  const code = form.code.trim().toUpperCase();
  if (form.method === "code" && code && !/^[A-Z0-9_-]+$/.test(code)) {
    errors.code = "Use a code with letters, numbers, hyphens or underscores.";
  }
  const value = number(form.value) ?? 0;
  if (value < 0) {
    errors.value = "The offer value cannot be negative.";
  }
  if (form.tiers.some((tier) => !((number(tier.threshold) ?? 0) > 0) || !((number(tier.percent) ?? 0) > 0) || (number(tier.percent) ?? 0) > 100)) {
    errors.tiers = "Use tier amounts above zero and discounts from 1 to 100%.";
  }
  if (new Set(form.tiers.map((tier) => number(tier.threshold))).size !== form.tiers.length) {
    errors.tiers = "Each tier needs its own amount.";
  }
  const share = number(form.headOfficeSharePercent);
  if (form.funding === "split" && share != null && (share < 0 || share > 100)) {
    errors.share = "Head office share must be from 0 to 100.";
  }
  const startsAt = isoFrom(form.startDate, form.startTime || "00:00");
  const endsAt = form.endDate ? isoFrom(form.endDate, form.endTime || "23:59") : null;
  if (!startsAt) {
    errors.dates = "Choose a start date.";
  } else if (endsAt && new Date(endsAt) <= new Date(startsAt)) {
    errors.dates = "The end must be after the start.";
  }
  if (Boolean(form.dailyStart) !== Boolean(form.dailyEnd)) {
    errors.hours = "Enter both the daily start and end, or neither.";
  } else if (form.dailyStart && form.dailyStart === form.dailyEnd) {
    errors.hours = "The daily start and end must be different.";
  }
  if ([form.maxUses, form.maxPerOrder, form.budget, form.minimumMarginPercent].some((entry) => (number(entry) ?? 0) < 0)) {
    errors.limits = "Limits cannot be negative.";
  }
  if ((number(form.minimumMarginPercent) ?? 0) > 100) {
    errors.limits = "Minimum profit margin must be from 0 to 100.";
  }
  const request: PromotionSave = {
    name,
    type: form.type,
    method: form.method,
    code: form.method === "code" && code ? code : null,
    value: hasValue(form.type) ? value : 0,
    amountOncePerOrder: form.amountOncePerOrder,
    buyQuantity: whole(form.buyQuantity) ?? 0,
    getQuantity: whole(form.getQuantity) ?? 0,
    rewardKind: form.rewardKind,
    rewardValue: number(form.rewardValue) ?? 0,
    setQuantity: whole(form.setQuantity) ?? 0,
    requirement: form.requirement,
    minimumSpend: form.requirement === "spend" ? number(form.minimumSpend) : null,
    minimumQuantity: form.requirement === "quantity" ? number(form.minimumQuantity) : null,
    channelId: form.channelId || null,
    audience: form.audience,
    locationScope: form.locationScope,
    franchiseParticipation: form.franchiseParticipation,
    funding: form.funding,
    headOfficeSharePercent: form.funding === "split" ? share : null,
    startsAt: startsAt || new Date().toISOString(),
    endsAt,
    weekdays: form.weekdays,
    dailyStart: form.dailyStart || null,
    dailyEnd: form.dailyEnd || null,
    maxUses: whole(form.maxUses),
    maxPerOrder: whole(form.maxPerOrder),
    oncePerCustomer: form.oncePerCustomer,
    budget: number(form.budget),
    minimumMarginPercent: number(form.minimumMarginPercent),
    combinesWithProduct: form.combinesWithProduct,
    combinesWithOrder: form.combinesWithOrder,
    customerMessage: form.customerMessage.trim() || null,
    targets: form.targets.map((target) => ({
      role: target.role,
      kind: target.kind,
      targetId: target.targetId,
      quantity: form.type === "bundle_price" && target.role === "qualify" ? whole(target.quantity) ?? 1 : null,
    })),
    tiers: hasTiers(form.type) ? form.tiers.map((tier) => ({ threshold: number(tier.threshold) ?? 0, percent: number(tier.percent) ?? 0 })) : [],
    locationIds: form.locationScope === "selected" ? form.locationIds : [],
    locationGroupIds: form.locationScope === "selected" ? form.locationGroupIds : [],
    customerGroupIds: form.audience === "groups" ? form.customerGroupIds : [],
    customerIds: form.audience === "customers" ? form.customers.map((customer) => customer.id) : [],
  };
  return { request, errors };
}

export function weekdayText(weekdays: number, options: { value: string; label: string }[]) {
  if (weekdays === 0) {
    return "Every day";
  }
  return options.filter((option) => (weekdays & Number(option.value)) !== 0).map((option) => option.label.slice(0, 3)).join(", ");
}

export function whenText(record: Pick<Promotion, "startsAt" | "endsAt">) {
  const start = new Date(record.startsAt).toLocaleString();
  return record.endsAt ? `${start} to ${new Date(record.endsAt).toLocaleString()}` : `From ${start}, no end date`;
}
