import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ListToolbar } from "../../components/catalogue/ListToolbar";
import { Pagination } from "../../components/catalogue/Pagination";
import { Button } from "../../components/form-items";
import { TableLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { usePagedList } from "../../hooks/usePagedList";
import { getPurchasingFormData, type PurchasingFormData } from "../../services/formDataApi";
import type { ListFilter } from "../../services/listApi";
import type { DocumentFilters } from "../../services/listApi";
import { exportCreditNotes, listCreditNotes } from "../../services/purchasingApi";
import { DocumentFilterRow, hasFilters, NO_FILTERS, readyFilters, startingFilters } from "../../components/catalogue/DocumentFilterRow";
import { CREDIT_STATUS, CREDITS, dateText, moneyText, optionLabel } from "./model";

export function CreditNoteList() {
  const navigate = useNavigate();
  const toast = useToast();
  const [filters, setFilters] = useState<DocumentFilters>(startingFilters);
  const [exporting, setExporting] = useState(false);
  const [data, setData] = useState<PurchasingFormData | null>(null);
  const load = useCallback((filter: ListFilter) => listCreditNotes({ ...filter, ...readyFilters(filters) }), [filters]);
  const list = usePagedList(load);

  useEffect(() => {
    getPurchasingFormData()
      .then(setData)
      .catch((error) => toast.error(readApiError(error)));
  }, [toast]);

  async function runExport() {
    setExporting(true);
    try {
      await exportCreditNotes({ page: 1, pageSize: 10, searchKeywords: list.search.trim(), sort: "", ...readyFilters(filters) });
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setExporting(false);
    }
  }

  return (
    <>
      <ListToolbar
        value={list.search}
        placeholder="Search by credit note, supplier, order or supplier credit number"
        onChange={list.setSearch}
        action={
          <>
            <Button icon="export" variant="secondary" loading={exporting} onClick={runExport}>
              Export
            </Button>
            <Button icon="add" variant="primary" onClick={() => navigate(`${CREDITS}/new`)}>
              New credit note
            </Button>
          </>
        }
      />
      <DocumentFilterRow
        value={filters}
        statuses={[{ value: "", label: "All credit notes" }, ...(data?.creditStatuses || [])]}
        dateLabel="Credit date"
        locations={data?.locations || []}
        suppliers={data?.suppliers || []}
        onChange={(next) => {
          setFilters(next);
          list.setPage(1);
        }}
      />
      <div className="list-sheet">
        <div className={list.loading ? "table-wrap is-loading" : "table-wrap"}>
          <TableLoader loading={list.loading} />
          <table className="record-table">
            <thead>
              <tr>
                <th>Credit note</th>
                <th>Reason</th>
                <th>Linked to</th>
                <th>Status</th>
                <th>Date</th>
                <th>Lines</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {list.result.data.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={7}>
                    {!list.ready ? "Loading credit notes" : list.search || hasFilters(filters) ? "No credit notes match that search." : "No credit notes yet."}
                  </td>
                </tr>
              ) : (
                list.result.data.map((credit) => (
                  <tr key={credit.id} className="row-link" onClick={() => navigate(`${CREDITS}/${credit.id}`)}>
                    <td>
                      <span className="cell-strong">{credit.number}</span>
                      <span className="cell-sub">
                        {credit.supplierName}
                        {credit.supplierCreditNumber ? ` · ${credit.supplierCreditNumber}` : ""}
                      </span>
                    </td>
                    <td>{optionLabel(data?.creditReasons || [], credit.reason)}</td>
                    <td>{[credit.purchaseOrderNumber, credit.recallNumber].filter(Boolean).join(" · ") || "—"}</td>
                    <td>
                      <span className={CREDIT_STATUS[credit.status]}>{credit.statusLabel}</span>
                    </td>
                    <td>{dateText(credit.creditDate)}</td>
                    <td>{credit.lineCount}</td>
                    <td>{moneyText(credit.total)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination list={list} />
      </div>
    </>
  );
}
