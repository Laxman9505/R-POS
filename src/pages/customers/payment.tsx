import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { EditorScreen } from "../../components/catalogue/EditorScreen";
import { SelectField, TextAreaField, TextField } from "../../components/form-items";
import { ConfirmDialog, ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import {
  createCustomerPayment,
  deleteCustomerPayment,
  getCustomerPayment,
  listCustomerInvoices,
  updateCustomerPayment,
  type CustomerInvoice,
} from "../../services/customerApi";
import { PAYMENT_METHODS, buildPayment, emptyPayment, paymentFromRecord, revealFormError, type PaymentForm } from "./model";

export default function PaymentEditor() {
  const { accountId, paymentId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const backTo = `/customers/accounts/${accountId}?tab=payments`;
  const [form, setForm] = useState<PaymentForm>(emptyPayment());
  const [invoices, setInvoices] = useState<CustomerInvoice[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!accountId) {
      return;
    }
    let live = true;
    const invoicesPromise = listCustomerInvoices(accountId, { page: 1, pageSize: 100, searchKeywords: "", sort: "" });
    const paymentPromise = paymentId ? getCustomerPayment(accountId, paymentId) : Promise.resolve(null);
    Promise.all([invoicesPromise, paymentPromise])
      .then(([listed, record]) => {
        if (!live) {
          return;
        }
        setInvoices(listed.data);
        if (record) {
          setForm(paymentFromRecord(record));
        }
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
  }, [accountId, backTo, navigate, paymentId, toast]);

  function set<K extends keyof PaymentForm>(key: K, value: PaymentForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function submit() {
    if (!accountId) {
      return;
    }
    const built = buildPayment(form);
    setErrors(built.errors);
    if (Object.keys(built.errors).length > 0) {
      toast.error(Object.values(built.errors)[0]);
      revealFormError();
      return;
    }
    setSaving(true);
    const save = paymentId ? updateCustomerPayment(accountId, paymentId, built.request) : createCustomerPayment(accountId, built.request);
    save
      .then(() => {
        toast.success(paymentId ? "Payment updated." : "Payment saved.");
        navigate(backTo);
      })
      .catch((error) => {
        toast.error(readApiError(error));
        setSaving(false);
      });
  }

  async function remove() {
    if (!accountId || !paymentId) {
      return;
    }
    setDeleting(true);
    try {
      await deleteCustomerPayment(accountId, paymentId);
      toast.success("Payment deleted.");
      navigate(backTo);
    } catch (error) {
      toast.error(readApiError(error));
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  if (!ready) {
    return <ScreenLoader label="Loading payment" />;
  }

  return (
    <>
      <EditorScreen
        title={paymentId ? "Edit payment" : "Add payment"}
        backTo={backTo}
        backLabel="Payments"
        saving={saving}
        saveLabel="Save"
        onSubmit={submit}
        onDelete={paymentId ? () => setConfirmDelete(true) : undefined}
      >
        <div className="form">
          <div className="form-row">
            <TextField label="Payment date" type="date" value={form.paidOn} error={errors.paidOn} onChange={(value) => set("paidOn", value)} />
            <TextField label="Amount" placeholder="0.00" type="number" tip="Must be more than zero. It reduces what the account owes." value={form.amount} error={errors.amount} onChange={(value) => set("amount", value)} />
          </div>
          <div className="form-row">
            <SelectField label="Method" value={form.method} options={PAYMENT_METHODS} error={errors.method} onChange={(value) => set("method", value)} />
            <SelectField
              label="Invoice"
              tip="Optional. Tie this payment to one invoice on this account."
              value={form.customerInvoiceId}
              options={[{ value: "", label: "No invoice" }, ...invoices.map((item) => ({ value: item.id, label: `${item.invoiceNumber} · ${item.issuedOn}` }))]}
              error={errors.customerInvoiceId}
              onChange={(value) => set("customerInvoiceId", value)}
            />
          </div>
          <TextField label="Reference" placeholder="Receipt reference" value={form.reference} maxLength={100} tip="A receipt reference. The same reference can be used on more than one payment." error={errors.reference} onChange={(value) => set("reference", value)} />
          <TextAreaField label="Note" placeholder="Note" value={form.note} maxLength={2000} error={errors.note} onChange={(value) => set("note", value)} />
        </div>
      </EditorScreen>
      <ConfirmDialog
        open={confirmDelete}
        title="Delete payment"
        message="Delete this payment?"
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={remove}
        onClose={() => setConfirmDelete(false)}
      />
    </>
  );
}
