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
import { deleteRole, listRoles, type RoleListItem } from "../../services/roleApi";
import { STATUS_FILTER } from "./model";
import { useLocationAccess } from "../../hooks/useLocationAccess";

export function RoleList() {
  const locationAccess = useLocationAccess();
  const navigate = useNavigate();
  const toast = useToast();
  const [active, setActive] = useState("");
  const load = useCallback((filter: Parameters<typeof listRoles>[0]) => listRoles({ ...filter, isActive: active }), [active]);
  const list = usePagedList(load);
  const [removing, setRemoving] = useState<RoleListItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function remove() {
    if (!removing) {
      return;
    }
    setDeleting(true);
    try {
      await deleteRole(removing.id);
      toast.success("Role deleted.");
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
        placeholder="Search roles"
        onChange={list.setSearch}
        action={
          locationAccess.all ? (
            <Button icon="add" variant="primary" onClick={() => navigate("/staffs/roles/new")}>
              Add role
            </Button>
          ) : null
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
                <th>Code</th>
                <th>Users</th>
                <th>Active</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.result.data.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={5}>
                    {!list.ready ? "Loading roles" : filtered ? "No roles match that search." : "No roles yet."}
                  </td>
                </tr>
              ) : (
                list.result.data.map((record) => (
                  <tr key={record.id}>
                    <td>{record.name}</td>
                    <td>{record.code || "—"}</td>
                    <td>{record.staffCount}</td>
                    <td>
                      <StatusBadge active={record.isActive} />
                    </td>
                    <td>
                      <RowActions onEdit={() => navigate(`/staffs/roles/${record.id}`)} onDelete={record.isSystem || !locationAccess.all ? undefined : () => setRemoving(record)} />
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
        title="Delete role"
        message={removing ? `Delete ${removing.name}? This stays blocked while staff still use it.` : ""}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={remove}
        onClose={() => setRemoving(null)}
      />
    </>
  );
}
