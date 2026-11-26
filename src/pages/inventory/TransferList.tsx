import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DocumentFilterRow, hasFilters, NO_FILTERS, readyFilters, startingFilters } from "../../components/catalogue/DocumentFilterRow";
import { ListToolbar } from "../../components/catalogue/ListToolbar";
import { Pagination } from "../../components/catalogue/Pagination";
import { Button } from "../../components/form-items";
import { MetricCard, TableLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { usePagedList } from "../../hooks/usePagedList";
import { getStockTransferFormData, type StockTransferFormData } from "../../services/formDataApi";
import type { DocumentFilters, ListFilter } from "../../services/listApi";
import { exportStockTransfers, getStockTransferSummary, listStockTransfers, type StockTransferListItem, type StockTransferSummary } from "../../services/stockTransferApi";
import { moneyText, quantityText, TRANSFER_FILTER, TRANSFER_STATUS, transferAction, TRANSFERS } from "./model";

function when(transfer: StockTransferListItem) {
  const value = transfer.sentAt || transfer.scheduledFor || transfer.createdAt;
  const label = transfer.sentAt ? "Sent" : transfer.scheduledFor ? "Dispatch" : "Created";
  return `${label} ${new Date(value).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}`;
}

export function TransferList() {
  const navigate = useNavigate();
  const toast = useToast();
  const [data, setData] = useState<StockTransferFormData | null>(null);
  const [summary, setSummary] = useState<StockTransferSummary | null>(null);
  const [filters, setFilters] = useState<DocumentFilters>(startingFilters);
  const [exporting, setExporting] = useState(false);
  const load = useCallback((filter: ListFilter) => listStockTransfers({ ...filter, ...readyFilters(filters) }), [filters]);
  const list = usePagedList(load);

  useEffect(() => {
    Promise.all([getStockTransferFormData(), getStockTransferSummary()])
      .then(([lookups, counts]) => {
        setData(lookups);
        setSummary(counts);
      })
      .catch((error) => toast.error(readApiError(error)));
  }, [toast]);

  async function runExport() {
    setExporting(true);
    try {
      await exportStockTransfers({ page: 1, pageSize: 10, searchKeywords: list.search.trim(), sort: "", ...readyFilters(filters) });
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setExporting(false);
    }
  }

  if (data && data.destinations.length < 2) {
    return (
      <div className="doc-case">
        <section className="notice-row is-plain">
          <p className="cell-strong">You only have one location</p>
          <p className="calc-line">
            With a single store there is nothing to transfer yet. When you open a second store or add a warehouse (Head office › Locations), transfers between them appear here,
            with sending, receiving and variance checks included.
          </p>
        </section>
      </div>
    );
  }

  return (
    <>
      <div className="list-metrics">
        <section className="metric-grid">
          <MetricCard label="In transit" value={String(summary?.inTransit ?? 0)} detail="Stock travelling" />
          <MetricCard label="Awaiting receipt" value={String((summary?.inTransit ?? 0) + (summary?.variance ?? 0))} detail="Destination action" />
          <MetricCard label="Variance" value={String(summary?.variance ?? 0)} detail="Needs reconciliation" />
          <MetricCard
            label="Scheduled"
            value={String(summary?.scheduled ?? 0)}
            detail={summary?.blocked ? `${summary.blocked} blocked at dispatch` : `${summary?.draft ?? 0} draft · ${summary?.receivedToday ?? 0} received today`}
          />
        </section>
      </div>
      <ListToolbar
        value={list.search}
        placeholder="Search by transfer, location, SKU or product"
        onChange={list.setSearch}
        action={
          <>
            <Button icon="export" variant="secondary" loading={exporting} onClick={runExport}>
              Export
            </Button>
            <Button icon="schedule" variant="secondary" onClick={() => navigate(`${TRANSFERS}/new?dispatch=schedule`)}>
              Schedule transfer
            </Button>
            <Button icon="send" variant="primary" onClick={() => navigate(`${TRANSFERS}/new`)}>
              Create & send
            </Button>
          </>
        }
      />
      <p className="calc-line list-note">Source stock moves to In transit when sent. Destination stock updates only after the receiving location confirms it.</p>
      <DocumentFilterRow
        value={filters}
        statuses={TRANSFER_FILTER}
        dateLabel="Date"
        locations={data?.locations || []}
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
                <th>Transfer</th>
                <th>Route</th>
                <th>Items</th>
                <th>Value</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {list.result.data.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={6}>
                    {list.search || hasFilters(filters) ? "No transfers match that search and filter." : "No transfers yet."}
                  </td>
                </tr>
              ) : (
                list.result.data.map((transfer) => (
                  <tr key={transfer.id} className="row-link" onClick={() => navigate(`${TRANSFERS}/${transfer.id}`)}>
                    <td>
                      <span className="cell-strong">{transfer.number}</span>
                      <span className="cell-sub">{when(transfer)}</span>
                    </td>
                    <td>
                      <span className="cell-strong">
                        {transfer.fromLocationName} → {transfer.toLocationName}
                      </span>
                      {transfer.expectedAt ? (
                        <span className="cell-sub">Expected {new Date(transfer.expectedAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</span>
                      ) : null}
                    </td>
                    <td>
                      {transfer.lineCount} products
                      <span className="cell-sub">{quantityText(transfer.units)} units</span>
                    </td>
                    <td>{moneyText(transfer.valueExTax)}</td>
                    <td>
                      <span className={TRANSFER_STATUS[transfer.status]}>{transfer.statusLabel}</span>
                    </td>
                    <td>
                      <button type="button" className="text-btn">
                        {transferAction(transfer.status)}
                      </button>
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
