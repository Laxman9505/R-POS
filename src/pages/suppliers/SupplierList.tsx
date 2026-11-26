import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ListToolbar } from "../../components/catalogue/ListToolbar";
import { Pagination } from "../../components/catalogue/Pagination";
import { RowActions } from "../../components/catalogue/RowActions";
import { SortHeader } from "../../components/catalogue/SortHeader";
import { Button } from "../../components/form-items";
import { ConfirmDialog, StatusBadge, TableLoader, useToast } from "../../components/ui";
import { usePagedList } from "../../hooks/usePagedList";
import { readApiError } from "../../helpers/apiError";
import { deleteSupplier, listSuppliers, type Supplier } from "../../services/supplierApi";

export function SupplierList() {
  const navigate = useNavigate();
  const toast = useToast();
  const load = useCallback((filter: Parameters<typeof listSuppliers>[0]) => listSuppliers(filter), []);
  const list = usePagedList(load);
  const [removing, setRemoving] = useState<Supplier | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function remove() {
    if (!removing) {
      return;
    }
    setDeleting(true);
    try {
      await deleteSupplier(removing.id);
      toast.success("Supplier deleted.");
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

  return (
    <>
      <ListToolbar
        value={list.search}
        placeholder="Search suppliers"
        onChange={list.setSearch}
        action={
          <Button icon="add" variant="primary" onClick={() => navigate("/suppliers/new")}>
            Add supplier
          </Button>
        }
      />
      <div className="list-sheet">
        <div className={list.loading ? "table-wrap is-loading" : "table-wrap"}>
          <TableLoader loading={list.loading} />
          <table className="record-table">
            <thead>
              <tr>
                <SortHeader label="Name" asc="name" desc="name_desc" sort={list.sort} isDefault onSort={list.setSort} />
                <SortHeader label="Code" asc="code" desc="code_desc" sort={list.sort} onSort={list.setSort} />
                <th>Contact</th>
                <th>Email</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.result.data.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={6}>
                    {list.search ? "No suppliers match that search." : "No suppliers yet."}
                  </td>
                </tr>
              ) : (
                list.result.data.map((record) => (
                  <tr key={record.id}>
                    <td>{record.name}</td>
                    <td>{record.code}</td>
                    <td>{record.contactName || "—"}</td>
                    <td>{record.email || "—"}</td>
                    <td>
                      <StatusBadge active={record.isActive} />
                    </td>
                    <td>
                      <RowActions onEdit={() => navigate(`/suppliers/${record.id}`)} onDelete={() => setRemoving(record)} />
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
        title="Delete supplier"
        message={removing ? `Delete ${removing.name}? This stays blocked while products or purchasing documents still use them.` : ""}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={remove}
        onClose={() => setRemoving(null)}
      />
    </>
  );
}
