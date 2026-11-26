import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ListToolbar } from "../../components/catalogue/ListToolbar";
import { Pagination } from "../../components/catalogue/Pagination";
import { RowActions } from "../../components/catalogue/RowActions";
import { SortHeader } from "../../components/catalogue/SortHeader";
import { Button } from "../../components/form-items";
import { ConfirmDialog, TableLoader, useToast } from "../../components/ui";
import { usePagedList } from "../../hooks/usePagedList";
import { readApiError } from "../../helpers/apiError";
import { deleteCategory, listCategories, type Category } from "../../services/categoryApi";
import { CatalogueBar } from "../../components/catalogue/CatalogueBar";

export default function Categories() {
  const navigate = useNavigate();
  const toast = useToast();
  const load = useCallback((filter: Parameters<typeof listCategories>[0]) => listCategories(filter), []);
  const list = usePagedList(load);
  const [removing, setRemoving] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function remove() {
    if (!removing) {
      return;
    }
    setDeleting(true);
    try {
      await deleteCategory(removing.id);
      toast.success("Category deleted.");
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
      <CatalogueBar tab="categories" />
      <ListToolbar
        value={list.search}
        placeholder="Search categories"
        onChange={list.setSearch}
        action={
          <Button icon="add" variant="primary" onClick={() => navigate("/categories/new")}>
            Add category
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
                <th>Parent</th>
                <SortHeader label="Sort" asc="sortorder" desc="sortorder_desc" sort={list.sort} onSort={list.setSort} />
                <th />
              </tr>
            </thead>
            <tbody>
              {list.result.data.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={4}>
                    {list.search ? "No categories match that search." : "No categories yet."}
                  </td>
                </tr>
              ) : (
                list.result.data.map((record) => (
                  <tr key={record.id}>
                    <td>{record.name}</td>
                    <td>{record.parentName || "—"}</td>
                    <td>{record.sortOrder}</td>
                    <td>
                      <RowActions onEdit={() => navigate(`/categories/${record.id}`)} onDelete={() => setRemoving(record)} />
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
        title="Delete category"
        message={removing ? `Delete ${removing.name}? This stays blocked while products or other categories still use it.` : ""}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={remove}
        onClose={() => setRemoving(null)}
      />
    </>
  );
}
