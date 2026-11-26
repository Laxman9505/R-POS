import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { HistoryPanel } from "../../components/catalogue/HistoryPanel";
import { Button, TextAreaField, TextField } from "../../components/form-items";
import { ConfirmDialog, PageHeading, Panel, ScreenLoader, Sheet, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { getPromotionFormData, type PromotionFormData } from "../../services/formDataApi";
import {
  activatePromotion,
  changePromotionStatus,
  deletePromotion,
  duplicatePromotion,
  getPromotion,
  setPromotionOptIn,
  updatePromotion,
  type Promotion,
  type PromotionStatusAction,
} from "../../services/promotionApi";
import { moneyText } from "../inventory/model";
import { buildPromotion, optionLabel, PROMOTIONS, promotionFromRecord, STATUS_PILL, weekdayText, whenText, type PromotionForm } from "./model";
import { TestBasket } from "./TestBasket";

const ROLE_TITLE: Record<string, string> = { qualify: "Qualifying items", reward: "Reward items", exclude: "Left out" };

export default function PromotionCase() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [data, setData] = useState<PromotionFormData | null>(null);
  const [promotion, setPromotion] = useState<Promotion | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<"delete" | "archive" | null>(null);
  const [running, setRunning] = useState<PromotionForm | null>(null);

  useEffect(() => {
    if (!id) {
      return;
    }
    let live = true;
    Promise.all([getPromotionFormData(), getPromotion(id)])
      .then(([lookups, record]) => {
        if (live) {
          setData(lookups);
          setPromotion(record);
        }
      })
      .catch((error) => {
        if (live) {
          toast.error(readApiError(error));
          navigate(PROMOTIONS);
        }
      });
    return () => {
      live = false;
    };
  }, [id, navigate, toast]);

  if (!data || !promotion) {
    return <ScreenLoader label="Loading offer" />;
  }

  const record = promotion;
  const lookups = data;
  const manage = lookups.canManage;

  async function act(work: () => Promise<Promotion | void>, message: string) {
    setBusy(true);
    try {
      const next = await work();
      setPromotion(next || (await getPromotion(record.id)));
      toast.success(message);
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setBusy(false);
    }
  }

  async function status(action: PromotionStatusAction, message: string) {
    setConfirm(null);
    await act(async () => {
      await changePromotionStatus([record.id], action);
    }, message);
  }

  async function copy() {
    setBusy(true);
    try {
      const created = await duplicatePromotion(record.id);
      toast.success(`${created.number} created as a draft copy.`);
      navigate(`${PROMOTIONS}/${created.id}/edit`);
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
      await deletePromotion(record.id);
      toast.success("Draft offer deleted.");
      navigate(PROMOTIONS);
    } catch (error) {
      toast.error(readApiError(error));
      setBusy(false);
    }
  }

  async function saveRunning() {
    if (!running) {
      return;
    }
    const built = buildPromotion(running);
    const first = Object.values(built.errors)[0];
    if (first) {
      toast.error(first);
      return;
    }
    setRunning(null);
    await act(() => updatePromotion(record.id, built.request), "Offer changes saved.");
  }

  const placeText =
    record.locationScope === "selected"
      ? record.places.map((place) => (place.isGroup ? `${place.name} (group)` : place.name)).join(", ")
      : optionLabel(lookups.locationScopes, record.locationScope);
  const audienceText =
    record.audience === "groups"
      ? record.customerGroupRows.map((row) => row.name).join(", ")
      : record.audience === "customers"
        ? record.customerRows.map((row) => row.name).join(", ")
        : "Everyone";
  const limits = [
    record.maxUses ? `${record.maxUses} uses in total` : null,
    record.maxPerOrder ? `${record.maxPerOrder} per order` : null,
    record.oncePerCustomer ? "once per customer" : null,
    record.budget ? `budget ${moneyText(record.budget)}` : null,
    record.minimumMarginPercent ? `keeps at least ${record.minimumMarginPercent}% margin` : null,
  ].filter(Boolean);
  const combines = record.class === "product" ? record.combinesWithOrder : record.combinesWithProduct;

  return (
    <>
      <PageHeading
        backTo={PROMOTIONS}
        backLabel="Promotions"
        title={record.name}
        context={`${record.number} · ${record.typeLabel}`}
        action={
          manage ? (
            <>
              {record.status === "draft" ? (
                <Button variant="secondary" disabled={busy} onClick={() => setConfirm("delete")}>
                  Delete
                </Button>
              ) : null}
              {record.status !== "draft" && record.status !== "archived" ? (
                <Button variant="secondary" disabled={busy} onClick={() => setConfirm("archive")}>
                  Archive
                </Button>
              ) : null}
              <Button variant="secondary" disabled={busy} onClick={copy}>
                Copy
              </Button>
              {record.status === "draft" || record.status === "paused" ? (
                <Button variant="secondary" disabled={busy} onClick={() => navigate(`${PROMOTIONS}/${record.id}/edit`)}>
                  Edit
                </Button>
              ) : null}
              {record.status === "active" ? (
                <>
                  <Button variant="secondary" disabled={busy} onClick={() => setRunning(promotionFromRecord(record))}>
                    Change dates & limits
                  </Button>
                  <Button variant="secondary" loading={busy} onClick={() => status("pause", `${record.name} is paused.`)}>
                    Pause
                  </Button>
                </>
              ) : null}
              {record.status === "paused" ? (
                <Button variant="primary" loading={busy} onClick={() => status("resume", `${record.name} is back on.`)}>
                  Resume
                </Button>
              ) : null}
              {record.status === "draft" ? (
                <Button variant="primary" loading={busy} disabled={record.problems.length > 0} onClick={() => act(() => activatePromotion(record.id), `${record.name} is on.`)}>
                  Start offer
                </Button>
              ) : null}
            </>
          ) : null
        }
      />
      <div className="doc-case">
        <Panel title="Offer" note={record.customerMessage || undefined} action={<span className={STATUS_PILL[record.displayStatus]}>{record.statusLabel}</span>}>
          <dl className="detail-list">
            <dt>Reward</dt>
            <dd>{record.summary}</dd>
            <dt>How it applies</dt>
            <dd>{record.method === "code" ? `With the code ${record.code}` : "Automatically"}</dd>
            {record.requirement !== "none" ? (
              <>
                <dt>Minimum purchase</dt>
                <dd>{record.requirement === "spend" ? `Spend ${moneyText(record.minimumSpend || 0)}` : `Buy ${record.minimumQuantity} items`}</dd>
              </>
            ) : null}
            <dt>Customers</dt>
            <dd>{audienceText || "None chosen"}</dd>
            <dt>Channel</dt>
            <dd>{record.channelName || "All channels"}</dd>
            <dt>Stores</dt>
            <dd>{placeText || "None chosen"}</dd>
            {record.locationScope !== "company" && lookups.locations.some((location) => location.ownership === "franchise") ? (
              <>
                <dt>Franchise stores</dt>
                <dd>
                  {optionLabel(lookups.participations, record.franchiseParticipation)} · {optionLabel(lookups.fundings, record.funding)}
                  {record.funding === "split" && record.headOfficeSharePercent != null ? ` (head office ${record.headOfficeSharePercent}%)` : ""}
                </dd>
              </>
            ) : null}
            <dt>When</dt>
            <dd>
              {whenText(record)} · {weekdayText(record.weekdays, lookups.weekdays)}
              {record.dailyStart ? ` · ${record.dailyStart}–${record.dailyEnd}` : ""}
            </dd>
            <dt>Limits</dt>
            <dd>{limits.length ? limits.join(", ") : "No limits"}</dd>
            <dt>Combining</dt>
            <dd>{combines ? `Can combine with ${record.class === "product" ? "an order" : "a product"} discount` : "Does not combine"}</dd>
          </dl>
          {record.status === "draft" && record.problems.length > 0 ? (
            <ul className="offer-problems">
              {record.problems.map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          ) : null}
        </Panel>
        {record.targetRows.length > 0 ? (
          <Panel title="Items">
            <div className="table-wrap">
              <table className="record-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Used as</th>
                    {record.type === "bundle_price" ? <th>Quantity</th> : null}
                  </tr>
                </thead>
                <tbody>
                  {record.targetRows.map((row) => (
                    <tr key={`${row.role}-${row.kind}-${row.targetId}`}>
                      <td>
                        <span className="cell-strong">{row.name}</span>
                        <span className="cell-sub">{row.detail}</span>
                      </td>
                      <td>{ROLE_TITLE[row.role]}</td>
                      {record.type === "bundle_price" ? <td>{row.quantity ?? 1}</td> : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        ) : null}
        {record.optIns.length > 0 ? (
          <Panel title="Franchise stores that joined" note="This offer is opt-in. It only applies at franchise stores that joined.">
            <div className="table-wrap">
              <table className="record-table">
                <thead>
                  <tr>
                    <th>Store</th>
                    <th>Status</th>
                    {manage ? <th aria-label="Action" /> : null}
                  </tr>
                </thead>
                <tbody>
                  {record.optIns.map((row) => (
                    <tr key={row.locationId}>
                      <td>{row.locationName}</td>
                      <td>
                        <span className={row.joined ? "pill" : "pill pill-off"}>{row.joined ? "Joined" : "Not joined"}</span>
                        {row.joined && row.joinedAt ? <span className="cell-sub">{`${new Date(row.joinedAt).toLocaleDateString()}${row.joinedByName ? ` by ${row.joinedByName}` : ""}`}</span> : null}
                      </td>
                      {manage ? (
                        <td>
                          <button
                            type="button"
                            className="text-btn"
                            disabled={busy || record.status === "archived"}
                            onClick={() => act(() => setPromotionOptIn(record.id, row.locationId, !row.joined), row.joined ? `${row.locationName} left the offer.` : `${row.locationName} joined the offer.`)}
                          >
                            {row.joined ? "Leave" : "Join"}
                          </button>
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        ) : null}
        {record.status !== "archived" ? <TestBasket data={lookups} promotionId={record.id} /> : null}
        <HistoryPanel events={record.events} />
      </div>
      <ConfirmDialog
        open={confirm === "delete"}
        title="Delete draft offer"
        message={`Delete ${record.name}? This cannot be undone.`}
        confirmLabel="Delete"
        busy={busy}
        onConfirm={remove}
        onClose={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={confirm === "archive"}
        title="Archive offer"
        message={`Archive ${record.name}? It stops applying and cannot be changed again. You can still copy it.`}
        confirmLabel="Archive"
        busy={busy}
        onConfirm={() => status("archive", `${record.name} is archived.`)}
        onClose={() => setConfirm(null)}
      />
      <Sheet
        open={running !== null}
        title="Change a running offer"
        description="While an offer is on, only its name, end, limits and message can change. Pause it to change anything else."
        onClose={() => setRunning(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setRunning(null)}>
              Cancel
            </Button>
            <Button variant="primary" loading={busy} onClick={saveRunning}>
              Save changes
            </Button>
          </>
        }
      >
        {running ? (
          <div className="form">
            <TextField label="Offer name" value={running.name} maxLength={150} onChange={(name) => setRunning({ ...running, name })} />
            <div className="form-row">
              <TextField label="Ends (optional)" type="date" value={running.endDate} onChange={(endDate) => setRunning({ ...running, endDate })} />
              <TextField label="End time" type="time" value={running.endTime} onChange={(endTime) => setRunning({ ...running, endTime })} />
            </div>
            <div className="form-row">
              <TextField label="Total uses (empty = unlimited)" type="number" value={running.maxUses} onChange={(maxUses) => setRunning({ ...running, maxUses })} />
              <TextField label="Times per order (empty = unlimited)" type="number" value={running.maxPerOrder} onChange={(maxPerOrder) => setRunning({ ...running, maxPerOrder })} />
            </div>
            <TextField label="Budget (empty = no budget)" type="number" value={running.budget} onChange={(budget) => setRunning({ ...running, budget })} />
            <TextAreaField label="Message to customers (optional)" value={running.customerMessage} onChange={(customerMessage) => setRunning({ ...running, customerMessage })} />
          </div>
        ) : null}
      </Sheet>
    </>
  );
}
