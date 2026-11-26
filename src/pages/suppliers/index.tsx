import { useLocation, useNavigate } from "react-router-dom";
import { PageHeading, Tabs } from "../../components/ui";
import { FEATURE_MAP, filterById } from "../../constants/featureMap";
import { useFeatureAccess } from "../../hooks/useFeatureAccess";
import { CreditNoteList } from "./CreditNoteList";
import { InvoiceList } from "./InvoiceList";
import { MODULE_TABS, type ModuleTab } from "./model";
import { PurchaseOrderList } from "./PurchaseOrderList";
import { ReceiptList } from "./ReceiptList";
import { SupplierList } from "./SupplierList";

export default function Suppliers() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const tab: ModuleTab = pathname.startsWith("/suppliers/orders")
    ? "orders"
    : pathname.startsWith("/suppliers/receipts")
      ? "receipts"
      : pathname.startsWith("/suppliers/credits")
        ? "credits"
        : pathname.startsWith("/suppliers/invoices")
          ? "invoices"
          : "suppliers";
  const access = useFeatureAccess();
  const moduleTabs = filterById(access, FEATURE_MAP.suppliers.tabs, MODULE_TABS);

  return (
    <>
      <div className="module-bar">
        <PageHeading title="Suppliers" />
        <Tabs tabs={moduleTabs} value={tab} onChange={(id) => navigate(id === "suppliers" ? "/suppliers" : `/suppliers/${id}`)} />
      </div>
      {tab === "suppliers" ? <SupplierList /> : null}
      {tab === "orders" ? <PurchaseOrderList /> : null}
      {tab === "receipts" ? <ReceiptList /> : null}
      {tab === "invoices" ? <InvoiceList /> : null}
      {tab === "credits" ? <CreditNoteList /> : null}
    </>
  );
}
