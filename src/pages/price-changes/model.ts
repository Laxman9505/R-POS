import type { PriceChange, PriceChangeItem, PriceChangeStatus } from "../../services/priceChangeApi";

export const PRICE_CHANGES = "/price-changes";

export const STATUS_PILL: Record<PriceChangeStatus, string> = {
  draft: "pill pill-off",
  scheduled: "pill pill-zone",
  applied: "pill",
  cancelled: "pill pill-off",
  reversed: "pill pill-warn",
};

export type RuleForm = {
  direction: string;
  method: string;
  amount: string;
  rounding: string;
  reason: string;
  note: string;
};

export type ChosenItem = Pick<PriceChangeItem, "variantId" | "sku" | "name" | "priceIncTax">;

export function emptyRule(): RuleForm {
  return { direction: "increase", method: "percent", amount: "10", rounding: "none", reason: "supplier_cost", note: "" };
}

export function ruleFromRecord(record: PriceChange): RuleForm {
  return {
    direction: record.direction,
    method: record.method,
    amount: String(record.amount),
    rounding: record.rounding,
    reason: record.reason,
    note: record.note || "",
  };
}

export function ruleError(rule: RuleForm) {
  const amount = Number(rule.amount);
  if (rule.amount.trim() === "" || Number.isNaN(amount) || amount < 0) {
    return rule.direction === "set" ? "Enter the new price." : "Enter how much to change prices by.";
  }
  if (rule.direction !== "set" && amount === 0) {
    return "Enter how much to change prices by.";
  }
  if (rule.direction === "decrease" && rule.method === "percent" && amount >= 100) {
    return "A decrease must be less than 100%.";
  }
  return null;
}

export function overrideError(overrides: Record<string, string>) {
  return Object.values(overrides).some((value) => value.trim() !== "" && (Number.isNaN(Number(value)) || Number(value) < 0)) ? "Each new price must be zero or more." : null;
}

export function percentText(value: number | null) {
  return value == null ? "—" : `${value.toFixed(1)}%`;
}

export function storePriceText(count: number) {
  return count === 1 ? "1 store price stays as it is" : `${count} store prices stay as they are`;
}
