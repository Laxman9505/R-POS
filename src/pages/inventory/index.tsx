import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { PageHeading, Tabs } from "../../components/ui";
import { FEATURE_MAP, filterById } from "../../constants/featureMap";
import { useFeatureAccess } from "../../hooks/useFeatureAccess";
import { usePermissions } from "../../hooks/usePermissions";
import { AdjustmentList } from "./AdjustmentList";
import { MovementList } from "./MovementList";
import { RecallList } from "./RecallList";
import { ReplenishmentList } from "./ReplenishmentList";
import { StockLevelList } from "./StockLevelList";
import { StocktakeList } from "./StocktakeList";
import { TransferList } from "./TransferList";
import { inventoryTabFromPath, MODULE_TABS, TAB_PERMISSIONS, type InventoryTab } from "./model";

export default function Inventory() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const tab = inventoryTabFromPath(pathname);
  const access = useFeatureAccess();
  const permissions = usePermissions();
  const moduleTabs = filterById(access, FEATURE_MAP.inventory.tabs, MODULE_TABS).filter((item) => permissions.canAny(TAB_PERMISSIONS[item.id as InventoryTab]));
  const allowed = moduleTabs.some((item) => item.id === tab);

  useEffect(() => {
    if (!allowed && moduleTabs.length > 0) {
      const first = moduleTabs[0].id;
      navigate(first === "adjustments" ? "/inventory" : `/inventory/${first}`, { replace: true });
    }
  }, [allowed, moduleTabs, navigate]);

  return (
    <>
      <div className="module-bar">
        <PageHeading title="Inventory" />
        <Tabs tabs={moduleTabs} value={tab} onChange={(id) => navigate(id === "adjustments" ? "/inventory" : `/inventory/${id}`)} />
      </div>
      {allowed && tab === "movements" ? <MovementList /> : null}
      {allowed && tab === "transfers" ? <TransferList /> : null}
      {allowed && tab === "stocktakes" ? <StocktakeList /> : null}
      {allowed && tab === "recalls" ? <RecallList /> : null}
      {allowed && tab === "replenishment" ? <ReplenishmentList /> : null}
      {allowed && tab === "stock-levels" ? <StockLevelList /> : null}
      {allowed && tab === "adjustments" ? <AdjustmentList /> : null}
    </>
  );
}
