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
import { deleteReceiptTemplate, listReceiptTemplates, type ReceiptTemplateListItem } from "../../services/deviceApi";
import { getDeviceFormData, type LocationOption } from "../../services/formDataApi";
import { STATUS_FILTER, styleLabel } from "./model";

export function ReceiptTemplateList() {
  const navigate = useNavigate();
  const toast = useToast();
  const [active, setActive] = useState("");
  const [locationId, setLocationId] = useState("");
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const load = useCallback((filter: Parameters<typeof listReceiptTemplates>[0]) => listReceiptTemplates({ ...filter, isActive: active, locationId }), [active, locationId]);
  const list = usePagedList(load);
  const [removing, setRemoving] = useState<ReceiptTemplateListItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let live = true;
    getDeviceFormData()
      .then((result) => {
        if (live) {
          setLocations(result.locations);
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
      await deleteReceiptTemplate(removing.id);
      toast.success("Receipt template deleted.");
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
        placeholder="Search receipt templates"
        onChange={list.setSearch}
        action={
          <Button icon="add" variant="primary" onClick={() => navigate("/devices/receipt-templates/new")}>
            Add receipt template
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
                <th>Location</th>
                <th>Style</th>
                <th>Copies</th>
                <th>Active</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.result.data.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={6}>
                    {!list.ready ? "Loading receipt templates" : filtered ? "No receipt templates match that search." : "No receipt templates yet."}
                  </td>
                </tr>
              ) : (
                list.result.data.map((record) => (
                  <tr key={record.id}>
                    <td>{record.name}</td>
                    <td>{record.locationName || "Default"}</td>
                    <td>{styleLabel(record.style)}</td>
                    <td>{record.copies}</td>
                    <td>
                      <StatusBadge active={record.isActive} />
                    </td>
                    <td>
                      <RowActions onEdit={() => navigate(`/devices/receipt-templates/${record.id}`)} onDelete={() => setRemoving(record)} />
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
        title="Delete receipt template"
        message={removing ? `Delete ${removing.name}?` : ""}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={remove}
        onClose={() => setRemoving(null)}
      />
    </>
  );
}
