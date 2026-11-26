import { useCallback, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ListToolbar } from "../../components/catalogue/ListToolbar";
import { Pagination } from "../../components/catalogue/Pagination";
import { RowActions } from "../../components/catalogue/RowActions";
import { SortHeader } from "../../components/catalogue/SortHeader";
import { Button, SelectField } from "../../components/form-items";
import { ConfirmDialog, StatusBadge, TableLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { usePagedList } from "../../hooks/usePagedList";
import { deleteCompany, listCompanies, type Company } from "../../services/companyApi";
import { COMPANY_KIND_FILTER } from "./model";

export function CompanyList() {
  const navigate = useNavigate();
  const toast = useToast();
  const [kind, setKind] = useState("");
  const load = useCallback((filter: Parameters<typeof listCompanies>[0]) => listCompanies({ ...filter, kind }), [kind]);
  const list = usePagedList(load);
  const [removing, setRemoving] = useState<Company | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function remove() {
    if (!removing) {
      return;
    }
    setDeleting(true);
    try {
      await deleteCompany(removing.id);
      toast.success("Company deleted.");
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

  const filtered = Boolean(list.search || kind);

  return (
    <>
      <ListToolbar
        value={list.search}
        placeholder="Search companies"
        onChange={list.setSearch}
        action={
          <Button icon="add" variant="primary" onClick={() => navigate("/head-office/companies/new")}>
            Add company
          </Button>
        }
      />
      <div className="filter-row">
        <SelectField
          label="Type"
          value={kind}
          options={COMPANY_KIND_FILTER}
          onChange={(value) => {
            setKind(value);
            list.setPage(1);
          }}
        />
      </div>
      <p className="calc-line list-note">
        Your business is the head office company; its legal name and business number are on the Business tab. Add a company here when another legal entity owns some locations.
        Franchisees are kept on the <Link to="/head-office/franchisees">Franchisees</Link> tab.
      </p>
      <div className="list-sheet">
        <div className={list.loading ? "table-wrap is-loading" : "table-wrap"}>
          <TableLoader loading={list.loading} />
          <table className="record-table">
            <thead>
              <tr>
                <SortHeader label="Legal name" asc="name" desc="name_desc" sort={list.sort} onSort={list.setSort} />
                <th>Type</th>
                <th>Business number</th>
                <th>Locations</th>
                <th>Invoice numbers</th>
                <th>Active</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.result.data.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={7}>
                    {!list.ready ? "Loading companies" : filtered ? "No companies match that search." : "No companies yet."}
                  </td>
                </tr>
              ) : (
                list.result.data.map((record) => (
                  <tr key={record.id}>
                    <td>
                      <span className="cell-strong">{record.legalName}</span>
                      {record.tradingName ? <span className="cell-sub">{record.tradingName}</span> : null}
                    </td>
                    <td>
                      <span className={record.kind === "franchisee" ? "pill pill-zone" : "pill pill-warn"}>{record.kindLabel}</span>
                    </td>
                    <td>{record.businessNumber || <span className="pill pill-bad">Missing</span>}</td>
                    <td>{record.locationCount}</td>
                    <td>INV-{record.invoiceCode}-1001…</td>
                    <td>
                      <StatusBadge active={record.isActive} />
                    </td>
                    <td>
                      {record.franchiseeId ? (
                        <Link className="text-btn" to={`/head-office/franchisees/${record.franchiseeId}`}>
                          Edit franchisee
                        </Link>
                      ) : (
                        <RowActions onEdit={() => navigate(`/head-office/companies/${record.id}`)} onDelete={() => setRemoving(record)} />
                      )}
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
        title="Delete company"
        message={removing ? `Delete ${removing.legalName}? This stays blocked while locations belong to it.` : ""}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={remove}
        onClose={() => setRemoving(null)}
      />
    </>
  );
}
