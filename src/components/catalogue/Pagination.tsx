import { PAGE_SIZES } from "../../hooks/usePagedList";

export type PaginationSource = {
  page: number;
  pageSize: number;
  result: { total: number };
  setPage: (page: number) => void;
  setPageSize?: (size: number) => void;
};

type PaginationProps = {
  list: PaginationSource;
  label?: string;
};

type Slot = number | "gap-start" | "gap-end";

function slots(page: number, pages: number): Slot[] {
  if (pages <= 7) {
    return Array.from({ length: pages }, (_, index) => index + 1);
  }

  const from = Math.max(2, Math.min(page - 1, pages - 4));
  const to = Math.min(pages - 1, Math.max(page + 1, 5));
  const middle = Array.from({ length: to - from + 1 }, (_, index) => from + index);
  return [1, ...(from > 2 ? ["gap-start" as const] : []), ...middle, ...(to < pages - 1 ? ["gap-end" as const] : []), pages];
}

export function Pagination({ list, label = "rows" }: PaginationProps) {
  const total = list.result.total;
  if (total === 0) {
    return null;
  }

  const pages = Math.max(1, Math.ceil(total / list.pageSize));
  const page = Math.min(list.page, pages);
  const start = (page - 1) * list.pageSize + 1;
  const end = Math.min(total, page * list.pageSize);
  const sizes = Array.from(new Set([...PAGE_SIZES, list.pageSize])).sort((a, b) => a - b);
  const go = (target: number) => list.setPage(Math.min(pages, Math.max(1, target)));

  return (
    <nav className="pagination" aria-label="Pages">
      <p className="pagination-count">
        Showing <strong>{start.toLocaleString()}</strong>–<strong>{end.toLocaleString()}</strong> of <strong>{total.toLocaleString()}</strong> {label}
      </p>
      <div className="pagination-controls">
        {list.setPageSize ? (
          <label className="pagination-size">
            <span>Rows per page</span>
            <select value={list.pageSize} onChange={(event) => list.setPageSize?.(Number(event.target.value))}>
              {sizes.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        {pages > 1 ? (
          <>
            <div className="pagination-pages">
              <button type="button" className="pagination-step" disabled={page <= 1} aria-label="First page" onClick={() => go(1)}>
                «
              </button>
              <button type="button" className="pagination-step" disabled={page <= 1} aria-label="Previous page" onClick={() => go(page - 1)}>
                ‹
              </button>
              {slots(page, pages).map((slot) =>
                typeof slot === "number" ? (
                  <button
                    key={slot}
                    type="button"
                    className={slot === page ? "pagination-number is-current" : "pagination-number"}
                    aria-current={slot === page ? "page" : undefined}
                    aria-label={`Page ${slot}`}
                    onClick={() => go(slot)}
                  >
                    {slot}
                  </button>
                ) : (
                  <span key={slot} className="pagination-gap" aria-hidden="true">
                    …
                  </span>
                ),
              )}
              <button type="button" className="pagination-step" disabled={page >= pages} aria-label="Next page" onClick={() => go(page + 1)}>
                ›
              </button>
              <button type="button" className="pagination-step" disabled={page >= pages} aria-label="Last page" onClick={() => go(pages)}>
                »
              </button>
            </div>
            <label className="pagination-jump">
              <span>Page</span>
              <select value={page} onChange={(event) => go(Number(event.target.value))}>
                {Array.from({ length: pages }, (_, index) => index + 1).map((number) => (
                  <option key={number} value={number}>
                    {number}
                  </option>
                ))}
              </select>
              <span>of {pages.toLocaleString()}</span>
            </label>
          </>
        ) : null}
      </div>
    </nav>
  );
}
