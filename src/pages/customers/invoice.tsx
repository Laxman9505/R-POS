import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { EditorScreen } from "../../components/catalogue/EditorScreen";
import { SelectField, TextAreaField, TextField } from "../../components/form-items";
import { ConfirmDialog, ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { createCustomerInvoice, deleteCustomerInvoice, getCustomerInvoice, updateCustomerInvoice } from "../../services/customerApi";
import { INVOICE_KINDS, INVOICE_STATUSES, buildInvoice, emptyInvoice, invoiceFromRecord, revealFormError, type InvoiceForm } from "./model";

export default function InvoiceEditor() {
  const { accountId, invoiceId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const backTo = `/customers/accounts/${accountId}?tab=invoices`;
  const [form, setForm] = useState<InvoiceForm>(emptyInvoice());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [ready, setReady] = useState(!invoiceId);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!accountId || !invoiceId) {
      return;
    }
    let live = true;
    getCustomerInvoice(accountId, invoiceId)
      .then((record) => {
        if (!live) {
          return;
        }
        setForm(invoiceFromRecord(record));
        setReady(true);
      })
      .catch((error) => {
        if (!live) {
          return;
        }
        toast.error(readApiError(error));
        navigate(backTo);
      });
    return () => {
      live = false;
    };
  }, [accountId, backTo, invoiceId, navigate, toast]);

  function set<K extends keyof InvoiceForm>(key: K, value: InvoiceForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function submit() {
    if (!accountId) {
      return;
    }
    const built = buildInvoice(form);
    setErrors(built.errors);
    if (Object.keys(built.errors).length > 0) {
      toast.error(Object.values(built.errors)[0]);
      revealFormError();
      return;
    }
    setSaving(true);
    const save = invoiceId ? updateCustomerInvoice(accountId, invoiceId, built.request) : createCustomerInvoice(accountId, built.request);
    save
      .then(() => {
        toast.success(invoiceId ? "Invoice updated." : "Invoice saved.");
        navigate(backTo);
      })
      .catch((error) => {
        toast.error(readApiError(error));
        setSaving(false);
      });
  }

  async function remove() {
    if (!accountId || !invoiceId) {
      return;
    }
    setDeleting(true);
    try {
      await deleteCustomerInvoice(accountId, invoiceId);
      toast.success("Invoice deleted.");
      navigate(backTo);
    } catch (error) {
      toast.error(readApiError(error));
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  if (!ready) {
    return <ScreenLoader label="Loading invoice" />;
  }

  return (
    <>
      <EditorScreen
        title={invoiceId ? "Edit invoice" : "Add invoice"}
        context={form.invoiceNumber.trim() || undefined}
        backTo={backTo}
        backLabel="Invoices"
        saving={saving}
        saveLabel="Save"
        onSubmit={submit}
        onDelete={invoiceId ? () => setConfirmDelete(true) : undefined}
      >
        <div className="form">
          <div className="form-row">
            <TextField
              label="Invoice number"
              placeholder="Assigned if blank"
              value={form.invoiceNumber}
              maxLength={50}
              tip="Leave blank and the next number is assigned, such as I00001."
              error={errors.invoiceNumber}
              onChange={(value) => set("invoiceNumber", value)}
            />
            <SelectField label="Kind" tip="Invoice and opening balance add to what they owe. A credit note reduces it." value={form.kind} options={INVOICE_KINDS} error={errors.kind} onChange={(value) => set("kind", value)} />
          </div>
          <div className="form-row">
            <TextField label="Invoice date" type="date" value={form.issuedOn} error={errors.issuedOn} onChange={(value) => set("issuedOn", value)} />
            <TextField label="Due date" type="date" tip="Leave this as the invoice date when payment is due the same day." value={form.dueOn} error={errors.dueOn} onChange={(value) => set("dueOn", value)} />
          </div>
          <div className="form-row">
            <TextField label="Amount" placeholder="0.00" type="number" tip="The invoice total. A credit note is still entered as an amount, and the kind marks it as a reduction." value={form.amount} error={errors.amount} onChange={(value) => set("amount", value)} />
            <SelectField label="Status" tip="A label for staff. Outstanding is worked out from invoices and payments, not from this status." value={form.status} options={INVOICE_STATUSES} error={errors.status} onChange={(value) => set("status", value)} />
          </div>
          <TextField label="Reference" placeholder="Reference" tip="Your reference for this invoice, such as a purchase order." value={form.reference} maxLength={100} error={errors.reference} onChange={(value) => set("reference", value)} />
          <TextAreaField label="Note" placeholder="Note" value={form.note} maxLength={2000} error={errors.note} onChange={(value) => set("note", value)} />
        </div>
      </EditorScreen>
      <ConfirmDialog
        open={confirmDelete}
        title="Delete invoice"
        message={`Delete ${form.invoiceNumber || "this invoice"}? Delete the payments on this invoice first.`}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={remove}
        onClose={() => setConfirmDelete(false)}
      />
    </>
  );
}
