import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ListToolbar } from "../../components/catalogue/ListToolbar";
import { Pagination } from "../../components/catalogue/Pagination";
import { Button, SelectField } from "../../components/form-items";
import { MetricCard, PageHeading, TableLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { usePagedList } from "../../hooks/usePagedList";
import { getPromotionFormData, type PromotionFormData } from "../../services/formDataApi";
import type { ListFilter } from "../../services/listApi";
import { changePromotionStatus, getPromotionSummary, listPromotions, type PromotionStatusAction, type PromotionSummary } from "../../services/promotionApi";
import { PROMOTIONS, STATUS_PILL } from "./model";

const BULK: { action: PromotionStatusAction; label: string; done: string }[] = [
  { action: "pause", label: "Pause", done: "paused" },
  { action: "resume", label: "Resume", done: "resumed" },
  { action: "archive", label: "Archive", done: "archived" },
];

export default function Promotions() {
  const navigate = useNavigate();
  const toast = useToast();
  const [data, setData] = useState<PromotionFormData | null>(null);
  const [summary, setSummary] = useState<PromotionSummary | null>(null);
  const [status, setStatus] = useState("");
  const [method, setMethod] = useState("");
  const [locationId, setLocationId] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const load = useCallback((filter: ListFilter) => listPromotions({ ...filter, status, method, type: "", locationId }), [status, method, locationId]);
  const list = usePagedList(load);

  useEffect(() => {
    Promise.all([getPromotionFormData(), getPromotionSummary()])
      .then(([lookups, counts]) => {
        setData(lookups);
        setSummary(counts);
      })
      .catch((error) => toast.error(readApiError(error)));
  }, [toast]);

  function filter(apply: () => void) {
    apply();
    setSelected([]);
    list.setPage(1);
  }

  async function bulk(action: PromotionStatusAction, done: string) {
    setBusy(true);
    try {
      const result = await changePromotionStatus(selected, action);
      toast.success(`${result.count} ${result.count === 1 ? "offer" : "offers"} ${done}.`);
      setSelected([]);
      list.reload();
      setSummary(await getPromotionSummary());
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setBusy(false);
    }
  }

  const rows = list.result.data;
  const allSelected = rows.length > 0 && rows.every((row) => selected.includes(row.id));
  const manage = data?.canManage ?? false;

  return (
    <>
      <PageHeading title="Promotions" description="Offers that apply at the till and online: product sales, multibuys, bundles and basket discounts." />
      <div className="recall-metrics">
        <section className="metric-grid">
          <MetricCard label="Active" value={String(summary?.active ?? 0)} detail="Applying now" />
          <MetricCard label="Scheduled" value={String(summary?.scheduled ?? 0)} detail="Start later" />
          <MetricCard label="Paused" value={String(summary?.paused ?? 0)} detail="Not applying" />
          <MetricCard label="Drafts" value={String(summary?.draft ?? 0)} detail="Not started" />
        </section>
      </div>
      <ListToolbar
        value={list.search}
        placeholder="Search name, number or code"
        onChange={(value) => {
          setSelected([]);
          list.setSearch(value);
        }}
        action={
          manage ? (
            <Button icon="add" variant="primary" onClick={() => navigate(`${PROMOTIONS}/new`)}>
              Create an offer
            </Button>
          ) : null
        }
      />
      <div className="filter-row">
        <SelectField label="Status" value={status} options={[{ value: "", label: "All but archived" }, ...(data?.statuses ?? [])]} onChange={(value) => filter(() => setStatus(value))} />
        <SelectField label="Method" value={method} options={[{ value: "", label: "All methods" }, ...(data?.methods ?? [])]} onChange={(value) => filter(() => setMethod(value))} />
        <SelectField
          label="Store"
          value={locationId}
          options={[{ value: "", label: "At any store" }, ...(data?.locations ?? []).map((location) => ({ value: location.id, label: location.name }))]}
          onChange={(value) => filter(() => setLocationId(value))}
        />
      </div>
      {manage && selected.length > 0 ? (
        <div className="list-tools">
          <p className="calc-line">{selected.length} selected</p>
          <div className="heading-actions">
            {BULK.map((item) => (
              <Button key={item.action} variant="secondary" loading={busy} onClick={() => bulk(item.action, item.done)}>
                {item.label}
              </Button>
            ))}
          </div>
        </div>
      ) : null}
      <div className="list-sheet">
        <div className={list.loading ? "table-wrap is-loading" : "table-wrap"}>
          <TableLoader loading={list.loading} />
          <table className="record-table">
            <thead>
              <tr>
                {manage ? (
                  <th>
                    <input
                      type="checkbox"
                      aria-label="Select all visible offers"
                      checked={allSelected}
                      onChange={(event) => setSelected(event.target.checked ? rows.map((row) => row.id) : [])}
                    />
                  </th>
                ) : null}
                <th>Name</th>
                <th>Type</th>
                <th>Method</th>
                <th>Status</th>
                <th>Starts</th>
                <th>Ends</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={manage ? 7 : 6}>
                    {!list.ready ? "Loading offers" : list.search || status || method || locationId ? "No offers match. Change the filters." : "No offers yet. Create one to start a sale."}
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id} className="row-link" onClick={() => navigate(`${PROMOTIONS}/${row.id}`)}>
                    {manage ? (
                      <td onClick={(event) => event.stopPropagation()}>
                        <input
                          type="checkbox"
                          aria-label={`Select ${row.name}`}
                          checked={selected.includes(row.id)}
                          onChange={(event) => setSelected(event.target.checked ? [...selected, row.id] : selected.filter((id) => id !== row.id))}
                        />
                      </td>
                    ) : null}
                    <td>
                      <span className="cell-strong">{row.name}</span>
                      <span className="cell-sub">{row.number}</span>
                    </td>
                    <td>{row.typeLabel}</td>
                    <td>
                      {row.method === "code" ? "Code" : "Automatic"}
                      {row.code ? <span className="cell-sub">{row.code}</span> : null}
                    </td>
                    <td>
                      <span className={STATUS_PILL[row.displayStatus]}>{row.statusLabel}</span>
                    </td>
                    <td>{new Date(row.startsAt).toLocaleDateString()}</td>
                    <td>{row.endsAt ? new Date(row.endsAt).toLocaleDateString() : "No end"}</td>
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
