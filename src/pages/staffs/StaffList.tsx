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
import { deleteStaff, listStaff, type StaffListItem } from "../../services/staffApi";
import { STATUS_FILTER } from "./model";
import { useLocationAccess } from "../../hooks/useLocationAccess";

export function StaffList() {
  const locationAccess = useLocationAccess();
  const navigate = useNavigate();
  const toast = useToast();
  const [active, setActive] = useState("");
  const load = useCallback((filter: Parameters<typeof listStaff>[0]) => listStaff({ ...filter, isActive: active }), [active]);
  const list = usePagedList(load);
  const [removing, setRemoving] = useState<StaffListItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function remove() {
    if (!removing) {
      return;
    }
    setDeleting(true);
    try {
      await deleteStaff(removing.id);
      toast.success("Staff deleted.");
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
        placeholder="Search staff"
        onChange={list.setSearch}
        action={
          locationAccess.all ? (
            <Button icon="add" variant="primary" onClick={() => navigate("/staffs/new")}>
              Add staff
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
                <SortHeader label="Name" asc="name" desc="name_desc" sort={list.sort} isDefault onSort={list.setSort} />
                <th>Username</th>
                <SortHeader label="Email" asc="email" desc="email_desc" sort={list.sort} onSort={list.setSort} />
                <th>Role</th>
                <th>Locations</th>
                <th>Active</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.result.data.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={7}>
                    {!list.ready ? "Loading staff" : filtered ? "No staff match that search." : "No staff yet."}
                  </td>
                </tr>
              ) : (
                list.result.data.map((record) => (
                  <tr key={record.id}>
                    <td>{record.displayName}</td>
                    <td>{record.username}</td>
                    <td>{record.email}</td>
                    <td>{record.roleName}</td>
                    <td>{record.allLocations ? "All" : "Selected"}</td>
                    <td>
                      <StatusBadge active={record.isActive} />
                    </td>
                    <td>
                      <RowActions onEdit={() => navigate(`/staffs/${record.id}`)} onDelete={record.isOwner || !locationAccess.all ? undefined : () => setRemoving(record)} />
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
        title="Delete staff"
        message={removing ? `Delete ${removing.displayName}? The login is removed when this person is not used by another business.` : ""}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={remove}
        onClose={() => setRemoving(null)}
      />
    </>
  );
}
