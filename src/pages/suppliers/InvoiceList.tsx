import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DocumentFilterRow, hasFilters, NO_FILTERS, readyFilters, startingFilters } from "../../components/catalogue/DocumentFilterRow";
import { ListToolbar } from "../../components/catalogue/ListToolbar";
import { Pagination } from "../../components/catalogue/Pagination";
import { Button, SelectField } from "../../components/form-items";
import { MetricCard, TableLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { usePagedList } from "../../hooks/usePagedList";
import { getPurchasingFormData, type PurchasingFormData } from "../../services/formDataApi";
import type { DocumentFilters, ListFilter } from "../../services/listApi";
import { exportSupplierInvoices, getSupplierInvoiceSummary, listSupplierInvoices, type SupplierInvoiceSummary } from "../../services/purchasingApi";
import { dateText, INVOICE_STATUS, INVOICES, moneyText, PAYMENT_STATUS } from "./model";

export function InvoiceList() {
  const navigate = useNavigate();
  const toast = useToast();
  const [filters, setFilters] = useState<DocumentFilters>(startingFilters);
  const [paymentStatus, setPaymentStatus] = useState("");
  const [data, setData] = useState<PurchasingFormData | null>(null);
  const [summary, setSummary] = useState<SupplierInvoiceSummary | null>(null);
  const [exporting, setExporting] = useState(false);
  const load = useCallback((filter: ListFilter) => listSupplierInvoices({ ...filter, ...readyFilters(filters), paymentStatus }), [filters, paymentStatus]);
  const list = usePagedList(load);

  useEffect(() => {
    Promise.all([getPurchasingFormData(), getSupplierInvoiceSummary()])
      .then(([lookups, counts]) => {
        setData(lookups);
        setSummary(counts);
      })
      .catch((error) => toast.error(readApiError(error)));
  }, [toast]);

  async function runExport() {
    setExporting(true);
    try {
      await exportSupplierInvoices({ page: 1, pageSize: 10, searchKeywords: list.search.trim(), sort: "", ...readyFilters(filters), paymentStatus });
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setExporting(false);
    }
  }

  return (
    <>
      <div className="list-metrics">
        <section className="metric-grid">
          <MetricCard label="Owed to suppliers" value={moneyText(summary?.owed ?? 0)} detail="Approved, not yet paid" />
          <MetricCard label="Overdue" value={moneyText(summary?.overdue ?? 0)} detail="Past the due date" />
          <MetricCard label="Due in 7 days" value={moneyText(summary?.dueThisWeek ?? 0)} detail="Coming up" />
          <MetricCard label="Awaiting approval" value={String(summary?.awaitingApproval ?? 0)} detail={`${summary?.drafts ?? 0} drafts`} />
        </section>
      </div>
      <ListToolbar
        value={list.search}
        placeholder="Search by invoice, supplier invoice number, supplier or delivery"
        onChange={list.setSearch}
        action={
          <>
            <Button icon="export" variant="secondary" loading={exporting} onClick={runExport}>
              Export
            </Button>
            <Button icon="add" variant="primary" onClick={() => navigate(`${INVOICES}/new`)}>
              Enter invoice
            </Button>
          </>
        }
      />
      <DocumentFilterRow
        value={filters}
        statuses={[{ value: "", label: "All invoices" }, ...(data?.invoiceStatuses || [])]}
        dateLabel="Invoice date"
        locations={data?.locations || []}
        suppliers={data?.suppliers || []}
        onChange={(next) => {
          setFilters(next);
          list.setPage(1);
        }}
      />
      <div className="filter-row">
        <SelectField
          label="Payment"
          value={paymentStatus}
          options={[
            { value: "", label: "Any" },
            { value: "unpaid", label: "Owing" },
            { value: "overdue", label: "Overdue" },
            { value: "paid", label: "Paid" },
          ]}
          onChange={(value) => {
            setPaymentStatus(value);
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
                <th>Invoice</th>
                <th>Deliveries</th>
                <th>Status</th>
                <th>Invoice date</th>
                <th>Due</th>
                <th>Total</th>
                <th>Owed</th>
              </tr>
            </thead>
            <tbody>
              {list.result.data.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={7}>
                    {!list.ready ? "Loading invoices" : list.search || hasFilters(filters) || paymentStatus ? "No invoices match that search." : "No supplier invoices yet."}
                  </td>
                </tr>
              ) : (
                list.result.data.map((invoice) => (
                  <tr key={invoice.id} className="row-link" onClick={() => navigate(`${INVOICES}/${invoice.id}`)}>
                    <td>
                      <span className="cell-strong">{invoice.number}</span>
                      <span className="cell-sub">{`${invoice.supplierName} · ${invoice.supplierInvoiceNumber}`}</span>
                    </td>
                    <td>{invoice.receiptNumbers.join(", ") || "—"}</td>
                    <td>
                      <span className={INVOICE_STATUS[invoice.status]}>{invoice.statusLabel}</span>
                      {invoice.status === "approved" ? (
                        <span className="cell-sub">
                          <span className={PAYMENT_STATUS[invoice.paymentStatus]}>{invoice.paymentStatusLabel}</span>
                        </span>
                      ) : null}
                    </td>
                    <td>{dateText(invoice.invoiceDate)}</td>
                    <td>{dateText(invoice.dueDate)}</td>
                    <td>{moneyText(invoice.total)}</td>
                    <td className="cell-strong">{invoice.status === "approved" ? moneyText(invoice.owed) : "—"}</td>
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
