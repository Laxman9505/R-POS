import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ListToolbar } from "../../components/catalogue/ListToolbar";
import { Pagination } from "../../components/catalogue/Pagination";
import { Button, SelectField } from "../../components/form-items";
import { PageHeading, TableLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { usePagedList } from "../../hooks/usePagedList";
import { getPriceChangeFormData, type PriceChangeFormData } from "../../services/formDataApi";
import type { ListFilter } from "../../services/listApi";
import { listPriceChanges } from "../../services/priceChangeApi";
import { PRICE_CHANGES, STATUS_PILL } from "./model";

export default function PriceChanges() {
  const navigate = useNavigate();
  const toast = useToast();
  const [data, setData] = useState<PriceChangeFormData | null>(null);
  const [status, setStatus] = useState("");
  const load = useCallback((filter: ListFilter) => listPriceChanges({ ...filter, status }), [status]);
  const list = usePagedList(load);

  useEffect(() => {
    getPriceChangeFormData()
      .then(setData)
      .catch((error) => toast.error(readApiError(error)));
  }, [toast]);

  return (
    <>
      <PageHeading title="Bulk sales price change" description="Raise, lower or set selling prices for many SKUs at once, now or at a set time. Every change can be reversed." />
      <ListToolbar
        value={list.search}
        placeholder="Search number, note or SKU"
        onChange={list.setSearch}
        action={
          data?.canManage ? (
            <Button icon="add" variant="primary" onClick={() => navigate(`${PRICE_CHANGES}/new`)}>
              New price change
            </Button>
          ) : null
        }
      />
      <div className="filter-row">
        <SelectField
          label="Status"
          value={status}
          options={[{ value: "", label: "All statuses" }, ...(data?.statuses ?? [])]}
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
                <th>Change</th>
                <th>Rule</th>
                <th>Products</th>
                <th>Status</th>
                <th>When</th>
              </tr>
            </thead>
            <tbody>
              {list.result.data.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={5}>
                    {!list.ready ? "Loading price changes" : list.search || status ? "No price changes match." : "No price changes yet."}
                  </td>
                </tr>
              ) : (
                list.result.data.map((row) => (
                  <tr key={row.id} className="row-link" onClick={() => navigate(`${PRICE_CHANGES}/${row.id}`)}>
                    <td>
                      <span className="cell-strong">{row.number}</span>
                      <span className="cell-sub">{`${row.reasonLabel}${row.createdByName ? ` · ${row.createdByName}` : ""}`}</span>
                    </td>
                    <td>{row.rule}</td>
                    <td>{row.lineCount}</td>
                    <td>
                      <span className={STATUS_PILL[row.status]}>{row.statusLabel}</span>
                    </td>
                    <td>{new Date(row.appliedAt || row.effectiveAt || row.createdAt).toLocaleString()}</td>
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
