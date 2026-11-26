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
import { deleteLocation, listLocations, type LocationRecord } from "../../services/locationApi";
import { STATUS_FILTER } from "./model";

export function LocationList() {
  const navigate = useNavigate();
  const toast = useToast();
  const [active, setActive] = useState("");
  const load = useCallback((filter: Parameters<typeof listLocations>[0]) => listLocations({ ...filter, isActive: active }), [active]);
  const list = usePagedList(load);
  const [removing, setRemoving] = useState<LocationRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function remove() {
    if (!removing) {
      return;
    }
    setDeleting(true);
    try {
      await deleteLocation(removing.id);
      toast.success("Location deleted.");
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
        placeholder="Search locations"
        onChange={list.setSearch}
        action={
          <Button icon="add" variant="primary" onClick={() => navigate("/head-office/locations/new")}>
            Add location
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
                <SortHeader label="Name" asc="name" desc="name_desc" sort={list.sort} isDefault onSort={list.setSort} />
                <SortHeader label="Code" asc="code" desc="code_desc" sort={list.sort} onSort={list.setSort} />
                <th>Owner</th>
                <th>Suburb</th>
                <th>Phone</th>
                <th>Primary</th>
                <th>Active</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.result.data.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={8}>
                    {!list.ready ? "Loading locations" : filtered ? "No locations match that search." : "No locations yet."}
                  </td>
                </tr>
              ) : (
                list.result.data.map((record) => (
                  <tr key={record.id}>
                    <td>{record.name}</td>
                    <td>{record.code || "—"}</td>
                    <td>
                      <span className={record.ownership === "franchise" ? "pill pill-zone" : "pill pill-warn"}>
                        {record.ownership === "franchise" ? "Franchise" : record.type === "warehouse" ? "Warehouse" : "Company-owned"}
                      </span>
                      <span className="cell-sub">{record.companyName || "Head office"}</span>
                    </td>
                    <td>{record.suburb}</td>
                    <td>{record.phone}</td>
                    <td>{record.isPrimary ? "Yes" : "No"}</td>
                    <td>
                      <StatusBadge active={record.isActive} />
                    </td>
                    <td>
                      <RowActions onEdit={() => navigate(`/head-office/locations/${record.id}`)} onDelete={() => setRemoving(record)} />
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
        title="Delete location"
        message={
          removing
            ? `Delete ${removing.name}? This stays blocked while it is the only location, the primary location, or still used by customers, prices, stock, or service charges.`
            : ""
        }
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={remove}
        onClose={() => setRemoving(null)}
      />
    </>
  );
}
