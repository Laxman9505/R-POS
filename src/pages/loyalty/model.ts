import type { GiftCardThemeOption } from "../../services/formDataApi";
import type { GiftCardPayment, GiftCardSettings, GiftCardStatus } from "../../services/giftCardApi";
import type { LoyaltyRules } from "../../services/loyaltyApi";
import { moneyText } from "../inventory/model";

export const LOYALTY = "/loyalty";
export const GIFT_CARDS = `${LOYALTY}/gift-cards`;

export const MEMBERS = `${LOYALTY}/members`;
export const STORE_CREDIT = `${LOYALTY}/store-credit`;

export const MODULE_TABS = [
  { id: "overview", label: "Overview" },
  { id: "program", label: "Loyalty program" },
  { id: "members", label: "Members" },
  { id: "gift-cards", label: "Gift cards" },
  { id: "store-credit", label: "Store credit" },
  { id: "designs", label: "Card designs" },
  { id: "settings", label: "Settings" },
] as const;

export type LoyaltyTab = (typeof MODULE_TABS)[number]["id"];

export const TAB_PATH: Record<LoyaltyTab, string> = {
  overview: LOYALTY,
  program: `${LOYALTY}/program`,
  members: MEMBERS,
  "gift-cards": GIFT_CARDS,
  "store-credit": STORE_CREDIT,
  designs: `${LOYALTY}/designs`,
  settings: `${LOYALTY}/settings`,
};

export const TAB_PERMISSIONS: Record<LoyaltyTab, readonly string[]> = {
  overview: ["loyalty.view", "loyalty.manage"],
  program: ["loyalty.view", "loyalty.manage"],
  members: ["loyalty.view", "loyalty.manage"],
  "gift-cards": ["gift_card.view", "gift_card.manage"],
  "store-credit": ["store_credit.view", "store_credit.issue"],
  designs: ["gift_card.view", "gift_card.manage"],
  settings: [],
};

export const GIFT_TABS: readonly LoyaltyTab[] = ["gift-cards", "designs", "settings"];
export const LOYALTY_TABS: readonly LoyaltyTab[] = ["overview", "program", "members", "store-credit", "settings"];

export function tabFromPath(pathname: string): LoyaltyTab {
  const found = MODULE_TABS.find((tab) => tab.id !== "overview" && pathname.startsWith(TAB_PATH[tab.id]));
  return found ? found.id : "overview";
}

export const STATUS_PILL: Record<GiftCardStatus, string> = {
  inactive: "pill pill-off",
  scheduled: "pill pill-zone",
  active: "pill",
  frozen: "pill pill-warn",
  expired: "pill pill-bad",
  redeemed: "pill pill-off",
  cancelled: "pill pill-off",
};

export const PRESET_AMOUNTS = [20, 50, 100, 150, 200, 250];

export type PaymentForm = {
  amount: string;
  paidVia: string;
  paymentReference: string;
  locationId: string;
  note: string;
};

export function emptyPayment(amount = ""): PaymentForm {
  return { amount, paidVia: "", paymentReference: "", locationId: "", note: "" };
}

export function amountError(value: string, settings: GiftCardSettings, balance = 0) {
  const amount = Number(value);
  if (!value.trim() || !Number.isFinite(amount)) {
    return "Enter the amount.";
  }
  if (amount < settings.minValue || amount > settings.maxValue) {
    return `Load from ${moneyText(settings.minValue)} to ${moneyText(settings.maxValue)} at a time.`;
  }
  if (balance + amount > settings.maxValue) {
    return `This would take the card over the ${moneyText(settings.maxValue)} limit.`;
  }
  return "";
}

export function paymentErrors(form: PaymentForm, settings: GiftCardSettings, balance = 0) {
  const errors: Record<string, string> = {};
  const amount = amountError(form.amount, settings, balance);
  if (amount) {
    errors.amount = amount;
  }
  if (!form.paidVia) {
    errors.paidVia = "Record how this card was paid for.";
  }
  return errors;
}

export function buildPayment(form: PaymentForm): GiftCardPayment {
  return {
    amount: Number(form.amount),
    paidVia: form.paidVia,
    paymentReference: form.paymentReference.trim() || null,
    locationId: form.locationId || null,
    note: form.note.trim() || null,
  };
}

export function needsApproval(amount: number, settings: GiftCardSettings, canApprove: boolean) {
  return settings.approvalThreshold != null && amount > settings.approvalThreshold && !canApprove;
}

export function pinError(pin: string) {
  return /^\d{4}$/.test(pin) ? "" : "The PIN must be four digits.";
}

export function themeOf(themes: GiftCardThemeOption[], value: string | null) {
  return themes.find((theme) => theme.value === value) ?? themes[0] ?? { value: "teal", label: "Teal", colour: "#0f766e", ink: "#ffffff" };
}

export function dayText(value: string | null) {
  return value ? new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString([], { dateStyle: "medium" }) : "No expiry";
}

export function stampText(value: string | null) {
  return value ? new Date(value).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : "—";
}

export function pointsText(value: number) {
  return `${Number.isInteger(value) ? value.toLocaleString() : value.toLocaleString(undefined, { maximumFractionDigits: 2 })} ${Math.abs(value) === 1 ? "point" : "points"}`;
}

export const CREDIT_PILL: Record<string, string> = {
  active: "pill",
  used: "pill pill-off",
  expired: "pill pill-bad",
  cancelled: "pill pill-off",
};

export const PROGRAM_PILL: Record<string, string> = {
  draft: "pill pill-off",
  active: "pill",
  paused: "pill pill-warn",
};

export type TierForm = { key: string; id: string | null; name: string; spend: string; multiplier: string; memberCount: number };

export type RuleForm = {
  type: string;
  pointsEarned: string;
  spendUnit: string;
  rounding: string;
  pointsPerDollarRedeemed: string;
  minimumSpend: string;
  cashbackPercent: string;
  cashbackCap: string;
  target: string;
  rewardAmount: string;
  visitHours: string;
  channels: string;
  locationIds: string[];
  products: { id: string; name: string }[];
  categoryIds: string[];
  tiers: TierForm[];
};

export function rulesFrom(form: RuleForm): LoyaltyRules {
  const number = (value: string) => Number(value) || 0;
  return {
    type: form.type,
    pointsEarned: number(form.pointsEarned),
    spendUnit: number(form.spendUnit),
    rounding: form.rounding,
    pointsPerDollarRedeemed: Math.round(number(form.pointsPerDollarRedeemed)),
    minimumSpend: number(form.minimumSpend),
    cashbackPercent: number(form.cashbackPercent),
    cashbackCap: number(form.cashbackCap),
    target: number(form.target),
    rewardAmount: number(form.rewardAmount),
    visitHours: Math.round(number(form.visitHours)),
    channels: form.channels,
    locationIds: form.locationIds,
    productIds: form.products.map((product) => product.id),
    categoryIds: form.categoryIds,
    tiers: form.tiers.map((tier) => ({ id: tier.id, name: tier.name.trim(), spend: number(tier.spend), multiplier: number(tier.multiplier), memberCount: tier.memberCount })),
  };
}
