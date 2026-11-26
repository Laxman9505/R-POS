import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ListToolbar } from "../../components/catalogue/ListToolbar";
import { Pagination } from "../../components/catalogue/Pagination";
import { RowActions } from "../../components/catalogue/RowActions";
import { SortHeader } from "../../components/catalogue/SortHeader";
import { Button, SelectField } from "../../components/form-items";
import { ConfirmDialog, TableLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { usePagedList } from "../../hooks/usePagedList";
import { deleteCustomerAccount, listCustomerAccounts, type CustomerAccount } from "../../services/customerApi";
import { ACCOUNT_STATUSES, moneyText, optionLabel } from "./model";

export function AccountList() {
  const navigate = useNavigate();
  const toast = useToast();
  const [status, setStatus] = useState("");
  const load = useCallback((filter: Parameters<typeof listCustomerAccounts>[0]) => listCustomerAccounts({ ...filter, status }), [status]);
  const list = usePagedList(load);
  const [removing, setRemoving] = useState<CustomerAccount | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function remove() {
    if (!removing) {
      return;
    }
    setDeleting(true);
    try {
      await deleteCustomerAccount(removing.id);
      toast.success("On-account profile deleted.");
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
        placeholder="Search on-account customers"
        onChange={list.setSearch}
        action={
          <Button icon="add" variant="primary" onClick={() => navigate("/customers/accounts/new")}>
            Add account
          </Button>
        }
      />
      <div className="filter-row">
        <SelectField
          label="Status"
          value={status}
          options={[{ value: "", label: "All statuses" }, ...ACCOUNT_STATUSES]}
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
                <SortHeader label="Legal name" asc="name" desc="name_desc" sort={list.sort} isDefault onSort={list.setSort} />
                <th>Customer</th>
                <th>Code</th>
                <th>Terms</th>
                <th>Credit limit</th>
                <th>Outstanding</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.result.data.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={8}>
                    {!list.ready ? "Loading on-account customers" : filtered ? "No on-account customers match that search." : "No on-account customers yet."}
                  </td>
                </tr>
              ) : (
                list.result.data.map((record) => (
                  <tr key={record.id}>
                    <td>{record.legalName}</td>
                    <td>{record.customerName}</td>
                    <td>{record.accountCode || "—"}</td>
                    <td>{record.termsDays} days</td>
                    <td>{moneyText(record.creditLimit)}</td>
                    <td>{moneyText(record.outstanding)}</td>
                    <td>{optionLabel(ACCOUNT_STATUSES, record.status)}</td>
                    <td>
                      <RowActions onEdit={() => navigate(`/customers/accounts/${record.id}`)} onDelete={() => setRemoving(record)} />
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
        title="Delete on-account profile"
        message={removing ? `Delete ${recordName(removing)}? Delete the invoices and payments on this account first.` : ""}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={remove}
        onClose={() => setRemoving(null)}
      />
    </>
  );
}

function recordName(record: CustomerAccount) {
  return record.legalName || record.customerName;
}
