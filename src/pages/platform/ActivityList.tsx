import { useCallback, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ListToolbar } from "../../components/catalogue/ListToolbar";
import { Pagination } from "../../components/catalogue/Pagination";
import { SelectField, TextField } from "../../components/form-items";
import { TableLoader } from "../../components/ui";
import { usePagedList } from "../../hooks/usePagedList";
import type { ListFilter } from "../../services/listApi";
import { listPlatformActivity, type PlatformSummary } from "../../services/platformApi";
import { ActivitySheet } from "./ActivitySheet";
import { METHOD_FILTER, resultPill, whenText } from "./model";

export function ActivityList({ summary }: { summary: PlatformSummary | null }) {
  const [params, setParams] = useSearchParams();
  const businessId = params.get("businessId") ?? "";
  const businessName = params.get("business") ?? "";
  const [filters, setFilters] = useState({ result: "", method: "", dateFrom: "", dateTo: "" });
  const [open, setOpen] = useState<string | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const load = useCallback((filter: ListFilter) => listPlatformActivity({ ...filter, ...filters, businessId: businessId || undefined }), [filters, businessId]);
  const list = usePagedList(load, 25);
  const filtered = Boolean(list.search || businessId || filters.result || filters.method || filters.dateFrom || filters.dateTo);

  function setFilter(key: keyof typeof filters, value: string) {
    setFilters((current) => ({ ...current, [key]: value }));
    list.setPage(1);
  }

  return (
    <>
      <ListToolbar value={list.search} placeholder="Search by person, business, record, action or message" onChange={list.setSearch} />
      <div className="filter-row filter-row-wide">
        <SelectField label="What" value={filters.method} options={METHOD_FILTER} onChange={(value) => setFilter("method", value)} />
        <SelectField label="Result" value={filters.result} options={[{ value: "", label: "Any result" }, ...(summary?.activityResults ?? [])]} onChange={(value) => setFilter("result", value)} />
        <TextField label="From" type="date" value={filters.dateFrom} onChange={(value) => setFilter("dateFrom", value)} />
        <TextField label="To" type="date" value={filters.dateTo} onChange={(value) => setFilter("dateTo", value)} />
      </div>
      {businessId ? (
        <div className="list-summary">
          <div className="chip-row list-chips">
            <span className="chip">
              {businessName || "One business"}
              <button type="button" aria-label="Show every business" onClick={() => setParams({})}>
                ×
              </button>
            </span>
          </div>
        </div>
      ) : null}
      <div className="list-sheet">
        <div className={list.loading ? "table-wrap is-loading" : "table-wrap"}>
          <TableLoader loading={list.loading} />
          <table className="record-table activity-table">
            <thead>
              <tr>
                <th>When</th>
                <th>Who</th>
                <th>Business</th>
                <th>What</th>
                <th>Result</th>
                <th>Changes</th>
              </tr>
            </thead>
            <tbody>
              {list.result.data.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={6}>
                    {!list.ready ? "Loading activity" : filtered ? "No activity matches those filters." : "No activity yet."}
                  </td>
                </tr>
              ) : (
                list.result.data.map((row) => (
                  <tr key={row.id} className="is-clickable" onClick={() => setOpen(row.id)}>
                    <td>{whenText(row.createdAt)}</td>
                    <td>
                      {row.userName ?? row.userEmail ?? "Not signed in"}
                      {row.isSuperAdmin ? <span className="pill pill-zone">Superadmin</span> : null}
                      {row.userName && row.userEmail ? <span className="cell-sub">{row.userEmail}</span> : null}
                    </td>
                    <td>{row.businessName ?? "—"}</td>
                    <td>
                      <span className="cell-strong">{row.action}</span>
                      <span className="cell-sub">{`${row.method} ${row.path}`}</span>
                    </td>
                    <td>
                      <span className={resultPill(row.result)}>{row.resultLabel}</span>
                      {row.message ? <span className="cell-sub">{row.message}</span> : null}
                    </td>
                    <td>{row.changeCount || "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination list={list} label="entries" />
      </div>
      <ActivitySheet id={open} onClose={close} />
    </>
  );
}
