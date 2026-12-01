import { useCallback, useState } from "react";
import { ListToolbar } from "../../components/catalogue/ListToolbar";
import { Pagination } from "../../components/catalogue/Pagination";
import { SelectField, TextField } from "../../components/form-items";
import { usePagedList } from "../../hooks/usePagedList";
import type { ListFilter } from "../../services/listApi";
import { listPlatformAudit, type PlatformSummary } from "../../services/platformApi";
import { AuditTable } from "./AuditTable";

export function AuditList({ summary }: { summary: PlatformSummary | null }) {
  const [filters, setFilters] = useState({ action: "", dateFrom: "", dateTo: "" });
  const load = useCallback((filter: ListFilter) => listPlatformAudit({ ...filter, ...filters }), [filters]);
  const list = usePagedList(load, 25);
  const filtered = Boolean(list.search || filters.action || filters.dateFrom || filters.dateTo);

  function setFilter(key: keyof typeof filters, value: string) {
    setFilters((current) => ({ ...current, [key]: value }));
    list.setPage(1);
  }

  return (
    <>
      <ListToolbar value={list.search} placeholder="Search by business, person, superadmin or detail" onChange={list.setSearch} />
      <div className="filter-row">
        <SelectField label="What" value={filters.action} options={[{ value: "", label: "Everything" }, ...(summary?.actions ?? [])]} onChange={(value) => setFilter("action", value)} />
        <TextField label="From" type="date" value={filters.dateFrom} onChange={(value) => setFilter("dateFrom", value)} />
        <TextField label="To" type="date" value={filters.dateTo} onChange={(value) => setFilter("dateTo", value)} />
      </div>
      <div className="list-sheet">
        <AuditTable loading={list.loading} rows={list.result.data} empty={!list.ready ? "Loading the audit" : filtered ? "Nothing matches those filters." : "Nothing recorded yet."} />
        <Pagination list={list} label="entries" />
      </div>
    </>
  );
}
