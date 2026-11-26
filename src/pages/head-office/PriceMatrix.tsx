import { useCallback, useState } from "react";
import { Pagination } from "../../components/catalogue/Pagination";
import { Button, CellInput, SelectField, TextField } from "../../components/form-items";
import { TableLoader, useToast } from "../../components/ui";
import { usePagedList } from "../../hooks/usePagedList";
import type { CategoryOption } from "../../services/formDataApi";
import { getPriceMatrix, type PriceMatrixCell, type PriceMatrixColumn, type PriceMatrixRow } from "../../services/priceBookApi";
import { stopEnterSubmit } from "../products/bits";
import { ADJUST_TYPES, adjustedPrice, draftKey, money, ROUNDINGS, type MatrixDrafts } from "./model";

const PAGE_SIZE = 50;

type PriceMatrixProps = {
  priceBookId: string;
  categories: CategoryOption[];
  drafts: MatrixDrafts;
  onDrafts: (drafts: MatrixDrafts) => void;
  reason: string;
  reasonError?: string;
  onReason: (reason: string) => void;
  reloadKey: number;
};

function columnSub(column: PriceMatrixColumn) {
  const parts = [column.kind === "price_zone" ? "Price zone" : "Location"];
  if (column.isThisBook) {
    parts.push("this book");
  } else if (!column.priceBookId) {
    parts.push("own book made on first price");
  }
  if (column.priceBookId && !column.priceBookIsActive) {
    parts.push("book is off");
  }
  return parts.join(" · ");
}

function sourceText(cell: PriceMatrixCell, column: PriceMatrixColumn) {
  if (cell.typedPriceIncTax != null) {
    return column.priceBookIsActive ? "Own price" : "Own price · book off";
  }
  if (cell.source === "price_zone") {
    return `Zone · ${cell.sourceName}`;
  }
  return "Head office";
}

function cellClass(cell: PriceMatrixCell, edited: boolean) {
  if (edited) {
    return "matrix-cell is-edited";
  }
  if (cell.typedPriceIncTax != null) {
    return "matrix-cell is-own";
  }
  return cell.source === "price_zone" ? "matrix-cell is-zone" : "matrix-cell";
}

