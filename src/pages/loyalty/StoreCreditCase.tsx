import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button, SelectField, TextAreaField, TextField } from "../../components/form-items";
import { PageHeading, Panel, ScreenLoader, Sheet, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { getLoyaltyFormData, type LoyaltyFormData } from "../../services/formDataApi";
import { adjustStoreCredit, cancelStoreCredit, changeStoreCreditExpiry, getStoreCredit, type StoreCredit } from "../../services/storeCreditApi";
import { moneyText } from "../inventory/model";
import { CREDIT_PILL, dayText, stampText, STORE_CREDIT } from "./model";

type Action = "adjust" | "expiry" | "cancel";

const COPY: Record<Action, { title: string; description: string; save: string }> = {
  adjust: { title: "Adjust balance", description: "Correct this credit's balance. The reason is kept in the history.", save: "Adjust" },
  expiry: { title: "Change expiry", description: "Set a new expiry date, or none.", save: "Save expiry" },
  cancel: { title: "Cancel credit", description: "The remaining balance is voided and kept on record. This cannot be undone.", save: "Cancel credit" },
};

export default function StoreCreditCase() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [data, setData] = useState<LoyaltyFormData | null>(null);
  const [credit, setCredit] = useState<StoreCredit | null>(null);
  const [action, setAction] = useState<Action | null>(null);
  const [fields, setFields] = useState({ direction: "up", amount: "", reason: "", note: "", expiresOn: "", noExpiry: "no" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) {
      return;
    }
    let live = true;
    Promise.all([getLoyaltyFormData(), getStoreCredit(id)])
      .then(([lookups, record]) => {
        if (live) {
          setData(lookups);
          setCredit(record);
        }
      })
      .catch((error) => {
        if (live) {
          toast.error(readApiError(error));
          navigate(STORE_CREDIT);
        }
      });
    return () => {
      live = false;
    };
  }, [id, navigate, toast]);

  if (!data || !credit) {
    return <ScreenLoader label="Loading store credit" />;
  }

  const record = credit;
  const live = record.storedStatus === "active";
  const set = (key: keyof typeof fields, value: string) => setFields({ ...fields, [key]: value });

  function open(next: Action) {
    setFields({ direction: "up", amount: "", reason: "", note: "", expiresOn: record.expiresOn ?? "", noExpiry: record.expiresOn ? "no" : "yes" });
    setAction(next);
  }

  async function save() {
    if (!action) {
      return;
    }
    if (!fields.reason.trim()) {
      toast.error("Enter a reason.");
      return;
    }
    if (action === "adjust" && !(Number(fields.amount) > 0)) {
      toast.error("Enter the amount to adjust by.");
      return;
    }
    if (action === "expiry" && fields.noExpiry === "no" && !fields.expiresOn) {
      toast.error("Choose a date, or no expiry.");
      return;
    }
    setBusy(true);
    try {
      const result =
        action === "adjust"
          ? await adjustStoreCredit(record.id, { direction: fields.direction, amount: Number(fields.amount), reason: fields.reason.trim(), note: fields.note.trim() || null })
          : action === "expiry"
            ? await changeStoreCreditExpiry(record.id, { expiresOn: fields.noExpiry === "yes" ? null : fields.expiresOn, reason: fields.reason.trim() })
            : await cancelStoreCredit(record.id, fields.reason.trim());
      setCredit(result);
      setAction(null);
      toast.success(action === "cancel" ? `${result.number} cancelled.` : `${result.number} updated.`);
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeading backTo={STORE_CREDIT} backLabel="Store credit" title={`Store credit ${record.number}`} context={record.customerName} />
      <div className="doc-case">
        <Panel title="Credit" action={<span className={CREDIT_PILL[record.status]}>{record.statusLabel}</span>}>
          <dl className="detail-list">
            <dt>Customer</dt>
            <dd>{[record.customerName, record.customerContact].filter(Boolean).join(" · ")}</dd>
            <dt>Available</dt>
            <dd className="cell-strong">{moneyText(record.balance)}</dd>
            <dt>Issued / spent</dt>
            <dd>{`${moneyText(record.issuedAmount)} / ${moneyText(record.used)}`}</dd>
            <dt>Expires</dt>
            <dd>{dayText(record.expiresOn)}</dd>
            <dt>Reason</dt>
            <dd>{[record.reasonLabel, record.reference].filter(Boolean).join(" · ")}</dd>
            <dt>Issued</dt>
            <dd>{`${stampText(record.createdAt)}${record.createdByName ? ` by ${record.createdByName}` : ""}${record.issuedLocationName ? ` · ${record.issuedLocationName}` : ""}`}</dd>
            <dt>Customer's total credit</dt>
            <dd>{moneyText(record.customerAvailable)}</dd>
          </dl>
          {record.note ? <p className="calc-line">{record.note}</p> : null}
          {record.recoveryDue > 0 ? <p className="notice-row is-bad">{`${moneyText(record.recoveryDue)} of a reversed reward was already spent. A manager must review recovery; no money has been collected.`}</p> : null}
          {data.canIssueCredit && live ? (
            <div className="chip-row">
              <Button variant="secondary" onClick={() => open("adjust")}>
                Adjust balance
              </Button>
              <Button variant="secondary" onClick={() => open("expiry")}>
                Change expiry
              </Button>
              <Button variant="ghost" onClick={() => open("cancel")}>
                Cancel credit
              </Button>
            </div>
          ) : null}
        </Panel>
        <Panel title="History" note="Every change to this credit, newest first.">
          <div className="table-wrap">
            <table className="record-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>What</th>
                  <th>Amount</th>
                  <th>Balance</th>
                  <th>By</th>
                </tr>
              </thead>
              <tbody>
                {record.activities.map((activity) => (
                  <tr key={activity.id}>
                    <td>{stampText(activity.at)}</td>
                    <td>
                      <span className="cell-strong">{activity.typeLabel}</span>
                      <span className="cell-sub">{[activity.reference ? `Sale ${activity.reference}` : null, activity.reason, activity.note].filter(Boolean).join(" · ")}</span>
                    </td>
                    <td>{activity.amount === 0 ? "—" : `${activity.amount > 0 ? "+" : ""}${moneyText(activity.amount)}`}</td>
                    <td>{moneyText(activity.balanceAfter)}</td>
                    <td>
                      {activity.userName ?? "—"}
                      {activity.locationName ? <span className="cell-sub">{activity.locationName}</span> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
      {action ? (
        <Sheet
          open
          title={COPY[action].title}
          description={`${record.number} · ${moneyText(record.balance)} available. ${COPY[action].description}`}
          onClose={() => setAction(null)}
          footer={
            <>
              <Button variant="secondary" onClick={() => setAction(null)}>
                Close
              </Button>
              <Button variant="primary" loading={busy} onClick={save}>
                {COPY[action].save}
              </Button>
            </>
          }
        >
          <div className="form">
            {action === "adjust" ? (
              <div className="form-row">
                <SelectField
                  label="Change"
                  value={fields.direction}
                  options={[
                    { value: "up", label: "Increase balance" },
                    { value: "down", label: "Reduce balance" },
                  ]}
                  onChange={(value) => set("direction", value)}
                />
                <TextField label="Amount" type="number" inputMode="decimal" value={fields.amount} onChange={(value) => set("amount", value)} />
              </div>
            ) : null}
            {action === "expiry" ? (
              <div className="form-row">
                <SelectField
                  label="Expiry"
                  value={fields.noExpiry}
                  options={[
                    { value: "no", label: "On a date" },
                    { value: "yes", label: "No expiry" },
                  ]}
                  onChange={(value) => set("noExpiry", value)}
                />
                {fields.noExpiry === "no" ? <TextField label="Expires on" type="date" value={fields.expiresOn} onChange={(value) => set("expiresOn", value)} /> : null}
              </div>
            ) : null}
            <TextField label="Reason" value={fields.reason} maxLength={200} onChange={(value) => set("reason", value)} />
            {action === "adjust" ? <TextAreaField label="Note" rows={2} value={fields.note} maxLength={500} hint="Optional." onChange={(value) => set("note", value)} /> : null}
          </div>
        </Sheet>
      ) : null}
    </>
  );
}
