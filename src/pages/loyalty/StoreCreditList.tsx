import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CustomerSearch } from "../../components/catalogue/CustomerSearch";
import { ListToolbar } from "../../components/catalogue/ListToolbar";
import { Pagination } from "../../components/catalogue/Pagination";
import { Button, SelectField, TextAreaField, TextField } from "../../components/form-items";
import { MetricCard, Sheet, TableLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { usePagedList } from "../../hooks/usePagedList";
import type { LoyaltyFormData } from "../../services/formDataApi";
import type { ListFilter } from "../../services/listApi";
import { exportStoreCredits, getStoreCreditSummary, issueStoreCredit, listStoreCredits, type StoreCredit, type StoreCreditSummary } from "../../services/storeCreditApi";
import { moneyText } from "../inventory/model";
import { CREDIT_PILL, dayText, STORE_CREDIT } from "./model";

export function StoreCreditList({ data }: { data: LoyaltyFormData }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [summary, setSummary] = useState<StoreCreditSummary | null>(null);
  const [status, setStatus] = useState("");
  const [issuing, setIssuing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const load = useCallback((filter: ListFilter) => listStoreCredits({ ...filter, status }), [status]);
  const list = usePagedList(load);

  useEffect(() => {
    getStoreCreditSummary()
      .then(setSummary)
      .catch((error) => toast.error(readApiError(error)));
  }, [toast]);

  async function download() {
    setExporting(true);
    try {
      await exportStoreCredits({ page: 1, pageSize: list.pageSize, searchKeywords: list.search, sort: "", status });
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
          <MetricCard label="Available to customers" value={moneyText(summary?.available ?? 0)} detail={`${summary?.customers ?? 0} customers with credit`} />
          <MetricCard label="Total issued" value={moneyText(summary?.issued ?? 0)} detail="Every credit ever issued" />
          <MetricCard label="Spent" value={moneyText(summary?.redeemed ?? 0)} detail="At the till and online" />
          <MetricCard label="Recovery to review" value={moneyText(summary?.recoveryDue ?? 0)} detail="Reversed rewards already spent" />
        </section>
      </div>
      <ListToolbar
        value={list.search}
        placeholder="Search customer, phone, credit number or reference"
        onChange={list.setSearch}
        action={
          <>
            <Button icon="export" variant="secondary" loading={exporting} onClick={download}>
              Export
            </Button>
            {data.canIssueCredit ? (
              <Button icon="add" variant="primary" onClick={() => setIssuing(true)}>
                Issue credit
              </Button>
            ) : null}
          </>
        }
      />
      <div className="filter-row">
        <SelectField
          label="Status"
          value={status}
          options={[{ value: "", label: "All statuses" }, ...data.storeCreditStatuses]}
          onChange={(value) => {
            setStatus(value);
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
                <th>Customer</th>
                <th>Credit</th>
                <th>Available</th>
                <th>Issued / spent</th>
                <th>Expires</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {list.result.data.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={6}>
                    {!list.ready ? "Loading store credit" : list.search || status ? "No store credit matches. Change the filters." : "No store credit issued yet."}
                  </td>
                </tr>
              ) : (
                list.result.data.map((credit) => (
                  <tr key={credit.id} className="row-link" onClick={() => navigate(`${STORE_CREDIT}/${credit.id}`)}>
                    <td>
                      <span className="cell-strong">{credit.customerName}</span>
                      {credit.customerContact ? <span className="cell-sub">{credit.customerContact}</span> : null}
                    </td>
                    <td>
                      {credit.number}
                      <span className="cell-sub">{[credit.reasonLabel, credit.reference].filter(Boolean).join(" · ")}</span>
                    </td>
                    <td className="cell-strong">{moneyText(credit.balance)}</td>
                    <td>{`${moneyText(credit.issuedAmount)} / ${moneyText(credit.used)}`}</td>
                    <td>{dayText(credit.expiresOn)}</td>
                    <td>
                      <span className={CREDIT_PILL[credit.status]}>{credit.statusLabel}</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination list={list} />
      </div>
      <IssueCreditSheet data={data} open={issuing} onClose={() => setIssuing(false)} onDone={(credit) => navigate(`${STORE_CREDIT}/${credit.id}`)} />
    </>
  );
}

type IssueProps = {
  data: LoyaltyFormData;
  open: boolean;
  customer?: { id: string; name: string } | null;
  onClose: () => void;
  onDone: (credit: StoreCredit) => void;
};

export function IssueCreditSheet({ data, open, customer: fixed, onClose, onDone }: IssueProps) {
  const toast = useToast();
  const [customer, setCustomer] = useState<{ id: string; name: string } | null>(fixed ?? null);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [expiry, setExpiry] = useState(String(data.settings.storeCreditExpiryMonths));
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [locationId, setLocationId] = useState("");
  const [busy, setBusy] = useState(false);
  const chosen = fixed ?? customer;

  async function save() {
    const value = Number(amount);
    if (!chosen) {
      toast.error("Choose an identified customer.");
      return;
    }
    if (!(value > 0) || value > data.settings.storeCreditMax) {
      toast.error(`Enter an amount from $0.01 to ${moneyText(data.settings.storeCreditMax)}.`);
      return;
    }
    if (!reason) {
      toast.error("Choose a reason.");
      return;
    }
    setBusy(true);
    try {
      const credit = await issueStoreCredit({
        customerId: chosen.id,
        amount: value,
        reason,
        reference: reference.trim() || null,
        note: note.trim() || null,
        expiryMonths: Number(expiry),
        locationId: locationId || null,
      });
      toast.success(`${moneyText(credit.issuedAmount)} credit issued to ${credit.customerName}.`);
      setAmount("");
      setReference("");
      setNote("");
      onDone(credit);
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet
      open={open}
      title="Issue store credit"
      description="Credit is saved to the customer's shared balance for the till and online."
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button variant="primary" loading={busy} onClick={save}>
            Issue credit
          </Button>
        </>
      }
    >
      <div className="form">
        {chosen ? (
          <p className="calc-line">
            {chosen.name}
            {!fixed ? (
              <>
                {" "}
                <button type="button" className="text-btn" onClick={() => setCustomer(null)}>
                  Change
                </button>
              </>
            ) : null}
          </p>
        ) : (
          <CustomerSearch label="Customer" onPick={(hit) => setCustomer({ id: hit.id, name: hit.displayName })} />
        )}
        <div className="form-row">
          <TextField label="Amount" type="number" inputMode="decimal" value={amount} hint={`Up to ${moneyText(data.settings.storeCreditMax)}`} onChange={setAmount} />
          <SelectField label="Reason" value={reason} placeholder="Choose…" options={data.storeCreditReasons} onChange={setReason} />
        </div>
        <div className="form-row">
          <SelectField label="Expiry" value={expiry} options={data.storeCreditExpiries} onChange={setExpiry} />
          <SelectField
            label="Store"
            value={locationId}
            options={[{ value: "", label: "Head office" }, ...data.locations.map((location) => ({ value: location.id, label: location.name }))]}
            onChange={setLocationId}
          />
        </div>
        <TextField label="Reference" value={reference} maxLength={100} placeholder="Invoice, return or approval" onChange={setReference} />
        <TextAreaField label="Note" rows={2} value={note} maxLength={500} hint="Optional." onChange={setNote} />
      </div>
    </Sheet>
  );
}
