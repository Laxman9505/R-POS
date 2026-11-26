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
import { deleteRegister, listRegisters, type RegisterListItem } from "../../services/deviceApi";
import { getDeviceFormData, primaryLocationId, type LocationOption } from "../../services/formDataApi";
import { STATUS_FILTER } from "./model";

export function RegisterList() {
  const navigate = useNavigate();
  const toast = useToast();
  const [active, setActive] = useState("");
  const [locationId, setLocationId] = useState("");
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const load = useCallback((filter: Parameters<typeof listRegisters>[0]) => listRegisters({ ...filter, isActive: active, locationId }), [active, locationId]);
  const list = usePagedList(load);
  const [removing, setRemoving] = useState<RegisterListItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let live = true;
    getDeviceFormData()
      .then((result) => {
        if (live) {
          setLocations(result.locations);
          setLocationId((current) => current || primaryLocationId(result.locations));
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
      await deleteRegister(removing.id);
      toast.success("Register deleted.");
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

  function apply(setter: (value: string) => void) {
    return (value: string) => {
      setter(value);
      list.setPage(1);
    };
  }

  const filtered = Boolean(list.search || active || locationId);

  return (
    <>
      <ListToolbar
        value={list.search}
        placeholder="Search registers"
        onChange={list.setSearch}
        action={
          <Button icon="add" variant="primary" onClick={() => navigate("/devices/registers/new")}>
            Add register
          </Button>
        }
      />
      <div className="filter-row">
        <SelectField
          label="Location"
          value={locationId}
          options={[{ value: "", label: "All locations" }, ...locations.map((item) => ({ value: item.id, label: item.name }))]}
          onChange={apply(setLocationId)}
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
                <th>Code</th>
                <th>Prefix</th>
                <th>Location</th>
                <th>Printer</th>
                <th>Cash drawer</th>
                <th>Active</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.result.data.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={8}>
                    {!list.ready ? "Loading registers" : filtered ? "No registers match that search." : "No registers yet."}
                  </td>
                </tr>
              ) : (
                list.result.data.map((record) => (
                  <tr key={record.id}>
                    <td>{record.name}</td>
                    <td>{record.code || "—"}</td>
                    <td>{record.receiptPrefix || "—"}</td>
                    <td>{record.locationName}</td>
                    <td>{record.printerName || "—"}</td>
                    <td>{record.openCashDrawer ? "Yes" : "No"}</td>
                    <td>
                      <StatusBadge active={record.isActive} />
                    </td>
                    <td>
                      <RowActions onEdit={() => navigate(`/devices/registers/${record.id}`)} onDelete={() => setRemoving(record)} />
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
        title="Delete register"
        message={removing ? `Delete ${removing.name}? A register used by a device cannot be deleted.` : ""}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={remove}
        onClose={() => setRemoving(null)}
      />
    </>
  );
}
