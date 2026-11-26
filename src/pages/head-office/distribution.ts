import type { DataType, DistributionCounts, DistributionLocationSave, DistributionLocation, OwnerKind, SyncState } from "../../services/distributionApi";

export const DATA_TYPES: { id: DataType; label: string; single: string }[] = [
  { id: "products", label: "Products", single: "product" },
  { id: "categories", label: "Categories", single: "category" },
  { id: "brands", label: "Brands", single: "brand" },
  { id: "suppliers", label: "Suppliers", single: "supplier" },
];

export const OWNER_KINDS: {
  id: OwnerKind;
  label: string;
  short: string;
  note: string;
}[] = [
  {
    id: "head_office",
    label: "Head office stores",
    short: "Head office",
    note: "Owned by your business",
  },
  {
    id: "trading",
    label: "Trading company stores",
    short: "Trading company",
    note: "Owned by another company of yours",
  },
  {
    id: "franchise",
    label: "Franchise stores",
    short: "Franchise",
    note: "Owned by a franchisee",
  },
];

export const DISTRIBUTION_TABS = [
  { id: "locations", label: "Locations" },
  { id: "items", label: "Items" },
  { id: "rules", label: "Rules" },
  { id: "activity", label: "Activity" },
];

export const SYNC_STATE: Record<SyncState, { label: string; className: string }> = {
  synced: { label: "Up to date", className: "pill" },
  pending: { label: "Changes to send", className: "pill pill-warn" },
  off: { label: "Not sent", className: "pill pill-off" },
};

export function typeLabel(type: DataType) {
  return DATA_TYPES.find((entry) => entry.id === type)!;
}

export function ownerShort(kind: OwnerKind) {
  return OWNER_KINDS.find((entry) => entry.id === kind)?.short || "";
}

export function plural(count: number, single: string, many: string) {
  return `${count} ${count === 1 ? single : many}`;
}

export function locationSave(location: DistributionLocation): DistributionLocationSave {
  const receives = (type: DataType) => location.types.find((entry) => entry.dataType === type)?.receives ?? true;
  return {
    isPaused: location.isPaused,
    receivesProducts: receives("products"),
    receivesCategories: receives("categories"),
    receivesBrands: receives("brands"),
    receivesSuppliers: receives("suppliers"),
  };
}

export function receivesKey(type: DataType): keyof DistributionLocationSave {
  return `receives${type.charAt(0).toUpperCase()}${type.slice(1)}` as keyof DistributionLocationSave;
}

export function sentTotal(counts: DistributionCounts) {
  return counts.synced + counts.pending;
}

export function timeAgo(iso: string | null | undefined) {
  if (!iso) {
    return "";
  }
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (minutes < 1) {
    return "just now";
  }
  if (minutes < 60) {
    return `${minutes} min ago`;
  }
  const hours = Math.round(minutes / 60);
  if (hours < 48) {
    return `${hours} h ago`;
  }
  return `${Math.round(hours / 24)} days ago`;
}

export function lastSentText(location: DistributionLocation) {
  if (location.isPaused) {
    return "Paused";
  }
  return location.lastSentAt ? `Last updated ${timeAgo(location.lastSentAt)}` : "Nothing sent yet";
}
