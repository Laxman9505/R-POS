import { FEATURE_MAP } from "../../constants/featureMap";

export type SettingsTab = keyof typeof FEATURE_MAP.settings.tabs;

export type SettingsItem = { id: SettingsTab; label: string; path: string; description: string };

export type SettingsGroup = { id: string; title: string; items: SettingsItem[] };

export const SETTINGS_GROUPS: SettingsGroup[] = [
  {
    id: "products",
    title: "Products & stock",
    items: [
      { id: "item-fields", label: "Item fields", path: "/settings/item-fields", description: "Extra details your products carry. Show, require or add your own." },
      { id: "units", label: "Units", path: "/settings/units", description: "The units stock is sold, bought, counted and measured in." },
      { id: "stock-areas", label: "Stock areas", path: "/settings/stock-areas", description: "Warehouses, aisles, bays and bins inside each store." },
      { id: "reporting-groups", label: "Reporting groups", path: "/settings/reporting-groups", description: "Group products for reports, separate from categories." },
    ],
  },
  {
    id: "selling",
    title: "Selling & checkout",
    items: [
      { id: "tax", label: "GST & tax", path: "/settings/tax", description: "GST registration, how prices are typed, and your rates." },
      { id: "service-charges", label: "Service charges", path: "/settings/service-charges", description: "Surcharges added to a sale, such as public holidays." },
      { id: "order-types", label: "Order types", path: "/settings/order-types", description: "How an order is taken, such as in store, pickup or delivery." },
      { id: "refund-reasons", label: "Refund reasons", path: "/settings/refund-reasons", description: "Reasons staff pick when they refund a sale." },
    ],
  },
  {
    id: "devices",
    title: "Registers & printing",
    items: [
      { id: "registers", label: "Registers", path: "/devices/registers", description: "The tills in each store and how they are set up." },
      { id: "pos-devices", label: "POS devices", path: "/devices/pos-devices", description: "Tablets and terminals linked to a register." },
      { id: "printers", label: "Printers", path: "/devices", description: "Receipt, label and kitchen printers." },
      { id: "receipt-templates", label: "Receipt templates", path: "/devices/receipt-templates", description: "What a printed or emailed receipt shows." },
    ],
  },
];

export const SETTINGS_ITEMS: SettingsItem[] = SETTINGS_GROUPS.flatMap((group) => group.items);

export function tabFromPath(pathname: string): SettingsTab | "home" {
  const path = pathname.replace(/\/+$/, "");
  const exact = SETTINGS_ITEMS.find((item) => item.path === path);
  if (exact) {
    return exact.id;
  }
  const nested = [...SETTINGS_ITEMS].sort((a, b) => b.path.length - a.path.length).find((item) => path.startsWith(`${item.path}/`));
  return nested ? nested.id : "home";
}

export function settingsMatch(item: SettingsItem, term: string) {
  const text = term.trim().toLowerCase();
  return !text || item.label.toLowerCase().includes(text) || item.description.toLowerCase().includes(text);
}

export function lineKey() {
  return crypto.randomUUID();
}

export function requireName(name: string, required: string, tooLong: string) {
  const trimmed = name.trim();
  if (!trimmed) {
    return required;
  }
  if (trimmed.length > 200) {
    return tooLong;
  }
  return "";
}

export function duplicateIndexes(values: string[]) {
  const seen = new Map<string, number>();
  const bad = new Set<number>();
  values.forEach((value, index) => {
    const key = value.trim().toLowerCase();
    if (!key) {
      return;
    }
    if (seen.has(key)) {
      bad.add(index);
    } else {
      seen.set(key, index);
    }
  });
  return bad;
}
