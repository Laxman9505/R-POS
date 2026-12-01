export const MODULE_TABS = [
  { id: "businesses", label: "Businesses" },
  { id: "activity", label: "Activity" },
  { id: "audit", label: "Audit" },
] as const;

export type PlatformTab = (typeof MODULE_TABS)[number]["id"];

export const TAB_PATH: Record<PlatformTab, string> = {
  businesses: "/platform",
  activity: "/platform/activity",
  audit: "/platform/audit",
};

export function tabFromPath(pathname: string): PlatformTab {
  if (pathname.startsWith(TAB_PATH.activity)) {
    return "activity";
  }
  if (pathname.startsWith(TAB_PATH.audit)) {
    return "audit";
  }
  return "businesses";
}

export function statusPill(status: string) {
  return status === "active" ? "pill" : "pill pill-bad";
}

export function whenText(value: string | null) {
  return value ? new Date(value).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : "—";
}

export function dateText(value: string) {
  return new Date(value).toLocaleDateString([], { dateStyle: "medium" });
}

export function countText(value: number, one: string, many: string) {
  return `${value.toLocaleString()} ${value === 1 ? one : many}`;
}

export const METHOD_FILTER = [
  { value: "", label: "Everything" },
  { value: "POST", label: "Creates and actions" },
  { value: "PUT", label: "Updates" },
  { value: "DELETE", label: "Deletes" },
  { value: "GET", label: "Downloads" },
];

export function resultPill(result: string) {
  return result === "success" ? "pill" : result === "failed" || result === "denied" ? "pill pill-bad" : "pill pill-warn";
}
