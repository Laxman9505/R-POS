export const MODULE_TABS = [
  { id: "business", label: "Business" },
  { id: "locations", label: "Locations" },
  { id: "companies", label: "Companies" },
  { id: "franchisees", label: "Franchisees" },
  { id: "store-groups", label: "Store groups" },
  { id: "price-books", label: "Price books" },
  { id: "distribution", label: "Distribution" },
] as const;

export const TAB_PATH: Record<(typeof MODULE_TABS)[number]["id"], string> = {
  business: "/head-office",
  locations: "/head-office/locations",
  companies: "/head-office/companies",
  franchisees: "/head-office/franchisees",
  "store-groups": "/head-office/store-groups",
  "price-books": "/head-office/price-books",
  distribution: "/head-office/distribution",
};

export const PRICE_ZONE = "price_zone";

export const STATUS_FILTER = [
  { value: "", label: "All statuses" },
  { value: "true", label: "Active" },
  { value: "false", label: "Inactive" },
] as const;

export const BOOK_SCOPES = [
  { value: "zone", label: "A price zone" },
  { value: "location", label: "One location" },
] as const;

export function tabFromPath(pathname: string) {
  if (pathname.startsWith("/head-office/locations")) {
    return "locations";
  }
  if (pathname.startsWith("/head-office/companies")) {
    return "companies";
  }
  if (pathname.startsWith("/head-office/franchisees")) {
    return "franchisees";
  }
  if (pathname.startsWith("/head-office/store-groups")) {
    return "store-groups";
  }
  if (pathname.startsWith("/head-office/price-books")) {
    return "price-books";
  }
  if (pathname.startsWith("/head-office/distribution")) {
    return "distribution";
  }
  return "business";
}

export function money(value: number) {
  return `$${value.toFixed(2)}`;
}

export function differenceText(price: number, headOffice: number) {
  const change = price - headOffice;
  if (Math.abs(change) < 0.005) {
    return "Same as head office";
  }
  const sign = change > 0 ? "+" : "−";
  const percent = headOffice > 0 ? ` (${sign}${Math.abs((change / headOffice) * 100).toFixed(1)}%)` : "";
  return `${sign}${money(Math.abs(change))}${percent}`;
}

export const ROUNDINGS = [
  { value: "none", label: "No rounding" },
  { value: "nearest_5c", label: "Nearest 5c" },
  { value: "nearest_10c", label: "Nearest 10c" },
  { value: "whole_dollar", label: "Whole dollar" },
  { value: "end_99", label: "Up to .99 (3.99)" },
  { value: "end_95", label: "Up to .95 (3.95)" },
  { value: "end_9c", label: "Up to 9c (3.39)" },
] as const;

export const ADJUST_TYPES = [
  { value: "percent", label: "% from head office" },
  { value: "amount", label: "$ from head office" },
] as const;

const cents = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export function roundPrice(value: number, rounding: string) {
  if (value <= 0) {
    return 0;
  }
  switch (rounding) {
    case "nearest_5c":
      return cents(Math.max(0.05, Math.round(value / 0.05) * 0.05));
    case "nearest_10c":
      return cents(Math.max(0.1, Math.round(value / 0.1) * 0.1));
    case "whole_dollar":
      return cents(Math.max(1, Math.round(value)));
    case "end_99":
      return cents(Math.ceil(value + 0.01 - 1e-9) - 0.01);
    case "end_95":
      return cents(Math.ceil(value + 0.05 - 1e-9) - 0.05);
    case "end_9c":
      return cents(Math.ceil((value + 0.01) * 10 - 1e-9) / 10 - 0.01);
    default:
      return cents(value);
  }
}

export function adjustedPrice(headOffice: number, type: string, adjust: number, rounding: string) {
  const moved = type === "amount" ? headOffice + adjust : headOffice * (1 + adjust / 100);
  return roundPrice(Math.max(0, moved), rounding);
}

export type MatrixDrafts = Record<string, number | null>;

export function draftKey(columnKey: string, variantId: string) {
  return `${columnKey}|${variantId}`;
}

export const FRANCHISEE_TABS = [
  { id: "company", label: "Company" },
  { id: "agreement", label: "Agreement" },
  { id: "compliance", label: "Compliance" },
  { id: "locations", label: "Locations" },
] as const;

export const STATUSES_NEEDING_REASON = ["suspended", "terminated"];

export const COMPLIANCE_STATE: Record<string, { label: string; className: string }> = {
  done: { label: "Done", className: "pill" },
  missing: { label: "Missing", className: "pill pill-warn" },
  expires_soon: { label: "Expires soon", className: "pill pill-warn" },
  expired: { label: "Expired", className: "pill pill-bad" },
};

export function franchiseeStatusClass(status: string) {
  if (status === "active") {
    return "pill";
  }
  if (status === "suspended" || status === "terminated") {
    return "pill pill-bad";
  }
  return "pill pill-warn";
}

export const COMPANY_KIND_FILTER = [
  { value: "", label: "All types" },
  { value: "trading", label: "Trading company" },
  { value: "franchisee", label: "Franchisee" },
] as const;

export type CompanyForm = {
  legalName: string;
  tradingName: string;
  businessNumber: string;
  invoiceCode: string;
  gstRegistered: boolean;
  address: string;
  phone: string;
  email: string;
  isActive: boolean;
};

export const emptyCompanyForm: CompanyForm = {
  legalName: "",
  tradingName: "",
  businessNumber: "",
  invoiceCode: "",
  gstRegistered: true,
  address: "",
  phone: "",
  email: "",
  isActive: true,
};

export function blankText(value: string) {
  const trimmed = value.trim();
  return trimmed || null;
}

export function companyErrors(form: CompanyForm) {
  const errors: Record<string, string> = {};
  const legalName = form.legalName.trim();
  if (!legalName) {
    errors.legalName = "Legal company name is required.";
  } else if (legalName.length > 200) {
    errors.legalName = "Legal company name is too long.";
  }
  if (form.tradingName.trim().length > 200) {
    errors.tradingName = "Trading name is too long.";
  }
  const code = form.invoiceCode.trim();
  if (code && !/^[A-Za-z0-9]{2,10}$/.test(code)) {
    errors.invoiceCode = "The invoice code is 2 to 10 letters or numbers.";
  }
  if (form.address.trim().length > 300) {
    errors.address = "Address is too long.";
  }
  if (form.phone.trim().length > 30) {
    errors.phone = "Phone is too long.";
  }
  const email = form.email.trim();
  if (email.length > 200) {
    errors.email = "Email is too long.";
  } else if (email && !email.includes("@")) {
    errors.email = "Enter a valid email.";
  }
  return errors;
}
