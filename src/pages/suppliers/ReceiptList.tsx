import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ListToolbar } from "../../components/catalogue/ListToolbar";
import { Pagination } from "../../components/catalogue/Pagination";
import { Button } from "../../components/form-items";
import { TableLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { usePagedList } from "../../hooks/usePagedList";
import { getPurchasingFormData, type PurchasingFormData } from "../../services/formDataApi";
import type { ListFilter } from "../../services/listApi";
import type { DocumentFilters } from "../../services/listApi";
import { exportGoodsReceipts, listGoodsReceipts } from "../../services/purchasingApi";
import { DocumentFilterRow, hasFilters, NO_FILTERS, readyFilters, startingFilters } from "../../components/catalogue/DocumentFilterRow";
import { dateText, moneyText, ORDERS, RECEIPT_STATUS, RECEIPTS } from "./model";

const STATUS_FILTER = [
  { value: "", label: "All deliveries" },
  { value: "draft", label: "Needs review" },
  { value: "posted", label: "Posted" },
];

export function ReceiptList() {
  const navigate = useNavigate();
  const toast = useToast();
  const [filters, setFilters] = useState<DocumentFilters>(startingFilters);
  const [exporting, setExporting] = useState(false);
  const [data, setData] = useState<PurchasingFormData | null>(null);
  const load = useCallback((filter: ListFilter) => listGoodsReceipts({ ...filter, ...readyFilters(filters) }), [filters]);
  const list = usePagedList(load);

  useEffect(() => {
    getPurchasingFormData()
      .then(setData)
      .catch((error) => toast.error(readApiError(error)));
  }, [toast]);

  async function runExport() {
    setExporting(true);
    try {
      await exportGoodsReceipts({ page: 1, pageSize: 10, searchKeywords: list.search.trim(), sort: "", ...readyFilters(filters) });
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
        placeholder="Search by delivery, order, supplier or docket number"
        onChange={list.setSearch}
        action={
          <>
            <Button icon="export" variant="secondary" loading={exporting} onClick={runExport}>
              Export
            </Button>
            <Button icon="list" variant="secondary" onClick={() => navigate(`${ORDERS}?status=open`)}>
              Open orders
            </Button>
            {data?.settings.allowReceiveWithoutOrder ? (
              <Button icon="receive" variant="primary" onClick={() => navigate(`${RECEIPTS}/new`)}>
                Receive without an order
              </Button>
            ) : null}
          </>
        }
      />
      <p className="calc-line list-note">To receive against an order, open the order and choose Receive delivery.</p>
      <DocumentFilterRow
        value={filters}
        statuses={STATUS_FILTER}
        dateLabel="Received"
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
                <th>Delivery</th>
                <th>Order</th>
                <th>Location</th>
                <th>Status</th>
                <th>Received</th>
                <th>Lines</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {list.result.data.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={7}>
                    {!list.ready ? "Loading deliveries" : list.search || hasFilters(filters) ? "No deliveries match that search." : "No deliveries yet."}
                  </td>
                </tr>
              ) : (
                list.result.data.map((receipt) => (
                  <tr key={receipt.id} className="row-link" onClick={() => navigate(`${RECEIPTS}/${receipt.id}`)}>
                    <td>
                      <span className="cell-strong">{receipt.number}</span>
                      <span className="cell-sub">
                        {receipt.supplierName}
                        {receipt.supplierReference ? ` · ${receipt.supplierReference}` : ""}
                      </span>
                    </td>
                    <td>{receipt.purchaseOrderNumber || "No order"}</td>
                    <td>{receipt.locationName}</td>
                    <td>
                      <span className={RECEIPT_STATUS[receipt.status]}>{receipt.statusLabel}</span>
                    </td>
                    <td>
                      {dateText(receipt.receivedAt)}
                      {receipt.receivedByName ? <span className="cell-sub">{receipt.receivedByName}</span> : null}
                    </td>
                    <td>{receipt.lineCount}</td>
                    <td>{moneyText(receipt.total)}</td>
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
