import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ListToolbar } from "../../components/catalogue/ListToolbar";
import { Pagination } from "../../components/catalogue/Pagination";
import { RowActions } from "../../components/catalogue/RowActions";
import { SortHeader } from "../../components/catalogue/SortHeader";
import { Button, SelectField } from "../../components/form-items";
import { ConfirmDialog, StatusBadge, TableLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { usePagedList } from "../../hooks/usePagedList";
import { deleteCustomerGroup, listCustomerGroups, type CustomerGroup } from "../../services/customerApi";
import { STATUS_FILTER } from "./model";

export function GroupList() {
  const navigate = useNavigate();
  const toast = useToast();
  const [active, setActive] = useState("");
  const load = useCallback((filter: Parameters<typeof listCustomerGroups>[0]) => listCustomerGroups({ ...filter, isActive: active }), [active]);
  const list = usePagedList(load);
  const [removing, setRemoving] = useState<CustomerGroup | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function remove() {
    if (!removing) {
      return;
    }
    setDeleting(true);
    try {
      await deleteCustomerGroup(removing.id);
      toast.success("Customer group deleted.");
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

  const filtered = Boolean(list.search || active);

  return (
    <>
      <ListToolbar
        value={list.search}
        placeholder="Search customer groups"
        onChange={list.setSearch}
        action={
          <Button icon="add" variant="primary" onClick={() => navigate("/customers/groups/new")}>
            Add group
          </Button>
        }
      />
      <div className="filter-row">
        <SelectField
          label="Status"
          value={active}
          options={STATUS_FILTER}
          onChange={(value) => {
            setActive(value);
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
                <SortHeader label="Name" asc="name" desc="name_desc" sort={list.sort} onSort={list.setSort} />
                <SortHeader label="Code" asc="code" desc="code_desc" sort={list.sort} onSort={list.setSort} />
                <th>Discount</th>
                <th>Customers</th>
                <th>Default</th>
                <th>Active</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.result.data.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={7}>
                    {!list.ready ? "Loading customer groups" : filtered ? "No customer groups match that search." : "No customer groups yet."}
                  </td>
                </tr>
              ) : (
                list.result.data.map((record) => (
                  <tr key={record.id}>
                    <td>{record.name}</td>
                    <td>{record.code || "—"}</td>
                    <td>{record.discountPercent == null ? "—" : `${record.discountPercent}%`}</td>
                    <td>{record.customerCount}</td>
                    <td>{record.isDefault ? "Yes" : "No"}</td>
                    <td>
                      <StatusBadge active={record.isActive} />
                    </td>
                    <td>
                      <RowActions onEdit={() => navigate(`/customers/groups/${record.id}`)} onDelete={() => setRemoving(record)} />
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
        title="Delete customer group"
        message={removing ? `Delete ${removing.name}? This stays blocked while customers or special prices still use it.` : ""}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={remove}
        onClose={() => setRemoving(null)}
      />
    </>
  );
}
