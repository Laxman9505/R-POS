import { useCallback } from "react";
import { usePagedList } from "../../hooks/usePagedList";
import { useSwitchBusiness } from "../../hooks/useSwitchBusiness";
import { listMyBusinesses, type AccountBusiness } from "../../services/accountApi";
import type { ListFilter } from "../../services/listApi";
import { Pagination } from "../catalogue/Pagination";
import { Button, TextField } from "../form-items";
import { Sheet, TableLoader } from "../ui";

type BusinessSwitcherProps = {
  open: boolean;
  superAdmin: boolean;
  inBusiness: boolean;
  onClose: () => void;
};

export function BusinessSwitcher({ open, superAdmin, inBusiness, onClose }: BusinessSwitcherProps) {
  return open ? <BusinessSwitcherSheet superAdmin={superAdmin} inBusiness={inBusiness} onClose={onClose} /> : null;
}

function BusinessSwitcherSheet({ superAdmin, inBusiness, onClose }: Omit<BusinessSwitcherProps, "open">) {
  const load = useCallback((filter: ListFilter) => listMyBusinesses(filter), []);
  const list = usePagedList(load);
  const { switchTo, switching } = useSwitchBusiness();

  async function choose(business: AccountBusiness | null) {
    if (business?.isCurrent) {
      onClose();
      return;
    }
    if (await switchTo(business?.id ?? null)) {
      onClose();
    }
  }

  return (
    <Sheet
      open
      title="Switch business"
      onClose={onClose}
      footer={
        <>
          {superAdmin && inBusiness ? (
            <Button variant="secondary" loading={switching === "platform"} onClick={() => choose(null)}>
              Enter Platform
            </Button>
          ) : null}
          <Button variant="primary" onClick={onClose}>
            Close
          </Button>
        </>
      }
    >
      <div className="form">
        <TextField label="Search businesses" value={list.search} placeholder="Business name" onChange={list.setSearch} />
      </div>
      <div className={list.loading ? "table-wrap is-loading" : "table-wrap"}>
        <TableLoader loading={list.loading} />
        <ul className="business-list">
          {list.ready && list.result.data.length === 0 ? <li className="calc-line">{list.search ? "No businesses match that search." : "No businesses yet."}</li> : null}
          {list.result.data.map((business) => (
            <li key={business.id}>
              <button type="button" className={business.isCurrent ? "business-pick is-current" : "business-pick"} disabled={Boolean(switching)} onClick={() => choose(business)}>
                <span>
                  <strong>{business.name}</strong>
                  <span className="cell-sub">{[business.industryName, business.isOwner ? "Owner" : business.roleName].filter(Boolean).join(" · ")}</span>
                </span>
                {business.isCurrent ? <span className="pill">Current</span> : null}
                {business.status !== "active" ? <span className="pill pill-bad">{business.statusLabel}</span> : null}
                {switching === business.id ? <span className="cell-sub">Opening…</span> : null}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <Pagination list={list} label="businesses" />
    </Sheet>
  );
}
