import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ListToolbar } from "../../components/catalogue/ListToolbar";
import { Pagination } from "../../components/catalogue/Pagination";
import { RowActions } from "../../components/catalogue/RowActions";
import { SortHeader } from "../../components/catalogue/SortHeader";
import { Button, CheckboxField, SelectField, TextAreaField, TextField } from "../../components/form-items";
import { FieldTip } from "../../components/form-items/Field";
import { ConfirmDialog, TableLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { usePagedList } from "../../hooks/usePagedList";
import type { CustomerFormData } from "../../services/formDataApi";
import { deleteCustomerInvoice, deleteCustomerPayment, listCustomerInvoices, listCustomerPayments, type CustomerInvoice, type CustomerPayment } from "../../services/customerApi";
import { CustomerSearch } from "./bits";
import {
  ACCOUNT_STATUSES,
  CREDIT_CONTROLS,
  INVOICE_DELIVERIES,
  INVOICE_KINDS,
  INVOICE_STATUSES,
  PAYMENT_METHODS,
  STATEMENT_FREQUENCIES,
  TAX_TREATMENTS,
  moneyText,
  optionLabel,
  type AccountForm,
} from "./model";

type AccountTabProps = {
  tab: string;
  form: AccountForm;
  errors: Record<string, string>;
  data: CustomerFormData;
  accountId?: string;
  outstanding?: number;
  onChange: (form: AccountForm) => void;
};

export function AccountTab({ tab, form, errors, data, accountId, outstanding, onChange }: AccountTabProps) {
  function set<K extends keyof AccountForm>(key: K, value: AccountForm[K]) {
    onChange({ ...form, [key]: value });
  }

  if (tab === "billing") {
    return (
      <div className="form">
        <p className="form-section">Billing address</p>
        <TextField
          label="Street"
          placeholder="Street"
          tip="Where invoices are addressed. This can differ from the customer's address."
          value={form.billingStreet}
          maxLength={200}
          error={errors.billingStreet}
          onChange={(value) => set("billingStreet", value)}
        />
        <TextField
          label="Street line 2"
          placeholder="Street line 2"
          value={form.billingStreet2}
          maxLength={200}
          error={errors.billingStreet2}
          onChange={(value) => set("billingStreet2", value)}
        />
        <div className="form-row">
          <TextField
            label="Suburb"
            placeholder="Suburb"
            value={form.billingSuburb}
            maxLength={100}
            error={errors.billingSuburb}
            onChange={(value) => set("billingSuburb", value)}
          />
          <TextField label="City" placeholder="City" value={form.billingCity} maxLength={100} error={errors.billingCity} onChange={(value) => set("billingCity", value)} />
        </div>
        <div className="form-row">
          <TextField label="State" placeholder="State" value={form.billingState} maxLength={100} error={errors.billingState} onChange={(value) => set("billingState", value)} />
          <TextField
            label="Postcode"
            placeholder="Postcode"
            value={form.billingPostcode}
            maxLength={20}
            error={errors.billingPostcode}
            onChange={(value) => set("billingPostcode", value)}
          />
        </div>
        <SelectField
          label="Country"
          value={form.billingCountryId}
          options={data.countries.map((item) => ({ value: item.id, label: item.name }))}
          error={errors.billingCountryId}
          onChange={(value) => set("billingCountryId", value)}
        />
      </div>
    );
  }

  if (tab === "invoices") {
    if (!accountId) {
      return <p className="calc-line">Save the account, then add invoices.</p>;
    }
    return <InvoiceList accountId={accountId} />;
  }

  if (tab === "payments") {
    if (!accountId) {
      return <p className="calc-line">Save the account, then add payments.</p>;
    }
    return <PaymentList accountId={accountId} />;
  }

  return (
    <div className="form">
      <p className="form-section">Account</p>
      {accountId ? (
        <TextField label="Customer" tip="The customer this account belongs to. It cannot be changed here." value={form.customerName} readOnly onChange={() => undefined} />
      ) : (
        <>
          <CustomerSearch
            onPick={(customer) =>
              onChange({
                ...form,
                customerId: customer.id,
                customerName: customer.displayName,
                legalName: form.legalName || customer.companyName || customer.displayName,
                accountEmail: form.accountEmail || customer.email || "",
              })
            }
          />
          {form.customerName ? (
            <p className="calc-line">
              Selected customer: <strong>{form.customerName}</strong>
            </p>
          ) : null}
          {errors.customerId ? <p className="field-error">{errors.customerId}</p> : null}
        </>
      )}
      <div className="form-row">
        <TextField
          label="Legal name"
          placeholder="Legal name"
          tip="The name used on invoices. It can differ from the customer name."
          value={form.legalName}
          maxLength={200}
          error={errors.legalName}
          onChange={(value) => set("legalName", value)}
        />
        <TextField
          label="Account code"
          placeholder="Assigned if blank"
          value={form.accountCode}
          maxLength={50}
          tip="Leave blank and the next code is assigned, such as A00001."
          error={errors.accountCode}
          onChange={(value) => set("accountCode", value)}
        />
      </div>
      <TextField
        label="Accounts email"
        placeholder="accounts@company.com"
        type="email"
        tip="Where invoices and statements are sent. It can differ from the customer's email."
        value={form.accountEmail}
        maxLength={200}
        error={errors.accountEmail}
        onChange={(value) => set("accountEmail", value)}
      />
      <div className="form-row">
        <TextField
          label="Payment terms (days)"
          placeholder="30"
          type="number"
          tip="How many days after the invoice date payment is due."
          value={form.termsDays}
          error={errors.termsDays}
          onChange={(value) => set("termsDays", value)}
        />
        <TextField
          label="Credit limit"
          placeholder="0.00"
          type="number"
          tip="The most this account should owe. What happens at the limit is set under credit control."
          value={form.creditLimit}
          error={errors.creditLimit}
          onChange={(value) => set("creditLimit", value)}
        />
      </div>
      <div className="form-row">
        <TextField
          label="Minimum order"
          placeholder="0.00"
          type="number"
          tip="The smallest order this account is expected to place."
          value={form.minimumOrder}
          error={errors.minimumOrder}
          onChange={(value) => set("minimumOrder", value)}
        />
        <SelectField
          label="Status"
          tip="On hold keeps the account on file. Record why under hold reason."
          value={form.status}
          options={ACCOUNT_STATUSES}
          error={errors.status}
          onChange={(value) => set("status", value)}
        />
      </div>
      {accountId ? (
        <p className="calc-line">
          Outstanding: <strong>{moneyText(outstanding)}</strong>
          <FieldTip text="Invoices that are not void, minus credit notes and payments. This is calculated and not typed in." />
        </p>
      ) : null}
      <div className="form-row">
        <SelectField
          label="Statements"
          tip="How often a statement of what they owe is sent."
          value={form.statementFrequency}
          options={STATEMENT_FREQUENCIES}
          error={errors.statementFrequency}
          onChange={(value) => set("statementFrequency", value)}
        />
        <SelectField
          label="Invoice delivery"
          tip="How invoices are sent. Choosing one does not send them by itself."
          value={form.invoiceDelivery}
          options={INVOICE_DELIVERIES}
          error={errors.invoiceDelivery}
          onChange={(value) => set("invoiceDelivery", value)}
        />
      </div>
      <div className="form-row">
        <SelectField
          label="Tax treatment"
          tip="How tax is treated on this account. Country default follows the business country."
          value={form.taxTreatment}
          options={TAX_TREATMENTS}
          error={errors.taxTreatment}
          onChange={(value) => set("taxTreatment", value)}
        />
        <SelectField
          label="Credit control"
          tip="What staff should do when the amount owed reaches the credit limit."
          value={form.creditControl}
          options={CREDIT_CONTROLS}
          error={errors.creditControl}
          onChange={(value) => set("creditControl", value)}
        />
      </div>
      <TextField
        label="Hold reason"
        placeholder="Why this account is on hold"
        tip="Why the account is on hold. Used when status is on hold."
        value={form.holdReason}
        maxLength={500}
        error={errors.holdReason}
        onChange={(value) => set("holdReason", value)}
      />
      <TextAreaField
        label="Authorised buyers"
        placeholder="People allowed to buy on this account"
        tip="People allowed to buy on this account, other than the customer."
        value={form.authorisedBuyers}
        maxLength={2000}
        error={errors.authorisedBuyers}
        onChange={(value) => set("authorisedBuyers", value)}
      />
      <TextAreaField label="Note" placeholder="Notes for staff" value={form.note} maxLength={4000} error={errors.note} onChange={(value) => set("note", value)} />
      <CheckboxField
        label="Purchase order required"
        tip="Staff should take a purchase order number before selling on this account."
        checked={form.purchaseOrderRequired}
        onChange={(value) => set("purchaseOrderRequired", value)}
      />
    </div>
  );
}

function InvoiceList({ accountId }: { accountId: string }) {
  const navigate = useNavigate();
  const toast = useToast();
  const load = useCallback((filter: Parameters<typeof listCustomerInvoices>[1]) => listCustomerInvoices(accountId, filter), [accountId]);
  const list = usePagedList(load);
  const [removing, setRemoving] = useState<CustomerInvoice | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function remove() {
    if (!removing) {
      return;
    }
    setDeleting(true);
    try {
      await deleteCustomerInvoice(accountId, removing.id);
      toast.success("Invoice deleted.");
      setRemoving(null);
      list.reload();
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <ListToolbar
        value={list.search}
        placeholder="Search invoices"
        onChange={list.setSearch}
        action={
          <Button icon="add" variant="primary" onClick={() => navigate(`/customers/accounts/${accountId}/invoices/new`)}>
            Add invoice
          </Button>
        }
      />
      <div className="list-sheet">
        <div className={list.loading ? "table-wrap is-loading" : "table-wrap"}>
          <TableLoader loading={list.loading} />
          <table className="record-table">
            <thead>
              <tr>
                <th>Number</th>
                <th>Kind</th>
                <SortHeader label="Date" asc="date_desc" desc="date" sort={list.sort} isDefault onSort={list.setSort} />
                <th>Due</th>
                <th>Amount</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.result.data.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={7}>
                    {!list.ready ? "Loading invoices" : list.search ? "No invoices match that search." : "No invoices yet."}
                  </td>
                </tr>
              ) : (
                list.result.data.map((record) => (
                  <tr key={record.id}>
                    <td>{record.invoiceNumber}</td>
                    <td>{optionLabel(INVOICE_KINDS, record.kind)}</td>
                    <td>{record.issuedOn}</td>
                    <td>{record.dueOn}</td>
                    <td>{moneyText(record.amount)}</td>
                    <td>{optionLabel(INVOICE_STATUSES, record.status)}</td>
                    <td>
                      <RowActions onEdit={() => navigate(`/customers/accounts/${accountId}/invoices/${record.id}`)} onDelete={() => setRemoving(record)} />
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
        title="Delete invoice"
        message={removing ? `Delete ${removing.invoiceNumber}? Delete the payments on this invoice first.` : ""}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={remove}
        onClose={() => setRemoving(null)}
      />
    </>
  );
}

function PaymentList({ accountId }: { accountId: string }) {
  const navigate = useNavigate();
  const toast = useToast();
  const load = useCallback((filter: Parameters<typeof listCustomerPayments>[1]) => listCustomerPayments(accountId, filter), [accountId]);
  const list = usePagedList(load);
  const [removing, setRemoving] = useState<CustomerPayment | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function remove() {
    if (!removing) {
      return;
    }
    setDeleting(true);
    try {
      await deleteCustomerPayment(accountId, removing.id);
      toast.success("Payment deleted.");
      setRemoving(null);
      list.reload();
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <ListToolbar
        value={list.search}
        placeholder="Search payments"
        onChange={list.setSearch}
        action={
          <Button icon="add" variant="primary" onClick={() => navigate(`/customers/accounts/${accountId}/payments/new`)}>
            Add payment
          </Button>
        }
      />
      <div className="list-sheet">
        <div className={list.loading ? "table-wrap is-loading" : "table-wrap"}>
          <TableLoader loading={list.loading} />
          <table className="record-table">
            <thead>
              <tr>
                <SortHeader label="Date" asc="date_desc" desc="date" sort={list.sort} isDefault onSort={list.setSort} />
                <th>Amount</th>
                <th>Method</th>
                <th>Invoice</th>
                <th>Reference</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.result.data.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={6}>
                    {!list.ready ? "Loading payments" : list.search ? "No payments match that search." : "No payments yet."}
                  </td>
                </tr>
              ) : (
                list.result.data.map((record) => (
                  <tr key={record.id}>
                    <td>{record.paidOn}</td>
                    <td>{moneyText(record.amount)}</td>
                    <td>{optionLabel(PAYMENT_METHODS, record.method)}</td>
                    <td>{record.invoiceNumber || "—"}</td>
                    <td>{record.reference || "—"}</td>
                    <td>
                      <RowActions onEdit={() => navigate(`/customers/accounts/${accountId}/payments/${record.id}`)} onDelete={() => setRemoving(record)} />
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
        title="Delete payment"
        message={removing ? `Delete this ${moneyText(removing.amount)} payment?` : ""}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={remove}
        onClose={() => setRemoving(null)}
      />
    </>
  );
}
