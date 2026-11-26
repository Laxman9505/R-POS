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
import { deletePriceBook, listPriceBooks, type PriceBookListItem } from "../../services/priceBookApi";
import { STATUS_FILTER } from "./model";

export function PriceBookList() {
  const navigate = useNavigate();
  const toast = useToast();
  const [active, setActive] = useState("");
  const load = useCallback((filter: Parameters<typeof listPriceBooks>[0]) => listPriceBooks({ ...filter, isActive: active }), [active]);
  const list = usePagedList(load);
  const [removing, setRemoving] = useState<PriceBookListItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function remove() {
    if (!removing) {
      return;
    }
    setDeleting(true);
    try {
      await deletePriceBook(removing.id);
      toast.success("Price book deleted.");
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
        placeholder="Search price books, zones or locations"
        onChange={list.setSearch}
        action={
          <Button icon="add" variant="primary" onClick={() => navigate("/head-office/price-books/new")}>
            Add price book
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
                <th>Applies to</th>
                <th>SKU prices</th>
                <th>Active</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.result.data.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={5}>
                    {!list.ready ? "Loading price books" : filtered ? "No price books match that search." : "No price books yet."}
                  </td>
                </tr>
              ) : (
                list.result.data.map((record) => (
                  <tr key={record.id}>
                    <td className="cell-strong">{record.name}</td>
                    <td>
                      <span className={record.locationGroupId ? "pill pill-zone" : "pill pill-warn"}>{record.locationGroupId ? "Price zone" : "Location"}</span> {record.scopeName}
                    </td>
                    <td>{record.entryCount}</td>
                    <td>
                      <StatusBadge active={record.isActive} />
                    </td>
                    <td>
                      <RowActions onEdit={() => navigate(`/head-office/price-books/${record.id}`)} onDelete={() => setRemoving(record)} />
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
        title="Delete price book"
        message={
          removing
            ? `Delete ${removing.name} and its ${removing.entryCount} SKU ${removing.entryCount === 1 ? "price" : "prices"}? ${removing.scopeName} goes back to the next price in line.`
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
