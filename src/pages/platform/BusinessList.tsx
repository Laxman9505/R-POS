import { useCallback, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ListToolbar } from "../../components/catalogue/ListToolbar";
import { Pagination } from "../../components/catalogue/Pagination";
import { RowMenu } from "../../components/catalogue/RowMenu";
import { SortHeader } from "../../components/catalogue/SortHeader";
import { Button, SelectField } from "../../components/form-items";
import { TableLoader } from "../../components/ui";
import { usePagedList } from "../../hooks/usePagedList";
import { useSwitchBusiness } from "../../hooks/useSwitchBusiness";
import type { ListFilter } from "../../services/listApi";
import { listPlatformBusinesses, type PlatformBusinessListItem, type PlatformSummary } from "../../services/platformApi";
import { ReactivateDialog, SuspendSheet } from "./bits";
import { dateText, statusPill } from "./model";

const ALL = { value: "", label: "All" };

export function BusinessList({ summary, onChanged }: { summary: PlatformSummary | null; onChanged: () => void }) {
  const [filters, setFilters] = useState({ status: "", industryId: "", countryId: "" });
  const load = useCallback((filter: ListFilter) => listPlatformBusinesses({ ...filter, ...filters }), [filters]);
  const list = usePagedList(load, 25);
  const { switchTo, switching } = useSwitchBusiness();
  const navigate = useNavigate();
  const [suspending, setSuspending] = useState<PlatformBusinessListItem | null>(null);
  const [reactivating, setReactivating] = useState<PlatformBusinessListItem | null>(null);
  const filtered = Boolean(list.search || filters.status || filters.industryId || filters.countryId);

  function setFilter(key: keyof typeof filters, value: string) {
    setFilters((current) => ({ ...current, [key]: value }));
    list.setPage(1);
  }

  return (
    <>
      <ListToolbar value={list.search} placeholder="Search by business, owner, email or business number" onChange={list.setSearch} />
      <div className="filter-row">
        <SelectField label="Status" value={filters.status} options={[ALL, ...(summary?.statuses ?? [])]} onChange={(value) => setFilter("status", value)} />
        <SelectField label="Industry" value={filters.industryId} options={[ALL, ...(summary?.industries ?? [])]} onChange={(value) => setFilter("industryId", value)} />
        <SelectField label="Country" value={filters.countryId} options={[ALL, ...(summary?.countries ?? [])]} onChange={(value) => setFilter("countryId", value)} />
      </div>
      <div className="list-sheet">
        <div className={list.loading ? "table-wrap is-loading" : "table-wrap"}>
          <TableLoader loading={list.loading} />
          <table className="record-table">
            <thead>
              <tr>
                <SortHeader label="Business" asc="name" desc="name_desc" sort={list.sort} onSort={list.setSort} />
                <th>Owner</th>
                <th>Industry</th>
                <th>Stores</th>
                <th>Status</th>
                <SortHeader label="Joined" asc="created" desc="created_desc" sort={list.sort} onSort={list.setSort} />
                <th />
              </tr>
            </thead>
            <tbody>
              {list.result.data.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={7}>
                    {!list.ready ? "Loading businesses" : filtered ? "No businesses match that search." : "No businesses yet."}
                  </td>
                </tr>
              ) : (
                list.result.data.map((business) => (
                  <tr key={business.id}>
                    <td>
                      <Link className="cell-strong" to={`/platform/businesses/${business.id}`}>
                        {business.name}
                      </Link>
                      <span className="cell-sub">{[business.tradingName, business.countryName].filter(Boolean).join(" · ")}</span>
                    </td>
                    <td>
                      {business.ownerName}
                      <span className="cell-sub">{business.ownerEmail}</span>
                    </td>
                    <td>{business.industryName}</td>
                    <td>{business.locationCount}</td>
                    <td>
                      <span className={statusPill(business.status)}>{business.statusLabel}</span>
                    </td>
                    <td>{dateText(business.createdAt)}</td>
                    <td className="align-end">
                      <div className="platform-actions row-actions-inline">
                        <Button variant="secondary" loading={switching === business.id} disabled={Boolean(switching)} onClick={() => switchTo(business.id)}>
                          Open
                        </Button>
                        <RowMenu
                          label={`More actions for ${business.name}`}
                          items={[
                            { id: "activity", label: "View activity" },
                            business.status === "active" ? { id: "suspend", label: "Suspend business", danger: true, divided: true } : { id: "reactivate", label: "Reactivate business", divided: true },
                          ]}
                          onPick={(action) =>
                            action === "activity"
                              ? navigate(`/platform/activity?businessId=${business.id}&business=${encodeURIComponent(business.name)}`)
                              : action === "suspend"
                                ? setSuspending(business)
                                : setReactivating(business)
                          }
                        />
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination list={list} label="businesses" />
      </div>
      <SuspendSheet
        business={suspending}
        onClose={() => setSuspending(null)}
        onDone={() => {
          setSuspending(null);
          list.reload();
          onChanged();
        }}
      />
      <ReactivateDialog
        business={reactivating}
        onClose={() => setReactivating(null)}
        onDone={() => {
          setReactivating(null);
          list.reload();
          onChanged();
        }}
      />
    </>
  );
}
