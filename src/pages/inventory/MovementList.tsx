import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ListToolbar } from "../../components/catalogue/ListToolbar";
import { Pagination } from "../../components/catalogue/Pagination";
import { SelectField } from "../../components/form-items";
import { TableLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { usePagedList } from "../../hooks/usePagedList";
import { getStockAdjustmentFormData, type StockAdjustmentFormData } from "../../services/formDataApi";
import type { ListFilter } from "../../services/listApi";
import { listStockMovements } from "../../services/stockApi";
import { moneyText, quantityText, signedText, STATUS_LABEL } from "./model";
import { readWorkingLocation } from "../../helpers/workingLocation";

const PAGE_SIZE = 25;

export function MovementList() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const variantId = params.get("variantId") || "";
  const [data, setData] = useState<StockAdjustmentFormData | null>(null);
  const [locationId, setLocationId] = useState(readWorkingLocation);
  const [status, setStatus] = useState("");
  const load = useCallback((filter: ListFilter) => listStockMovements({ ...filter, variantId, locationId, status }), [variantId, locationId, status]);
  const list = usePagedList(load, PAGE_SIZE);
  const first = list.result.data[0];

  useEffect(() => {
    getStockAdjustmentFormData()
      .then(setData)
      .catch((error) => toast.error(readApiError(error)));
  }, [toast]);

  const filtered = Boolean(list.search || locationId || status || variantId);

  return (
    <>
      <ListToolbar value={list.search} placeholder="Search by SKU, product, batch or document" onChange={list.setSearch} />
      <div className="filter-row">
        <SelectField
          label="Location"
          value={locationId}
          options={[
            { value: "", label: "All locations" },
            ...(data?.locations || []).map((location) => ({
              value: location.id,
              label: location.name,
            })),
          ]}
          onChange={(value) => {
            setLocationId(value);
            list.setPage(1);
          }}
        />
        <SelectField
          label="Status"
          value={status}
          options={[{ value: "", label: "All statuses" }, ...(data?.statuses || [])]}
          onChange={(value) => {
            setStatus(value);
            list.setPage(1);
          }}
        />
      </div>
      {variantId ? (
        <p className="calc-line list-note">
          Showing the history of {first ? `${first.sku} · ${first.productName}` : "one SKU"}.{" "}
          <button type="button" className="text-btn" onClick={() => setParams({})}>
            Show every SKU
          </button>
        </p>
      ) : null}
      <div className="list-sheet">
        <div className={list.loading ? "table-wrap is-loading" : "table-wrap"}>
          <TableLoader loading={list.loading} />
          <table className="record-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Product</th>
                <th>Location</th>
                <th>Status</th>
                <th>Change</th>
                <th>After</th>
                <th>Value</th>
                <th>Reason</th>
                <th>Document</th>
              </tr>
            </thead>
            <tbody>
              {list.result.data.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={9}>
                    {!list.ready ? "Loading stock history" : filtered ? "No stock changes match that search." : "No stock changes yet."}
                  </td>
                </tr>
              ) : (
                list.result.data.map((movement) => (
                  <tr key={movement.id}>
                    <td>
                      {new Date(movement.occurredAt).toLocaleString()}
                      {movement.createdByName ? <span className="cell-sub">{movement.createdByName}</span> : null}
                    </td>
                    <td>
                      <span className="cell-strong">{movement.sku}</span>
                      <span className="cell-sub">{movement.productName}</span>
                      {movement.lotCode ? <span className="cell-sub">Batch {movement.lotCode}</span> : null}
                    </td>
                    <td>
                      {movement.locationName}
                      {movement.areaName ? <span className="cell-sub">{movement.areaName}</span> : null}
                    </td>
                    <td>{STATUS_LABEL[movement.status]}</td>
                    <td className={movement.quantity < 0 ? "qty-out" : "qty-in"}>{signedText(movement.quantity)}</td>
                    <td>{quantityText(movement.quantityAfter)}</td>
                    <td>
                      {moneyText(movement.valueExTax)}
                      <span className="cell-sub">{moneyText(movement.unitCostExTax)} each</span>
                    </td>
                    <td>{movement.reasonLabel}</td>
                    <td>
                      {movement.documentType === "stock_adjustment" ? (
                        <Link to={`/inventory/adjustments/${movement.documentId}`}>{movement.documentNumber}</Link>
                      ) : movement.documentType === "recall" ? (
                        <Link to={`/inventory/recalls/${movement.documentId}`}>{movement.documentNumber}</Link>
                      ) : movement.documentType === "stocktake" ? (
                        <Link to={`/inventory/stocktakes/${movement.documentId}`}>{movement.documentNumber}</Link>
                      ) : movement.documentType === "stock_transfer" ? (
                        <Link to={`/inventory/transfers/${movement.documentId}`}>{movement.documentNumber}</Link>
                      ) : movement.documentType === "goods_receipt" ? (
                        <Link to={`/suppliers/receipts/${movement.documentId}`}>{movement.documentNumber}</Link>
                      ) : movement.documentType === "purchase_credit_note" ? (
                        <Link to={`/suppliers/credits/${movement.documentId}`}>{movement.documentNumber}</Link>
                      ) : (
                        movement.documentNumber
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination list={list} />
      </div>
    </>
  );
}
