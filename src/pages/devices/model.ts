export const STATUS_FILTER = [
  { value: "", label: "All statuses" },
  { value: "true", label: "Active" },
  { value: "false", label: "Inactive" },
] as const;

export const KINDS = [
  { value: "receipt", label: "Receipt" },
  { value: "label", label: "Label" },
] as const;

export const PLATFORMS = [
  { value: "windows", label: "Windows" },
  { value: "android", label: "Android" },
] as const;

export const LAYOUTS = [
  { value: "ltr", label: "Left to right" },
  { value: "rtl", label: "Right to left" },
] as const;

export const RECEIPT_STYLES = [
  { value: "thermal", label: "Thermal" },
  { value: "invoice", label: "Invoice" },
] as const;

export const DISCOUNT_DISPLAYS = [
  { value: "none", label: "Don't print discounts" },
  { value: "total", label: "Discount total" },
  { value: "line_and_total", label: "Each line and the total" },
] as const;

export const COPIES = [
  { value: "1", label: "1" },
  { value: "2", label: "2" },
  { value: "3", label: "3" },
  { value: "4", label: "4" },
  { value: "5", label: "5" },
] as const;

export function styleLabel(style: string) {
  return RECEIPT_STYLES.find((item) => item.value === style)?.label || style;
}

export function kindLabel(kind: string) {
  return KINDS.find((item) => item.value === kind)?.label || kind;
}

export function platformLabel(platform: string) {
  return PLATFORMS.find((item) => item.value === platform)?.label || platform;
}

export function requireDeviceCode(value: string) {
  const code = value.trim().toLowerCase();
  if (!code) {
    return "Device code is required.";
  }
  if (code.length > 50) {
    return "Device code is too long.";
  }
  if (!/^[a-z0-9][a-z0-9._-]*$/.test(code)) {
    return "Use letters, numbers, dots, underscores, or hyphens.";
  }
  return "";
}

export function requireText(value: string, required: string, tooLong: string, max = 200) {
  const trimmed = value.trim();
  if (!trimmed) {
    return required;
  }
  if (trimmed.length > max) {
    return tooLong;
  }
  return "";
}

export function requirePrefix(value: string) {
  const prefix = value.trim().toLowerCase();
  if (!prefix) {
    return "";
  }
  if (prefix.length > 10) {
    return "Receipt prefix is too long.";
  }
  if (!/^[a-z0-9-]+$/.test(prefix)) {
    return "Use letters, numbers, or hyphens.";
  }
  return "";
}

export function webAddress(value: string, label: string) {
  const text = value.trim();
  if (!text) {
    return "";
  }
  if (text.length > 300) {
    return `${label} is too long.`;
  }
  if (!/^https?:\/\//i.test(text)) {
    return `Enter a full ${label} starting with https://.`;
  }
  return "";
}

export function addressTip(printerTypeName: string) {
  if (printerTypeName === "USB") {
    return "The Windows printer name.";
  }
  if (printerTypeName === "Bluetooth") {
    return "The Bluetooth id of this printer.";
  }
  return "The IP address of this printer.";
}
