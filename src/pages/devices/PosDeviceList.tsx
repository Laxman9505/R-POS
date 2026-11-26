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
import { deletePosDevice, listPosDevices, type PosDeviceListItem } from "../../services/deviceApi";
import { getDeviceFormData, primaryLocationId, type LocationOption } from "../../services/formDataApi";
import { platformLabel, STATUS_FILTER } from "./model";

export function PosDeviceList() {
  const navigate = useNavigate();
  const toast = useToast();
  const [active, setActive] = useState("");
  const [locationId, setLocationId] = useState("");
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const load = useCallback((filter: Parameters<typeof listPosDevices>[0]) => listPosDevices({ ...filter, isActive: active, locationId }), [active, locationId]);
  const list = usePagedList(load);
  const [removing, setRemoving] = useState<PosDeviceListItem | null>(null);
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
      await deletePosDevice(removing.id);
      toast.success("Device deleted.");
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
        placeholder="Search devices"
        onChange={list.setSearch}
        action={
          <Button icon="add" variant="primary" onClick={() => navigate("/devices/pos-devices/new")}>
            Add device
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
                <th>Platform</th>
                <th>Identifier</th>
                <th>Register</th>
                <th>Location</th>
                <th>Stock</th>
                <th>Active</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.result.data.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={9}>
                    {!list.ready ? "Loading devices" : filtered ? "No devices match that search." : "No devices yet."}
                  </td>
                </tr>
              ) : (
                list.result.data.map((record) => (
                  <tr key={record.id}>
                    <td>{record.name}</td>
                    <td>{record.deviceCode || "—"}</td>
                    <td>{platformLabel(record.platform)}</td>
                    <td>{record.deviceIdentifier}</td>
                    <td>{record.registerName}</td>
                    <td>{record.locationName}</td>
                    <td>{record.stockLocation || "—"}</td>
                    <td>
                      <StatusBadge active={record.isActive} />
                    </td>
                    <td>
                      <RowActions onEdit={() => navigate(`/devices/pos-devices/${record.id}`)} onDelete={() => setRemoving(record)} />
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
        title="Delete device"
        message={removing ? `Delete ${removing.name}? The register and its sales stay.` : ""}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={remove}
        onClose={() => setRemoving(null)}
      />
    </>
  );
}
