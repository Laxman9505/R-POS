import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ListToolbar } from "../../components/catalogue/ListToolbar";
import { Pagination } from "../../components/catalogue/Pagination";
import { Button, SelectField } from "../../components/form-items";
import { MetricCard, TableLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { usePagedList } from "../../hooks/usePagedList";
import type { ListFilter } from "../../services/listApi";
import { getRecallSummary, listRecalls, type RecallSummary } from "../../services/recallApi";
import { moneyText, quantityText, RECALL_STATUS } from "./model";

const STATUS_FILTER = [
  { value: "", label: "All recalls" },
  { value: "active", label: "Active" },
  { value: "closed", label: "Closed" },
  { value: "draft", label: "Draft" },
];

const LEVEL_LABEL: Record<string, string> = {
  consumer: "Consumer recall",
  trade: "Trade recall",
  stock_withdrawal: "Stock withdrawal",
  internal_hold: "Internal quality hold",
};

export function RecallList() {
  const navigate = useNavigate();
  const toast = useToast();
  const [status, setStatus] = useState("");
  const [summary, setSummary] = useState<RecallSummary | null>(null);
  const load = useCallback((filter: ListFilter) => listRecalls({ ...filter, status }), [status]);
  const list = usePagedList(load);

  useEffect(() => {
    getRecallSummary()
      .then(setSummary)
      .catch((error) => toast.error(readApiError(error)));
  }, [toast]);

  return (
    <>
      <div className="recall-metrics">
        <section className="metric-grid">
          <MetricCard label="Active recalls" value={String(summary?.active ?? 0)} detail="Sales blocked" />
          <MetricCard label="Closed recalls" value={String(summary?.closed ?? 0)} detail="Audit record kept" />
          <MetricCard label="Total recalls" value={String(summary?.total ?? 0)} detail={summary?.draft ? `${summary.draft} draft` : "Including drafts"} />
          <MetricCard
            label="Current recall value"
            value={moneyText(summary?.activeValueExTax ?? 0)}
            detail={`${quantityText(summary?.activeUnits ?? 0)} units held, at average cost`}
          />
        </section>
      </div>
      <ListToolbar
        value={list.search}
        placeholder="Search by number, name, reference, SKU or batch"
        onChange={list.setSearch}
        action={
          <Button icon="add" variant="primary" onClick={() => navigate("/inventory/recalls/new")}>
            Start batch recall
          </Button>
        }
      />
      <div className="filter-row">
        <SelectField
          label="Show"
          value={status}
          options={STATUS_FILTER}
          onChange={(value) => {
            setStatus(value);
            list.setPage(1);
          }}
        />
      </div>
      <div className="list-sheet">
        <div className={list.loading ? "table-wrap is-loading" : "table-wrap"}>
          <TableLoader loading={list.loading} />
          <table className="record-table">
            <thead>
              <tr>
                <th>Recall</th>
                <th>Supplier</th>
                <th>Level</th>
                <th>Products</th>
                <th>Status</th>
                <th>Started</th>
              </tr>
            </thead>
            <tbody>
              {list.result.data.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={6}>
                    {!list.ready ? "Loading recalls" : list.search || status ? "No recalls match that search. Change the filter or start a new batch recall." : "No recalls yet."}
                  </td>
                </tr>
              ) : (
                list.result.data.map((recall) => (
                  <tr key={recall.id} className="row-link" onClick={() => navigate(`/inventory/recalls/${recall.id}`)}>
                    <td>
                      <span className="cell-strong">{recall.number}</span>
                      <span className="cell-sub">{recall.name}</span>
                    </td>
                    <td>
                      {recall.supplierName || "—"}
                      {recall.reference ? <span className="cell-sub">{recall.reference}</span> : null}
                    </td>
                    <td>{LEVEL_LABEL[recall.level] || recall.level}</td>
                    <td>{recall.lineCount}</td>
                    <td>
                      <span className={RECALL_STATUS[recall.status].className}>{RECALL_STATUS[recall.status].label}</span>
                      <span className="cell-sub">
                        {recall.status === "draft"
                          ? "Not yet active"
                          : recall.blocksSale
                            ? "Sales blocked"
                            : `Released ${recall.closedAt ? new Date(recall.closedAt).toLocaleDateString() : ""}`}
                      </span>
                    </td>
                    <td>{new Date(recall.activatedAt || recall.createdAt).toLocaleDateString()}</td>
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
