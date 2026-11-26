import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { HistoryPanel } from "../../components/catalogue/HistoryPanel";
import { Button, TextField } from "../../components/form-items";
import { ConfirmDialog, PageHeading, Panel, ScreenLoader, Sheet, useToast } from "../../components/ui";
import { FEATURE_MAP } from "../../constants/featureMap";
import { useFeatureAccess } from "../../hooks/useFeatureAccess";
import { readApiError } from "../../helpers/apiError";
import { getPriceChangeFormData, type PriceChangeFormData } from "../../services/formDataApi";
import { applyPriceChange, cancelPriceChange, deletePriceChange, getPriceChange, reversePriceChange, schedulePriceChange, type PriceChange } from "../../services/priceChangeApi";
import { isoFrom, moneyText } from "../inventory/model";
import { LABELS } from "../labels/model";
import { percentText, PRICE_CHANGES, STATUS_PILL, storePriceText } from "./model";

export default function PriceChangeCase() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const access = useFeatureAccess();
  const [data, setData] = useState<PriceChangeFormData | null>(null);
  const [change, setChange] = useState<PriceChange | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<"apply" | "cancel" | "reverse" | "delete" | null>(null);
  const [schedule, setSchedule] = useState<{ date: string; time: string } | null>(null);

  useEffect(() => {
    if (!id) {
      return;
    }
    let live = true;
    Promise.all([getPriceChangeFormData(), getPriceChange(id)])
      .then(([lookups, record]) => {
        if (live) {
          setData(lookups);
          setChange(record);
        }
      })
      .catch((error) => {
        if (live) {
          toast.error(readApiError(error));
          navigate(PRICE_CHANGES);
        }
      });
    return () => {
      live = false;
    };
  }, [id, navigate, toast]);

  if (!data || !change) {
    return <ScreenLoader label="Loading price change" />;
  }

  const record = change;
  const manage = data.canManage;
  const editable = record.status === "draft" || record.status === "scheduled";
  const canLabel = access.can(FEATURE_MAP.modules.labels);

  async function act(work: () => Promise<PriceChange>, message: (result: PriceChange) => string) {
    setConfirm(null);
    setBusy(true);
    try {
      const result = await work();
      setChange(result);
      toast.success(message(result));
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setConfirm(null);
    setBusy(true);
    try {
      await deletePriceChange(record.id);
      toast.success("Draft price change deleted.");
      navigate(PRICE_CHANGES);
    } catch (error) {
      toast.error(readApiError(error));
      setBusy(false);
    }
  }

  async function saveSchedule() {
    if (!schedule) {
      return;
    }
    const effectiveAt = isoFrom(schedule.date, schedule.time);
    if (!effectiveAt || new Date(effectiveAt) <= new Date()) {
      toast.error("Choose a time in the future, or apply the change now.");
      return;
    }
    setSchedule(null);
    await act(() => schedulePriceChange(record.id, effectiveAt), (result) => `${result.number} scheduled for ${new Date(effectiveAt).toLocaleString()}.`);
  }

  const restored = record.lines.filter((line) => line.restored).length;
  const withStorePrices = record.lines.filter((line) => line.storePrices > 0).length;
  const when =
    record.status === "applied" || record.status === "reversed"
      ? `Applied ${record.appliedAt ? new Date(record.appliedAt).toLocaleString() : ""}${record.appliedByName ? ` by ${record.appliedByName}` : ""}`
      : record.status === "scheduled" && record.effectiveAt
        ? `Applies ${new Date(record.effectiveAt).toLocaleString()}`
        : record.status === "cancelled"
          ? "Cancelled. Prices were not changed."
          : "Draft. Prices have not changed.";

  return (
    <>
      <PageHeading
        backTo={PRICE_CHANGES}
        backLabel="Bulk sales price change"
        title={`Price change ${record.number}`}
        context={`${record.reasonLabel} · ${record.rule}`}
        action={
          <>
            {canLabel && record.status === "applied" ? (
              <Button icon="print" variant="secondary" onClick={() => navigate(`${LABELS}?source=price_change&id=${record.id}`)}>
                Print labels
              </Button>
            ) : null}
            {manage && record.status === "draft" ? (
              <Button variant="secondary" disabled={busy} onClick={() => setConfirm("delete")}>
                Delete
              </Button>
            ) : null}
            {manage && record.status === "scheduled" ? (
              <Button variant="secondary" disabled={busy} onClick={() => setConfirm("cancel")}>
                Cancel schedule
              </Button>
            ) : null}
            {manage && editable ? (
              <>
                <Button variant="secondary" disabled={busy} onClick={() => navigate(`${PRICE_CHANGES}/${record.id}/edit`)}>
                  Edit
                </Button>
                <Button variant="secondary" disabled={busy} onClick={() => setSchedule({ date: "", time: "06:00" })}>
                  {record.status === "scheduled" ? "Reschedule" : "Schedule"}
                </Button>
                <Button variant="primary" loading={busy} onClick={() => setConfirm("apply")}>
                  Apply now
                </Button>
              </>
            ) : null}
            {manage && record.status === "applied" ? (
              <Button variant="secondary" loading={busy} onClick={() => setConfirm("reverse")}>
                Reverse
              </Button>
            ) : null}
          </>
        }
      />
      <div className="doc-case">
        <Panel title="Change" note={record.note || undefined} action={<span className={STATUS_PILL[record.status]}>{record.statusLabel}</span>}>
          <dl className="detail-list">
            <dt>Rule</dt>
            <dd>{record.rule}</dd>
            <dt>When</dt>
            <dd>{when}</dd>
            <dt>Products</dt>
            <dd>{`${record.lines.length} · total change ${record.impact >= 0 ? "+" : ""}${moneyText(record.impact)} across one of each`}</dd>
            {record.status === "reversed" ? (
              <>
                <dt>Reversed</dt>
                <dd>{`${record.reversedAt ? new Date(record.reversedAt).toLocaleString() : ""}${record.reversedByName ? ` by ${record.reversedByName}` : ""} · ${restored} of ${record.lines.length} prices restored`}</dd>
              </>
            ) : null}
            <dt>Created</dt>
            <dd>{`${new Date(record.createdAt).toLocaleString()}${record.createdByName ? ` by ${record.createdByName}` : ""}`}</dd>
          </dl>
        </Panel>
        <Panel title="Prices">
          <div className="table-wrap">
            <table className="record-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Before</th>
                  <th>After</th>
                  <th>Margin</th>
                  <th>Price now</th>
                </tr>
              </thead>
              <tbody>
                {record.lines.map((line) => (
                  <tr key={line.variantId} className="row-link" onClick={() => navigate(`/products/${line.productId}`)}>
                    <td>
                      <span className="cell-strong">{line.name}</span>
                      <span className="cell-sub">{`${line.sku}${line.isOverride ? " · typed price" : ""}${line.storePrices > 0 ? ` · ${storePriceText(line.storePrices)}` : ""}`}</span>
                    </td>
                    <td>{moneyText(line.priceBefore)}</td>
                    <td className="cell-strong">{moneyText(line.priceAfter)}</td>
                    <td>{`${percentText(line.marginBefore)} → ${percentText(line.marginAfter)}`}</td>
                    <td>
                      {moneyText(line.currentPrice)}
                      {record.status === "reversed" ? <span className="cell-sub">{line.restored ? "Restored" : "Kept: changed again since"}</span> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {withStorePrices > 0 ? (
            <p className="calc-line">{`${withStorePrices} of these products have their own price at some stores in Head office › Price books. This change does not touch those store prices.`}</p>
          ) : null}
          {editable ? <p className="calc-line">Before and after are worked out again from each price at the moment the change applies. Typed prices are kept as typed.</p> : null}
        </Panel>
        <HistoryPanel events={record.events} />
      </div>
      <ConfirmDialog
        open={confirm === "apply"}
        title="Apply price change"
        message={`Change ${record.lines.length} selling prices now? Labels may need reprinting.`}
        confirmLabel="Apply now"
        busy={busy}
        onConfirm={() => act(() => applyPriceChange(record.id), (result) => `${result.number} applied. ${result.lines.filter((line) => line.priceAfter !== line.priceBefore).length} prices changed.`)}
        onClose={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={confirm === "cancel"}
        title="Cancel scheduled change"
        message={`Cancel ${record.number}? Prices stay as they are.`}
        confirmLabel="Cancel schedule"
        busy={busy}
        onConfirm={() => act(() => cancelPriceChange(record.id), (result) => `${result.number} cancelled. Prices were not changed.`)}
        onClose={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={confirm === "reverse"}
        title="Reverse price change"
        message="Restore each price to what it was before this change? A price that has changed again since is kept."
        confirmLabel="Reverse"
        busy={busy}
        onConfirm={() => act(() => reversePriceChange(record.id), (result) => `${result.number} reversed. ${result.lines.filter((line) => line.restored).length} prices restored.`)}
        onClose={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={confirm === "delete"}
        title="Delete draft"
        message={`Delete ${record.number}? This cannot be undone.`}
        confirmLabel="Delete"
        busy={busy}
        onConfirm={remove}
        onClose={() => setConfirm(null)}
      />
      <Sheet
        open={schedule !== null}
        title="Schedule price change"
        description="The change applies by itself at this time, using each price as it is then."
        onClose={() => setSchedule(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setSchedule(null)}>
              Close
            </Button>
            <Button variant="primary" loading={busy} onClick={saveSchedule}>
              Schedule
            </Button>
          </>
        }
      >
        {schedule ? (
          <div className="form-row">
            <TextField label="Date" type="date" value={schedule.date} onChange={(date) => setSchedule({ ...schedule, date })} />
            <TextField label="Time" type="time" value={schedule.time} onChange={(time) => setSchedule({ ...schedule, time })} />
          </div>
        ) : null}
      </Sheet>
    </>
  );
}
