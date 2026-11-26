import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ListToolbar } from "../../components/catalogue/ListToolbar";
import { Pagination } from "../../components/catalogue/Pagination";
import { RowActions } from "../../components/catalogue/RowActions";
import { SortHeader } from "../../components/catalogue/SortHeader";
import { Button, SelectField } from "../../components/form-items";
import { ConfirmDialog, StatusBadge, TableLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { usePagedList } from "../../hooks/usePagedList";
import { deleteCustomer, listCustomers, type CustomerListItem } from "../../services/customerApi";
import { getCustomerFormData, type CustomerFormData } from "../../services/formDataApi";
import { STATUS_FILTER } from "./model";

const emptyData: CustomerFormData = { groups: [], locations: [], countries: [] };

export function CustomerList() {
  const navigate = useNavigate();
  const toast = useToast();
  const [data, setData] = useState<CustomerFormData>(emptyData);
  const [groupId, setGroupId] = useState("");
  const [active, setActive] = useState("");
  const load = useCallback((filter: Parameters<typeof listCustomers>[0]) => listCustomers({ ...filter, customerGroupId: groupId, isActive: active }), [active, groupId]);
  const list = usePagedList(load);
  const [removing, setRemoving] = useState<CustomerListItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let live = true;
    getCustomerFormData()
      .then((result) => {
        if (live) {
          setData(result);
        }
      })
      .catch((error) => {
        if (live) {
          toast.error(readApiError(error));
        }
      });
    return () => {
      live = false;
    };
  }, [toast]);

  function apply(setter: (value: string) => void) {
    return (value: string) => {
      setter(value);
      list.setPage(1);
    };
  }

  async function remove() {
    if (!removing) {
      return;
    }
    setDeleting(true);
    try {
      await deleteCustomer(removing.id);
      toast.success("Customer deleted.");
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

  const filtered = Boolean(list.search || groupId || active);

  return (
    <>
      <ListToolbar
        value={list.search}
        placeholder="Search customers"
        onChange={list.setSearch}
        action={
          <Button icon="add" variant="primary" onClick={() => navigate("/customers/new")}>
            Add customer
          </Button>
        }
      />
      <div className="filter-row">
        <SelectField
          label="Group"
          value={groupId}
          options={[{ value: "", label: "All groups" }, ...data.groups.map((item) => ({ value: item.id, label: item.name }))]}
          onChange={apply(setGroupId)}
        />
        <SelectField label="Status" value={active} options={STATUS_FILTER} onChange={apply(setActive)} />
      </div>
      <div className="list-sheet">
        <div className={list.loading ? "table-wrap is-loading" : "table-wrap"}>
          <TableLoader loading={list.loading} />
          <table className="record-table">
            <thead>
              <tr>
                <SortHeader label="Name" asc="name" desc="name_desc" sort={list.sort} isDefault onSort={list.setSort} />
                <SortHeader label="Number" asc="number" desc="number_desc" sort={list.sort} onSort={list.setSort} />
                <th>Phone</th>
                <th>Email</th>
                <th>Group</th>
                <th>On account</th>
                <th>Active</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.result.data.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={8}>
                    {!list.ready ? "Loading customers" : filtered ? "No customers match that search." : "No customers yet."}
                  </td>
                </tr>
              ) : (
                list.result.data.map((record) => (
                  <tr key={record.id}>
                    <td>{record.displayName}</td>
                    <td>{record.customerNumber}</td>
                    <td>{record.phone}</td>
                    <td>{record.email || "—"}</td>
                    <td>{record.customerGroupName || "—"}</td>
                    <td>{record.hasAccount ? "Yes" : "No"}</td>
                    <td>
                      <StatusBadge active={record.isActive} />
                    </td>
                    <td>
                      <RowActions onEdit={() => navigate(`/customers/${record.id}`)} onDelete={() => setRemoving(record)} />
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
        title="Delete customer"
        message={removing ? `Delete ${removing.displayName}? Delete the on-account profile first if this customer has one.` : ""}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={remove}
        onClose={() => setRemoving(null)}
      />
    </>
  );
}
