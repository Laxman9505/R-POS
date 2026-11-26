import { useCallback, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ListToolbar } from "../../components/catalogue/ListToolbar";
import { Pagination } from "../../components/catalogue/Pagination";
import { Button, Switch, TextField } from "../../components/form-items";
import { Sheet, TableLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { usePagedList } from "../../hooks/usePagedList";
import { getPurchasingFormData, type PurchasingFormData } from "../../services/formDataApi";
import type { ListFilter } from "../../services/listApi";
import type { DocumentFilters } from "../../services/listApi";
import { exportPurchaseOrders, listPurchaseOrders, savePurchasingSettings } from "../../services/purchasingApi";
import { DocumentFilterRow, hasFilters, NO_FILTERS, readyFilters, startingFilters } from "../../components/catalogue/DocumentFilterRow";
import { badNumber, dateText, moneyText, ORDER_FILTER, ORDER_STATUS, ORDERS } from "./model";

type SettingsForm = { approvalRequired: boolean; approvalThreshold: string; receiveTolerancePercent: string; allowReceiveWithoutOrder: boolean; priceTolerancePercent: string; totalTolerance: string };

export function PurchaseOrderList() {
  const navigate = useNavigate();
  const toast = useToast();
  const [params] = useSearchParams();
  const [filters, setFilters] = useState<DocumentFilters>(() => ({ ...startingFilters(), status: params.get("status") || "" }));
  const [exporting, setExporting] = useState(false);
  const [data, setData] = useState<PurchasingFormData | null>(null);
  const [settings, setSettings] = useState<SettingsForm | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const load = useCallback((filter: ListFilter) => listPurchaseOrders({ ...filter, ...readyFilters(filters) }), [filters]);
  const list = usePagedList(load);

  useEffect(() => {
    getPurchasingFormData()
      .then(setData)
      .catch((error) => toast.error(readApiError(error)));
  }, [toast]);

  function openSettings() {
    if (!data) {
      return;
    }
    setErrors({});
    setSettings({
      approvalRequired: data.settings.approvalRequired,
      approvalThreshold: data.settings.approvalThreshold == null ? "" : String(data.settings.approvalThreshold),
      receiveTolerancePercent: String(data.settings.receiveTolerancePercent),
      allowReceiveWithoutOrder: data.settings.allowReceiveWithoutOrder,
      priceTolerancePercent: String(data.settings.priceTolerancePercent),
      totalTolerance: String(data.settings.totalTolerance),
    });
  }

  async function saveSettings() {
    if (!settings || !data) {
      return;
    }
    const next: Record<string, string> = {};
    if (badNumber(settings.approvalThreshold)) {
      next.approvalThreshold = "The threshold cannot be negative.";
    }
    if (badNumber(settings.receiveTolerancePercent, { max: 100, allowEmpty: false })) {
      next.receiveTolerancePercent = "Enter a percentage between 0 and 100.";
    }
    if (badNumber(settings.priceTolerancePercent, { max: 100, allowEmpty: false })) {
      next.priceTolerancePercent = "Enter a percentage between 0 and 100.";
    }
    if (badNumber(settings.totalTolerance, { allowEmpty: false })) {
      next.totalTolerance = "Enter an amount of zero or more.";
    }
    setErrors(next);
    if (Object.keys(next).length > 0) {
      return;
    }
    setSaving(true);
    try {
      const saved = await savePurchasingSettings({
        approvalRequired: settings.approvalRequired,
        approvalThreshold: settings.approvalRequired && settings.approvalThreshold.trim() ? Number(settings.approvalThreshold) : null,
        receiveTolerancePercent: Number(settings.receiveTolerancePercent),
        allowReceiveWithoutOrder: settings.allowReceiveWithoutOrder,
        priceTolerancePercent: Number(settings.priceTolerancePercent),
        totalTolerance: Number(settings.totalTolerance),
      });
      setData({ ...data, settings: saved });
      setSettings(null);
      toast.success("Purchasing settings saved.");
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setSaving(false);
    }
  }

  async function runExport() {
    setExporting(true);
    try {
      await exportPurchaseOrders({ page: 1, pageSize: 10, searchKeywords: list.search.trim(), sort: "", ...readyFilters(filters) });
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setExporting(false);
    }
  }

  return (
    <>
      <ListToolbar
        value={list.search}
        placeholder="Search by order number, supplier or reference"
        onChange={list.setSearch}
        action={
          <>
            <Button icon="export" variant="secondary" loading={exporting} onClick={runExport}>
              Export
            </Button>
            {data?.canChangeSettings ? (
              <Button icon="settings" variant="secondary" onClick={openSettings}>
                Purchasing settings
              </Button>
            ) : null}
            <Button icon="add" variant="primary" onClick={() => navigate(`${ORDERS}/new`)}>
              New purchase order
            </Button>
          </>
        }
      />
      <DocumentFilterRow
        value={filters}
        statuses={ORDER_FILTER}
        dateLabel="Ordered"
        locations={data?.locations || []}
        suppliers={data?.suppliers || []}
        onChange={(next) => {
          setFilters(next);
          list.setPage(1);
        }}
      />
      <div className="list-sheet">
        <div className={list.loading ? "table-wrap is-loading" : "table-wrap"}>
          <TableLoader loading={list.loading} />
          <table className="record-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Deliver to</th>
                <th>Status</th>
                <th>Ordered</th>
                <th>Expected</th>
                <th>Lines</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {list.result.data.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={7}>
                    {!list.ready ? "Loading purchase orders" : list.search || hasFilters(filters) ? "No purchase orders match that search." : "No purchase orders yet."}
                  </td>
                </tr>
              ) : (
                list.result.data.map((order) => (
                  <tr key={order.id} className="row-link" onClick={() => navigate(`${ORDERS}/${order.id}`)}>
                    <td>
                      <span className="cell-strong">{order.number}</span>
                      <span className="cell-sub">{order.supplierName}</span>
                    </td>
                    <td>{order.locationName}</td>
                    <td>
                      <span className={ORDER_STATUS[order.status]}>{order.statusLabel}</span>
                      {order.requestedByName ? <span className="cell-sub">Raised by {order.requestedByName}</span> : null}
                    </td>
                    <td>{dateText(order.orderDate)}</td>
                    <td>{dateText(order.expectedDate)}</td>
                    <td>{order.lineCount}</td>
                    <td>{moneyText(order.total)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination list={list} />
      </div>
      <Sheet
        open={Boolean(settings)}
        title="Purchasing settings"
        description="These rules apply to every purchase order and delivery in the business."
        onClose={() => setSettings(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setSettings(null)}>
              Cancel
            </Button>
            <Button variant="primary" loading={saving} onClick={saveSettings}>
              Save settings
            </Button>
          </>
        }
      >
        {settings ? (
          <div className="form">
            <Switch
              label="Orders need approval"
              hint="A submitted order waits until someone else with approval rights approves it."
              checked={settings.approvalRequired}
              onChange={(approvalRequired) => setSettings({ ...settings, approvalRequired })}
            />
            {settings.approvalRequired ? (
              <TextField
                label="Approve automatically under"
                type="number"
                placeholder="No limit"
                hint="Orders with a total below this amount are approved on submit. Leave empty to approve every order."
                value={settings.approvalThreshold}
                error={errors.approvalThreshold}
                onChange={(approvalThreshold) => setSettings({ ...settings, approvalThreshold })}
              />
            ) : null}
            <TextField
              label="Over-delivery allowed (%)"
              type="number"
              placeholder="0"
              hint="How much more than ordered can be received on a line. 0 means no more than ordered."
              value={settings.receiveTolerancePercent}
              error={errors.receiveTolerancePercent}
              onChange={(receiveTolerancePercent) => setSettings({ ...settings, receiveTolerancePercent })}
            />
            <TextField
              label="Invoice price tolerance (%)"
              type="number"
              hint="A supplier invoice price this close to the delivery cost still matches."
              value={settings.priceTolerancePercent}
              error={errors.priceTolerancePercent}
              onChange={(priceTolerancePercent) => setSettings({ ...settings, priceTolerancePercent })}
            />
            <TextField
              label="Invoice total tolerance ($)"
              type="number"
              hint="Rounding allowed between the invoice lines and the supplier's printed total."
              value={settings.totalTolerance}
              error={errors.totalTolerance}
              onChange={(totalTolerance) => setSettings({ ...settings, totalTolerance })}
            />
            <Switch
              label="Allow deliveries without a purchase order"
              hint="Staff can receive stock from a supplier without choosing an order first."
              checked={settings.allowReceiveWithoutOrder}
              onChange={(allowReceiveWithoutOrder) => setSettings({ ...settings, allowReceiveWithoutOrder })}
            />
            {data?.settings.updatedAt ? (
              <p className="calc-line">
                Last changed {new Date(data.settings.updatedAt).toLocaleString()}
                {data.settings.updatedByName ? ` by ${data.settings.updatedByName}` : ""}.
              </p>
            ) : null}
          </div>
        ) : null}
      </Sheet>
    </>
  );
}
