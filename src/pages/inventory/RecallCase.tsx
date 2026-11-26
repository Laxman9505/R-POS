import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button, CheckboxField, SelectField, TextAreaField, TextField } from "../../components/form-items";
import { MetricCard, PageHeading, Panel, Sheet, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import type { RecallFormData } from "../../services/formDataApi";
import { closeRecall, recallStockAction, reopenRecall, type Recall, type RecallClose, type RecallStock } from "../../services/recallApi";
import { CLOSE_CHECKS, moneyText, optionLabel, plural, quantityText, RECALL_STATUS } from "./model";

type ActionDraft = { row: RecallStock; action: string; quantity: string; note: string };

const BLANK_CLOSE: RecallClose = { stockAccounted: false, customersResolved: false, supplierRecovered: false, authorityClosed: false, keepBlock: true, closeoutNote: "" };

export function RecallCase({ recall, data, onChange }: { recall: Recall; data: RecallFormData; onChange: (recall: Recall) => void }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [action, setAction] = useState<ActionDraft | null>(null);
  const [closing, setClosing] = useState<RecallClose | null>(null);
  const [reopening, setReopening] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const status = RECALL_STATUS[recall.status];
  const totals = recall.totals;
  const closeReady = closing && CLOSE_CHECKS.every((check) => closing[check.key]) && closing.closeoutNote.trim().length >= 10;

  async function run(work: () => Promise<Recall>, message: (result: Recall) => string) {
    setBusy(true);
    try {
      const result = await work();
      onChange(result);
      toast.success(message(result));
      return true;
    } catch (error) {
      toast.error(readApiError(error));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function submitAction() {
    if (!action) {
      return;
    }
    const quantity = Number(action.quantity);
    if (!action.quantity.trim() || Number.isNaN(quantity) || quantity <= 0) {
      toast.error("Quantity must be greater than zero.");
      return;
    }
    const done = await run(
      () =>
        recallStockAction(recall.id, {
          locationId: action.row.locationId,
          variantId: action.row.variantId,
          batchId: action.row.batchId,
          areaId: action.row.areaId,
          action: action.action,
          quantity,
          note: action.note.trim() || null,
        }),
      () => `${quantityText(quantity)} ${action.row.sku} recorded as ${optionLabel(data.stockActions, action.action).toLowerCase()}.`,
    );
    if (done) {
      setAction(null);
    }
  }

  async function submitClose() {
    if (!closing) {
      return;
    }
    const done = await run(
      () => closeRecall(recall.id, { ...closing, closeoutNote: closing.closeoutNote.trim() }),
      (result) => (result.keepBlock ? "Recall closed. The sales block remains active." : "Recall closed and released with approval."),
    );
    if (done) {
      setClosing(null);
    }
  }

  async function submitReopen() {
    if (reopening === null) {
      return;
    }
    if (!reopening.trim()) {
      toast.error("Say why the recall is reopened.");
      return;
    }
    const done = await run(
      () => reopenRecall(recall.id, reopening.trim()),
      () => "Recall reopened. Sales remain blocked while follow-up work continues.",
    );
    if (done) {
      setReopening(null);
    }
  }

  const scope =
    recall.scope === "selected" ? recall.targets.map((target) => (target.isGroup ? `${target.name} (group)` : target.name)).join(", ") : optionLabel(data.scopes, recall.scope);

  return (
    <>
      <PageHeading
        backTo="/inventory/recalls"
        backLabel="Recalls"
        title={`${recall.number} · ${recall.name}`}
        context={[recall.supplierName, recall.reference, optionLabel(data.levels, recall.level)].filter(Boolean).join(" · ")}
        action={
          <>
            {recall.stock.some((row) => row.quarantine > 0) ? (
              <Button variant="secondary" onClick={() => navigate(`/suppliers/credits/new?recallId=${recall.id}`)}>
                Create supplier credit note
              </Button>
            ) : null}
            {recall.canApprove ? (
              recall.status === "active" ? (
                <Button variant="primary" onClick={() => setClosing({ ...BLANK_CLOSE, stockAccounted: totals.unsecuredUnits === 0 })}>
                  Close recall
                </Button>
              ) : (
                <Button variant="secondary" onClick={() => setReopening("")}>
                  Reopen recall
                </Button>
              )
            ) : null}
          </>
        }
      />
      <div className="recall-case">
        <p className="calc-line">
          <span className={status.className}>{status.label}</span>{" "}
          {recall.blocksSale
            ? "Sales of these products and batches are blocked. Their stock cannot be made sellable."
            : "Released with approval. The products and batches can be sold again."}
          {recall.status === "active" && !recall.canApprove ? " Only an owner or a role with Close and reopen recalls can close it." : ""}
        </p>
        <section className="metric-grid">
          <MetricCard
            label="Affected"
            value={`${plural(recall.lines.length, "product", "products")} · ${plural(totals.affectedUnits, "unit", "units")}`}
            detail={`${moneyText(totals.valueExTax)} at cost, ${plural(totals.locationCount, "location", "locations")}`}
          />
          <MetricCard
            label="In quarantine"
            value={`${plural(totals.securedUnits, "unit", "units")} secured`}
            detail={totals.unsecuredUnits ? `${quantityText(totals.unsecuredUnits)} still sellable or damaged` : "Nothing left on sale"}
          />
          <MetricCard label="Recovery" value={plural(totals.recoveredUnits, "unit", "units")} detail="Returned to supplier or destroyed" />
          <MetricCard label="Sales control" value={recall.blocksSale ? "Block active" : "Released"} detail="Stock, till and online" />
        </section>

        <Panel title="Stock by location" note="Recalled stock at every location in scope. Record what happens to quarantined stock here, so the recall keeps the evidence.">
          <div className="table-wrap">
            <table className="record-table">
              <thead>
                <tr>
                  <th>Location</th>
                  <th>Product</th>
                  <th>Batch</th>
                  <th>Quarantine</th>
                  <th>Not secured</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {recall.stock.length === 0 ? (
                  <tr>
                    <td className="empty-cell" colSpan={6}>
                      No recalled stock is left at any location in scope.
                    </td>
                  </tr>
                ) : (
                  recall.stock.map((row) => (
                    <tr key={`${row.locationId}-${row.variantId}-${row.batchId || "none"}-${row.areaId || "none"}`}>
                      <td>
                        {row.locationName}
                        {row.areaName ? <span className="cell-sub">{row.areaName}</span> : null}
                      </td>
                      <td>
                        <span className="cell-strong">{row.sku}</span>
                        <span className="cell-sub">{row.productName}</span>
                      </td>
                      <td>{row.lotCode || "No batch"}</td>
                      <td>{quantityText(row.quarantine)}</td>
                      <td>
                        {quantityText(row.sellable + row.damaged)}
                        {row.damaged ? <span className="cell-sub">{quantityText(row.damaged)} damaged</span> : null}
                      </td>
                      <td>
                        {recall.blocksSale && row.quarantine > 0 ? (
                          <span className="dist-cell">
                            {data.stockActions.map((option) => (
                              <button
                                key={option.value}
                                type="button"
                                className="text-btn"
                                onClick={() => setAction({ row, action: option.value, quantity: String(row.quarantine), note: "" })}
                              >
                                {option.label}
                              </button>
                            ))}
                          </span>
                        ) : null}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel title="Recall details">
          <dl className="detail-list">
            <dt>Reason</dt>
            <dd>{optionLabel(data.reasons, recall.reason)}</dd>
            <dt>Scope</dt>
            <dd>{scope}</dd>
            <dt>Products</dt>
            <dd>
              {recall.lines.map((line) => (
                <span key={line.id} className="cell-sub">
                  <Link to={`/products/${line.productId}/skus/${line.variantId}`}>{line.sku}</Link> · {line.productName} · {line.lotCode ? `batch ${line.lotCode}` : "all stock"}
                </span>
              ))}
            </dd>
            <dt>Customer resolution</dt>
            <dd>{optionLabel(data.customerResolutions, recall.customerResolution)}</dd>
            <dt>Recall owner</dt>
            <dd>{optionLabel(data.owners, recall.owner)}</dd>
            <dt>Supplier recovery</dt>
            <dd>{optionLabel(data.supplierRecoveries, recall.supplierRecovery)}</dd>
            {recall.notes ? (
              <>
                <dt>Notes</dt>
                <dd>{recall.notes}</dd>
              </>
            ) : null}
            <dt>Activated</dt>
            <dd>{recall.activatedAt ? `${new Date(recall.activatedAt).toLocaleString()}${recall.activatedByName ? ` by ${recall.activatedByName}` : ""}` : "—"}</dd>
            {recall.status === "closed" ? (
              <>
                <dt>Closed</dt>
                <dd>
                  {recall.closedAt ? new Date(recall.closedAt).toLocaleString() : ""}
                  {recall.closedByName ? ` by ${recall.closedByName}` : ""}. {recall.closeoutNote}
                </dd>
              </>
            ) : null}
          </dl>
        </Panel>

        <Panel title="Recall history" note="Every step is kept, including who did it.">
          <div className="table-wrap">
            <table className="record-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>What happened</th>
                  <th>Where</th>
                  <th>Quantity</th>
                </tr>
              </thead>
              <tbody>
                {recall.events.map((event) => (
                  <tr key={event.id}>
                    <td>
                      {new Date(event.createdAt).toLocaleString()}
                      {event.createdByName ? <span className="cell-sub">{event.createdByName}</span> : null}
                    </td>
                    <td>
                      <span className="cell-strong">{event.label}</span>
                      {event.detail ? <span className="cell-sub">{event.detail}</span> : null}
                    </td>
                    <td>
                      {event.locationName || "—"}
                      {event.sku ? <span className="cell-sub">{[event.sku, event.lotCode].filter(Boolean).join(" · ")}</span> : null}
                    </td>
                    <td>{event.quantity == null ? "—" : quantityText(event.quantity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="calc-line">
            Stock movements for this recall are in <Link to="/inventory/movements">Inventory › Stock history</Link> under {recall.number}.
          </p>
        </Panel>
      </div>

      <Sheet
        open={Boolean(action)}
        title={action ? `${optionLabel(data.stockActions, action.action)} · ${action.row.sku}` : ""}
        description={action ? `${action.row.locationName}${action.row.areaName ? ` · ${action.row.areaName}` : ""}${action.row.lotCode ? ` · batch ${action.row.lotCode}` : ""} · ${quantityText(action.row.quarantine)} in quarantine` : ""}
        onClose={() => setAction(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setAction(null)}>
              Cancel
            </Button>
            <Button variant="primary" loading={busy} onClick={submitAction}>
              Record
            </Button>
          </>
        }
      >
        {action ? (
          <div className="form">
            <SelectField label="What happened" value={action.action} options={data.stockActions} onChange={(value) => setAction({ ...action, action: value })} />
            <TextField label="Quantity" type="number" value={action.quantity} onChange={(quantity) => setAction({ ...action, quantity })} />
            <TextAreaField
              label="Evidence or note"
              placeholder="Supplier return number, destruction certificate, photos taken"
              value={action.note}
              maxLength={500}
              onChange={(note) => setAction({ ...action, note })}
            />
            <p className="calc-line">The stock leaves quarantine at this location and the stock history shows it against {recall.number}.</p>
          </div>
        ) : null}
      </Sheet>

      <Sheet
        open={Boolean(closing)}
        wide
        title={`Close ${recall.number}`}
        description="Confirm execution, evidence and approval before this recall leaves the active queue."
        onClose={() => setClosing(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setClosing(null)}>
              Cancel closeout
            </Button>
            <Button variant="primary" loading={busy} disabled={!closeReady} onClick={submitClose}>
              Approve and close recall
            </Button>
          </>
        }
      >
        {closing ? (
          <div className="form">
            <p className="form-subhead">Closeout readiness</p>
            {CLOSE_CHECKS.map((check) => (
              <CheckboxField key={check.key} label={check.label} checked={closing[check.key]} onChange={(checked) => setClosing({ ...closing, [check.key]: checked })} />
            ))}
            {totals.unsecuredUnits ? (
              <p className="field-error">{quantityText(totals.unsecuredUnits)} recalled units are still sellable or damaged. Quarantine or remove them before closing.</p>
            ) : null}
            <SelectField
              label="Sales control after closing"
              value={closing.keepBlock ? "keep" : "release"}
              options={[
                { value: "keep", label: "Keep the sales block" },
                { value: "release", label: "Release with approval and return quarantined stock to sale" },
              ]}
              onChange={(value) => setClosing({ ...closing, keepBlock: value === "keep" })}
            />
            <TextAreaField
              label="Closeout note"
              placeholder="Record the outcome, evidence references and any follow-up actions."
              value={closing.closeoutNote}
              maxLength={1000}
              hint="At least 10 characters."
              onChange={(closeoutNote) => setClosing({ ...closing, closeoutNote })}
            />
          </div>
        ) : null}
      </Sheet>

      <Sheet
        open={reopening !== null}
        title={`Reopen ${recall.number}`}
        description="The recall returns to active monitoring. Sales stay blocked and any sellable stock moves back to quarantine."
        onClose={() => setReopening(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setReopening(null)}>
              Cancel
            </Button>
            <Button variant="primary" loading={busy} onClick={submitReopen}>
              Reopen recall
            </Button>
          </>
        }
      >
        <div className="form">
          <TextAreaField label="Why is it reopened?" value={reopening || ""} maxLength={500} onChange={(value) => setReopening(value)} />
        </div>
      </Sheet>
    </>
  );
}
