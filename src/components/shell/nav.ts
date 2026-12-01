import type { NavId } from "../../constants/featureMap";

export const WORKSPACE_NAV = [
  { id: "overview", to: "/", label: "Overview", end: true, group: null, also: [], permissions: ["overview.view"] },
  { id: "sales", to: "/sales", label: "Sales", end: true, group: null, also: [], permissions: ["sales.view", "pos.sale_history"] },
  { id: "products", to: "/products", label: "Products", end: false, group: "Stock & purchasing", also: ["/categories", "/brands"], permissions: ["product.view", "product.manage", "category.view", "category.manage", "brand.view", "brand.manage"] },
  { id: "inventory", to: "/inventory", label: "Inventory", end: false, group: "Stock & purchasing", also: [], permissions: ["inventory.view", "inventory.manage", "purchasing.view", "purchasing.manage"] },
  { id: "labels", to: "/labels", label: "Labels & barcodes", end: false, group: "Stock & purchasing", also: [], permissions: ["label.print"] },
  { id: "price-changes", to: "/price-changes", label: "Bulk sales price change", end: false, group: "Stock & purchasing", also: [], permissions: ["price_change.view", "price_change.manage"] },
  { id: "suppliers", to: "/suppliers", label: "Suppliers", end: false, group: "Stock & purchasing", also: [], permissions: ["supplier.view", "supplier.manage", "purchasing.view", "purchasing.manage"] },
  { id: "customers", to: "/customers", label: "Customers", end: false, group: "Customers & growth", also: [], permissions: ["customer.view", "customer.manage", "customer_account.view", "customer_account.manage"] },
  { id: "loyalty", to: "/loyalty", label: "Loyalty & gift cards", end: false, group: "Customers & growth", also: [], permissions: ["loyalty.view", "loyalty.manage", "store_credit.view", "store_credit.issue", "gift_card.view", "gift_card.manage"] },
  { id: "promotions", to: "/promotions", label: "Promotions", end: false, group: "Customers & growth", also: [], permissions: ["promotion.view", "promotion.manage"] },
  { id: "reports", to: "/reports", label: "Reports", end: true, group: "Manage business", also: [], permissions: ["report.view"] },
  { id: "head-office", to: "/head-office", label: "Head office", end: false, group: "Manage business", also: [], everyStore: true, permissions: ["head_office.view", "head_office.manage", "location_settings.view", "location_settings.manage"] },
  { id: "staffs", to: "/staffs", label: "Staff", end: false, group: "Manage business", also: [], permissions: ["user.view", "user.manage", "role.view", "role.manage"] },
  { id: "settings", to: "/settings", label: "Settings", end: false, group: "Manage business", also: ["/devices"], permissions: ["location_settings.view", "location_settings.manage"] },
  { id: "platform", to: "/platform", label: "Platform", end: false, group: "POSApt", also: [], permissions: [], superAdmin: true },
] as const satisfies ReadonlyArray<{ id: NavId; to: string; label: string; end: boolean; group: string | null; also: readonly string[]; permissions: readonly string[]; everyStore?: boolean; superAdmin?: boolean }>;
