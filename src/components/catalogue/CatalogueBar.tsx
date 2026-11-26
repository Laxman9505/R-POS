import { useNavigate } from "react-router-dom";
import type { ReactNode } from "react";
import { FEATURE_MAP, filterById } from "../../constants/featureMap";
import { useFeatureAccess } from "../../hooks/useFeatureAccess";
import { PageHeading, Tabs } from "../ui";

export const CATALOGUE_TABS = [
  { id: "products", label: "Products" },
  { id: "categories", label: "Categories" },
  { id: "brands", label: "Brands" },
  { id: "missing", label: "Missing details" },
] as const;

const CATALOGUE_PATH: Record<(typeof CATALOGUE_TABS)[number]["id"], string> = {
  products: "/products",
  categories: "/categories",
  brands: "/brands",
  missing: "/products/missing",
};

export function CatalogueBar({ tab, action }: { tab: (typeof CATALOGUE_TABS)[number]["id"]; action?: ReactNode }) {
  const navigate = useNavigate();
  const access = useFeatureAccess();
  const tabs = filterById(access, FEATURE_MAP.products.lists, CATALOGUE_TABS);
  return (
    <div className="module-bar">
      <PageHeading title="Products" action={action} />
      <Tabs tabs={tabs} value={tab} onChange={(id) => navigate(CATALOGUE_PATH[id as keyof typeof CATALOGUE_PATH])} />
    </div>
  );
}
