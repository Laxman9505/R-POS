import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ListToolbar } from "../../components/catalogue/ListToolbar";
import { Pagination } from "../../components/catalogue/Pagination";
import { RowActions } from "../../components/catalogue/RowActions";
import { SortHeader } from "../../components/catalogue/SortHeader";
import { Button, SelectField } from "../../components/form-items";
import { ConfirmDialog, TableLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { usePagedList } from "../../hooks/usePagedList";
import { getHeadOfficeFormData, type ValueOption } from "../../services/formDataApi";
import { deleteLocationGroup, listLocationGroups, type LocationGroupListItem } from "../../services/locationGroupApi";
import { PRICE_ZONE } from "./model";

export function StoreGroupList() {
  const navigate = useNavigate();
  const toast = useToast();
  const [kind, setKind] = useState("");
  const [kinds, setKinds] = useState<ValueOption[]>([]);
  const load = useCallback((filter: Parameters<typeof listLocationGroups>[0]) => listLocationGroups({ ...filter, kind }), [kind]);
  const list = usePagedList(load);
  const [removing, setRemoving] = useState<LocationGroupListItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let live = true;
    getHeadOfficeFormData()
      .then((data) => {
        if (live) {
          setKinds(data.groupKinds);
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
      await deleteLocationGroup(removing.id);
      toast.success("Store group deleted.");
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

  const filtered = Boolean(list.search || kind);

  return (
    <>
      <ListToolbar
        value={list.search}
        placeholder="Search store groups"
        onChange={list.setSearch}
        action={
          <Button icon="add" variant="primary" onClick={() => navigate("/head-office/store-groups/new")}>
            Add store group
          </Button>
        }
      />
      <div className="filter-row">
        <SelectField
          label="Kind"
          value={kind}
          options={[{ value: "", label: "All kinds" }, ...kinds]}
          onChange={(value) => {
            setKind(value);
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
                <th>Kind</th>
                <th>Locations</th>
                <th>Price book</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.result.data.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={5}>
                    {!list.ready ? "Loading store groups" : filtered ? "No store groups match that search." : "No store groups yet."}
                  </td>
                </tr>
              ) : (
                list.result.data.map((record) => (
                  <tr key={record.id}>
                    <td>
                      <span className="cell-strong">{record.name}</span>
                      {record.description ? <span className="cell-sub">{record.description}</span> : null}
                    </td>
                    <td>
                      <span className={record.kind === PRICE_ZONE ? "pill pill-zone" : "pill pill-warn"}>{record.kindLabel}</span>
                    </td>
                    <td>{record.locationCount}</td>
                    <td>{record.priceBookName || "—"}</td>
                    <td>
                      <RowActions onEdit={() => navigate(`/head-office/store-groups/${record.id}`)} onDelete={() => setRemoving(record)} />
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
        title="Delete store group"
        message={removing ? `Delete ${removing.name}? This stays blocked while a price book or a product's Locations tab uses it.` : ""}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={remove}
        onClose={() => setRemoving(null)}
      />
    </>
  );
}