export function PriceMatrix({ priceBookId, categories, drafts, onDrafts, reason, reasonError, onReason, reloadKey }: PriceMatrixProps) {
  const toast = useToast();
  const [categoryId, setCategoryId] = useState("");
  const [columns, setColumns] = useState<PriceMatrixColumn[]>([]);
  const [fill, setFill] = useState({ column: "", type: "percent", value: "", rounding: "end_9c" });
  const load = useCallback(
    (filter: Parameters<typeof getPriceMatrix>[1]) =>
      getPriceMatrix(priceBookId, { ...filter, categoryId }).then((result) => {
        setColumns(result.columns);
        return result;
      }),
    [priceBookId, categoryId, reloadKey],
  );
  const list = usePagedList(load, PAGE_SIZE);
  const changed = Object.keys(drafts).length;

  function setCell(key: string, value: number | null | undefined) {
    const next = { ...drafts };
    if (value === undefined) {
      delete next[key];
    } else {
      next[key] = value;
    }
    onDrafts(next);
  }

  function fillColumn() {
    const column = columns.find((item) => item.key === fill.column);
    const adjust = Number(fill.value);
    if (!column || !fill.value.trim() || Number.isNaN(adjust)) {
      toast.error("Choose a column and an adjustment.");
      return;
    }
    const next = { ...drafts };
    list.result.data.forEach((row) => {
      next[draftKey(column.key, row.variantId)] = adjustedPrice(row.headOfficePriceIncTax, fill.type, adjust, fill.rounding);
    });
    onDrafts(next);
    toast.success(`${list.result.data.length} prices filled for ${column.name}. Check them, then save.`);
  }

  function renderCell(row: PriceMatrixRow, column: PriceMatrixColumn) {
    const cell = row.cells.find((item) => item.columnKey === column.key);
    if (!cell) {
      return <td key={column.key} />;
    }
    const key = draftKey(column.key, row.variantId);
    const edited = key in drafts;
    const draft = drafts[key];
    const shown = edited && draft != null ? draft : cell.priceIncTax;
    const exTax = row.taxRate > 0 ? shown / (1 + row.taxRate) : shown;
    const note = edited ? (draft == null ? "Back to the next price" : "New price") : sourceText(cell, column);
    return (
      <td key={column.key} className={cellClass(cell, edited)}>
        <CellInput
          label={`${row.sku} at ${column.name}`}
          value={edited && draft != null ? String(draft) : ""}
          placeholder={cell.priceIncTax.toFixed(2)}
          onChange={(value) => setCell(key, value.trim() === "" ? undefined : Math.max(0, Number(value)))}
        />
        <span className="matrix-note">
          {note}
          {!edited && cell.typedPriceIncTax != null ? (
            <button type="button" className="text-btn" onClick={() => setCell(key, null)}>
              Reset
            </button>
          ) : null}
          {edited ? (
            <button type="button" className="text-btn" onClick={() => setCell(key, undefined)}>
              Undo
            </button>
          ) : null}
        </span>
        {row.costExTax > 0 && exTax < row.costExTax ? <span className="matrix-note matrix-warn">Below cost</span> : null}
        {!cell.isSold ? <span className="matrix-note">Not sold here</span> : null}
      </td>
    );
  }

  return (
    <div className="form price-matrix" onKeyDown={stopEnterSubmit}>
      <p className="calc-line">
        Type a price to set it for a price zone or a location. An empty cell shows the price it sells at now: the location's own price, then its price zone's, then head office.
        Changes are saved together with the Save button.
      </p>
      <div className="matrix-tools">
        <TextField label="Search" placeholder="Product, SKU or brand" value={list.search} onChange={list.setSearch} />
        <SelectField
          label="Category"
          value={categoryId}
          options={[
            { value: "", label: "All categories" },
            ...categories.map((item) => ({ value: item.id, label: item.parentName ? `${item.parentName} / ${item.name}` : item.name })),
          ]}
          onChange={(value) => {
            setCategoryId(value);
            list.setPage(1);
          }}
        />
      </div>
      <div className="matrix-tools">
        <SelectField
          label="Fill a column"
          tip="Fills typed prices for the SKUs on this page from the head office price. Check them, then save."
          value={fill.column}
          placeholder="Choose a column"
          options={columns.map((column) => ({ value: column.key, label: column.name }))}
          onChange={(column) => setFill((current) => ({ ...current, column }))}
        />
        <SelectField label="Change" value={fill.type} options={ADJUST_TYPES} onChange={(type) => setFill((current) => ({ ...current, type }))} />
        <TextField label="By" type="number" placeholder="5 or -10" value={fill.value} onChange={(value) => setFill((current) => ({ ...current, value }))} />
        <SelectField label="Rounding" value={fill.rounding} options={ROUNDINGS} onChange={(rounding) => setFill((current) => ({ ...current, rounding }))} />
        <div className="line-action">
          <Button variant="secondary" onClick={fillColumn} disabled={list.result.data.length === 0}>
            Fill {list.result.data.length} prices
          </Button>
        </div>
      </div>
      <div className={list.loading ? "table-wrap is-loading" : "table-wrap"}>
        <TableLoader loading={list.loading} />
        <table className="record-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Head office</th>
              {columns.map((column) => (
                <th key={column.key}>
                  {column.name}
                  <span className="cell-sub">{columnSub(column)}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.result.data.length === 0 ? (
              <tr>
                <td className="empty-cell" colSpan={2 + columns.length}>
                  {!list.ready ? "Loading prices." : list.search || categoryId ? "No SKUs match that search." : "No SKUs yet."}
                </td>
              </tr>
            ) : (
              list.result.data.map((row) => (
                <tr key={row.variantId}>
                  <td>
                    <span className="cell-strong">{row.productName}</span>
                    <span className="cell-sub">{[row.sku, row.shortDescription, row.categoryName].filter(Boolean).join(" · ")}</span>
                  </td>
                  <td>
                    {money(row.headOfficePriceIncTax)}
                    {row.costExTax > 0 ? <span className="cell-sub">cost {money(row.costExTax)} ex tax</span> : null}
                  </td>
                  {columns.map((column) => renderCell(row, column))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <Pagination list={list} />
      <p className="matrix-legend">
        <span className="matrix-cell is-own">Own price</span>
        <span className="matrix-cell is-zone">Price zone</span>
        <span className="matrix-cell">Head office</span>
        <span className="matrix-cell is-edited">Changed, not saved</span>
      </p>
      <div className="matrix-save">
        <p className="calc-line">
          <strong>
            {changed} {changed === 1 ? "price" : "prices"} changed
          </strong>
          {changed > 0 ? " · kept while you change page or search" : ""}
        </p>
        <TextField
          label="Reason"
          placeholder="Regional freight costs"
          value={reason}
          maxLength={200}
          hint="Saved with each price, with who changed it and when."
          error={reasonError}
          onChange={onReason}
        />
        <div className="line-action">
          <Button variant="ghost" onClick={() => onDrafts({})} disabled={changed === 0}>
            Discard changes
          </Button>
        </div>
      </div>
    </div>
  );
}
