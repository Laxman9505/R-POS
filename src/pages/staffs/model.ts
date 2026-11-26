export const MODULE_TABS = [
  { id: "staff", label: "Staff" },
  { id: "roles", label: "Roles" },
] as const;

export const STATUS_FILTER = [
  { value: "", label: "All statuses" },
  { value: "true", label: "Active" },
  { value: "false", label: "Inactive" },
] as const;

export const TAB_PATH: Record<(typeof MODULE_TABS)[number]["id"], string> = {
  staff: "/staffs",
  roles: "/staffs/roles",
};

export const AREAS = [
  { id: "back_office", label: "Back office" },
  { id: "pos", label: "Point of sale" },
] as const;

export function tabFromPath(pathname: string) {
  if (pathname.startsWith("/staffs/roles")) {
    return "roles";
  }
  return "staff";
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

export function requireUsername(value: string) {
  const username = value.trim().toLowerCase();
  if (!username) {
    return "Username is required.";
  }
  if (username.length < 3 || username.length > 50) {
    return "Username must be 3 to 50 characters.";
  }
  if (!/^[a-z0-9._-]+$/.test(username)) {
    return "Use letters, numbers, dots, underscores, or hyphens.";
  }
  return "";
}

export function requireEmail(value: string) {
  const email = value.trim().toLowerCase();
  if (!email) {
    return "Email is required.";
  }
  if (email.length > 200) {
    return "Email is too long.";
  }
  if (!email.includes("@")) {
    return "Enter a valid email.";
  }
  return "";
}

export function requirePassword(value: string, required: boolean) {
  if (!value) {
    return required ? "Password is required." : "";
  }
  if (value.length < 8 || !/[a-zA-Z]/.test(value) || !/\d/.test(value)) {
    return "Password must be at least 8 characters and include a letter and a number.";
  }
  return "";
}
