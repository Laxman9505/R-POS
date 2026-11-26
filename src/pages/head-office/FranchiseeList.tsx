import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ListToolbar } from "../../components/catalogue/ListToolbar";
import { Pagination } from "../../components/catalogue/Pagination";
import { RowActions } from "../../components/catalogue/RowActions";
import { SortHeader } from "../../components/catalogue/SortHeader";
import { Button, SelectField } from "../../components/form-items";
import { ConfirmDialog, TableLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { usePagedList } from "../../hooks/usePagedList";
import { getHeadOfficeFormData, type ValueOption } from "../../services/formDataApi";
import { deleteFranchisee, listFranchisees, type FranchiseeListItem } from "../../services/franchiseeApi";
import { franchiseeStatusClass } from "./model";

export function FranchiseeList() {
  const navigate = useNavigate();
  const toast = useToast();
  const [status, setStatus] = useState("");
  const [statuses, setStatuses] = useState<ValueOption[]>([]);
  const load = useCallback((filter: Parameters<typeof listFranchisees>[0]) => listFranchisees({ ...filter, status }), [status]);
  const list = usePagedList(load);
  const [removing, setRemoving] = useState<FranchiseeListItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let live = true;
    getHeadOfficeFormData()
      .then((data) => {
        if (live) {
          setStatuses(data.franchiseeStatuses);
        }
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);

  async function remove() {
    if (!removing) {
      return;
    }
    setDeleting(true);
    try {
      await deleteFranchisee(removing.id);
      toast.success("Franchisee deleted.");
      setRemoving(null);
      if (list.result.data.length === 1 && list.page > 1) {
        list.setPage(list.page - 1);
      } else {
        list.reload();
      }
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setDeleting(false);
    }
  }

  const filtered = Boolean(list.search || status);

  return (
    <>
      <ListToolbar
        value={list.search}
        placeholder="Search franchisees or territories"
        onChange={list.setSearch}
        action={
          <Button icon="add" variant="primary" onClick={() => navigate("/head-office/franchisees/new")}>
            Add franchisee
          </Button>
        }
      />
      <div className="filter-row">
        <SelectField
          label="Status"
          value={status}
          options={[{ value: "", label: "All statuses" }, ...statuses]}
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
                <SortHeader label="Franchisee" asc="name" desc="name_desc" sort={list.sort} onSort={list.setSort} />
                <th>Business number</th>
                <th>Territory</th>
                <th>Locations</th>
                <SortHeader label="Agreement ends" asc="agreement_end" desc="agreement_end_desc" sort={list.sort} onSort={list.setSort} />
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.result.data.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={7}>
                    {!list.ready ? "Loading franchisees" : filtered ? "No franchisees match that search." : "No franchisees yet."}
                  </td>
                </tr>
              ) : (
                list.result.data.map((record) => (
                  <tr key={record.id}>
                    <td>
                      <span className="cell-strong">{record.tradingName || record.legalName}</span>
                      {record.tradingName ? <span className="cell-sub">{record.legalName}</span> : null}
                    </td>
                    <td>{record.businessNumber || <span className="pill pill-bad">Missing</span>}</td>
                    <td>{record.territory || "—"}</td>
                    <td>{record.locationCount}</td>
                    <td>{record.agreementEnd ? record.agreementEnd.slice(0, 10) : "—"}</td>
                    <td>
                      <span className={franchiseeStatusClass(record.status)}>{record.statusLabel}</span>
                    </td>
                    <td>
                      <RowActions onEdit={() => navigate(`/head-office/franchisees/${record.id}`)} onDelete={() => setRemoving(record)} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination list={list} />
      </div>
      <ConfirmDialog
        open={Boolean(removing)}
        title="Delete franchisee"
        message={removing ? `Delete ${removing.tradingName || removing.legalName} and its company? This stays blocked while locations belong to it.` : ""}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={remove}
        onClose={() => setRemoving(null)}
      />
    </>
  );
}
