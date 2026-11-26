import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { areaChoices, hasAreas } from "../../components/catalogue/AreaSelect";
import { HistoryPanel } from "../../components/catalogue/HistoryPanel";
import { PrintButton, PrintDocument } from "../../components/catalogue/PrintDocument";
import { Button, CellInput, SelectField, TextAreaField, TextField } from "../../components/form-items";
import { MetricCard, PageHeading, Panel, Sheet, useToast } from "../../components/ui";
import { FEATURE_MAP } from "../../constants/featureMap";
import { readApiError } from "../../helpers/apiError";
import { useFeatureAccess } from "../../hooks/useFeatureAccess";
import type { StockTransferFormData } from "../../services/formDataApi";
import { receiveStockTransfer, writeOffStockTransfer, type StockTransfer } from "../../services/stockTransferApi";
import { LABELS } from "../labels/model";
import { moneyText, optionLabel, plural, quantityText, TRANSFER_STATUS, TRANSFERS } from "./model";

function stamp(value: string | null) {
  return value ? new Date(value).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : "—";
}

function statusNote(transfer: StockTransfer) {
  switch (transfer.status) {
    case "in_transit":
      return `Stock has left ${transfer.fromLocationName}. ${transfer.toLocationName} adds it when they confirm what arrived.`;
    case "variance":
      return `Less arrived than was sent. Receive the rest when it turns up, or write off the difference.`;
    case "received":
      return transfer.writtenOffUnits > 0 ? "Received, with the missing stock written off." : "Everything sent has been received.";
    case "cancelled":
      return "Cancelled before it was sent. No stock moved.";
    default:
      return "";
  }
}

export function TransferCase({ transfer, data, onChange }: { transfer: StockTransfer; data: StockTransferFormData; onChange: (transfer: StockTransfer) => void }) {
  const toast = useToast();
  const navigate = useNavigate();
  const access = useFeatureAccess();
  const receivable = transfer.status === "in_transit" || transfer.status === "variance";
  const [counts, setCounts] = useState<Record<string, string>>(() => Object.fromEntries(transfer.lines.map((line) => [line.id, String(line.outstandingQuantity)])));
  const [bins, setBins] = useState<Record<string, string>>(() => Object.fromEntries(transfer.lines.map((line) => [line.id, line.toAreaId || ""])));
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [writeOff, setWriteOff] = useState<string | null>(null);
  const receivedUnits = transfer.lines.reduce((sum, line) => sum + line.receivedQuantity, 0);

  function refresh(next: StockTransfer) {
    onChange(next);
    setCounts(Object.fromEntries(next.lines.map((line) => [line.id, String(line.outstandingQuantity)])));
    setBins(Object.fromEntries(next.lines.map((line) => [line.id, line.toAreaId || ""])));
    setNote("");
  }

  async function receive() {
    const lines = transfer.lines.filter((line) => line.outstandingQuantity > 0).map((line) => ({ lineId: line.id, toAreaId: bins[line.id] || null, quantity: Number(counts[line.id] || 0) }));
    const bad = lines.find(
      (line, index) =>
        Number.isNaN(line.quantity) || line.quantity < 0 || line.quantity > transfer.lines.filter((entry) => entry.outstandingQuantity > 0)[index].outstandingQuantity,
    );
    if (bad) {
      toast.error("Received quantity must be between zero and the quantity still to arrive.");
      return;
    }
    setBusy(true);
    try {
      const next = await receiveStockTransfer(transfer.id, { note: note.trim() || null, lines });
      toast.success(next.status === "received" ? "Transfer received and destination stock updated." : "Receipt recorded with a variance to review.");
      refresh(next);
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setBusy(false);
    }
  }

  async function confirmWriteOff() {
    if (writeOff === null) {
      return;
    }
    if (!writeOff.trim()) {
      toast.error("Enter why the difference is written off.");
      return;
    }
    setBusy(true);
    try {
      const next = await writeOffStockTransfer(transfer.id, writeOff.trim());
      toast.success(`${quantityText(next.writtenOffUnits)} units written off. The transfer is closed.`);
      refresh(next);
      setWriteOff(null);
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setBusy(false);
    }
  }

  const outstandingValue = transfer.lines.reduce((sum, line) => sum + line.outstandingQuantity * line.unitCostExTax, 0);
  const receiveBins = hasAreas(data.areas, transfer.toLocationId);
  const showBins = transfer.lines.some((line) => line.fromAreaName || line.toAreaName);
  const binText = (name: string | null) => name || "—";
  const canLabel = access.can(FEATURE_MAP.modules.labels) && transfer.status !== "draft" && transfer.status !== "scheduled" && transfer.status !== "blocked" && transfer.status !== "cancelled";

  return (
    <>
      <PageHeading
        backTo={TRANSFERS}
        backLabel="Transfers"
        title={`Transfer ${transfer.number}`}
        context={`${transfer.fromLocationName} → ${transfer.toLocationName}`}
        action={
          <>
            <PrintButton />
            {canLabel ? (
              <Button icon="print" variant="secondary" onClick={() => navigate(`${LABELS}?source=transfer&id=${transfer.id}`)}>
                Print labels
              </Button>
            ) : null}
            {receivable ? (
              <Button variant="secondary" onClick={() => setWriteOff("")}>
                {transfer.status === "variance" ? "Write off difference" : "Write off as lost"}
              </Button>
            ) : null}
          </>
        }
      />
      <PrintDocument
        business={data.business}
        title="Stock transfer"
        number={transfer.number}
        status={transfer.statusLabel}
        parties={[
          { label: "From", lines: [transfer.fromLocationName] },
          { label: "To", lines: [transfer.toLocationName] },
        ]}
        details={[
          ["Sent", transfer.sentAt ? stamp(transfer.sentAt) : null],
          ["Expected", transfer.expectedAt ? stamp(transfer.expectedAt) : null],
          ["Method", optionLabel(data.deliveryMethods, transfer.deliveryMethod)],
          ["Driver or courier", transfer.carrier],
          ["Sent by", transfer.sentByName],
          ["Received", transfer.receivedAt ? stamp(transfer.receivedAt) : null],
        ]}
        columns={[
          { label: "SKU" },
          { label: "Item" },
          { label: "Batch" },
          ...(showBins ? [{ label: "From bin" }, { label: "To bin" }] : []),
          { label: "Sent", end: true },
          { label: "Received", end: true },
          { label: "Value", end: true },
        ]}
        rows={transfer.lines.map((line) => [
          line.sku,
          line.productName,
          line.lotCode || "",
          ...(showBins ? [line.fromAreaName || "", line.toAreaName || ""] : []),
          quantityText(line.quantity),
          transfer.status === "in_transit" ? "" : quantityText(line.receivedQuantity),
          moneyText(line.valueExTax),
        ])}
        summary={[
          { label: "Units", value: quantityText(transfer.units) },
          { label: "Value ex tax at average cost", value: moneyText(transfer.valueExTax), strong: true },
        ]}
        notes={transfer.notes}
        footer="Received by: ____________________   Date: ____________"
      />
      <div className="doc-case">
        <p className="calc-line">
          <span className={TRANSFER_STATUS[transfer.status]}>{transfer.statusLabel}</span> {statusNote(transfer)}
        </p>
        <section className="metric-grid">
          <MetricCard label="Sent" value={plural(transfer.units, "unit", "units")} detail={`${transfer.lineCount} products · ${moneyText(transfer.valueExTax)}`} />
          <MetricCard
            label="Received"
            value={plural(receivedUnits, "unit", "units")}
            detail={transfer.receivedByName ? `Last by ${transfer.receivedByName}` : "Nothing received yet"}
          />
          <MetricCard label="Still to arrive" value={plural(transfer.outstandingUnits, "unit", "units")} detail={moneyText(outstandingValue)} />
          <MetricCard
            label="Written off"
            value={plural(transfer.writtenOffUnits, "unit", "units")}
            detail={transfer.writtenOffUnits ? `${moneyText(transfer.writtenOffValueExTax)} at cost` : "No losses"}
          />
        </section>

        {receivable ? (
          <Panel
            title={transfer.status === "variance" ? "Receive remaining" : "Receive & reconcile"}
            note={`Enter what arrived at ${transfer.toLocationName}. Short lines stay open as a variance.`}
            action={
              <Button variant="primary" loading={busy} onClick={receive}>
                Post receipt
              </Button>
            }
          >
            <div className="table-wrap">
              <table className="record-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Batch</th>
                    <th>Sent</th>
                    <th>Received so far</th>
                    {receiveBins ? <th>To bin</th> : null}
                    <th>Receive now</th>
                    <th>Check</th>
                  </tr>
                </thead>
                <tbody>
                  {transfer.lines
                    .filter((line) => line.outstandingQuantity > 0)
                    .map((line) => {
                      const now = Number(counts[line.id] || 0);
                      return (
                        <tr key={line.id}>
                          <td>
                            <span className="cell-strong">{line.sku}</span>
                            <span className="cell-sub">{line.productName}</span>
                          </td>
                          <td>{line.lotCode || "—"}</td>
                          <td>{quantityText(line.quantity)}</td>
                          <td>{quantityText(line.receivedQuantity)}</td>
                          {receiveBins ? (
                            <td>
                              <SelectField
                                label={`To bin for ${line.sku}`}
                                value={bins[line.id] || ""}
                                options={areaChoices(data.areas, transfer.toLocationId)}
                                onChange={(value) => setBins({ ...bins, [line.id]: value })}
                              />
                            </td>
                          ) : null}
                          <td>
                            <CellInput label={`Receive ${line.sku}`} value={counts[line.id] || ""} onChange={(value) => setCounts({ ...counts, [line.id]: value })} />
                          </td>
                          <td>
                            <span className={now === line.outstandingQuantity ? "pill" : "pill pill-warn"}>
                              {now === line.outstandingQuantity ? "Matches ✓" : `${quantityText(line.outstandingQuantity - now)} short`}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
            <div className="form">
              <TextField label="Note" placeholder="Optional, for example one carton damaged" value={note} maxLength={300} onChange={setNote} />
            </div>
          </Panel>
        ) : null}

        <Panel title="Items">
          <div className="table-wrap">
            <table className="record-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Batch</th>
                  {showBins ? <th>From bin</th> : null}
                  {showBins ? <th>To bin</th> : null}
                  <th>Sent</th>
                  <th>Received</th>
                  <th>Written off</th>
                  <th>Still to arrive</th>
                  <th>Value</th>
                </tr>
              </thead>
              <tbody>
                {transfer.lines.map((line) => (
                  <tr key={line.id}>
                    <td>
                      <Link to={`/products/${line.productId}/skus/${line.variantId}`} className="cell-strong">
                        {line.sku}
                      </Link>
                      <span className="cell-sub">{line.productName}</span>
                    </td>
                    <td>{line.lotCode || "—"}</td>
                    {showBins ? <td>{binText(line.fromAreaName)}</td> : null}
                    {showBins ? <td>{binText(line.toAreaName)}</td> : null}
                    <td>{quantityText(line.quantity)}</td>
                    <td>{quantityText(line.receivedQuantity)}</td>
                    <td>{line.writtenOffQuantity ? quantityText(line.writtenOffQuantity) : "—"}</td>
                    <td>{line.outstandingQuantity ? quantityText(line.outstandingQuantity) : "—"}</td>
                    <td>
                      {moneyText(line.valueExTax)}
                      <span className="cell-sub">{moneyText(line.unitCostExTax)} each</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel title="Transfer details">
          <dl className="detail-list">
            <dt>Route</dt>
            <dd>
              {transfer.fromLocationName} → {transfer.toLocationName}
              <span className="cell-sub">{transfer.ownerNote}</span>
            </dd>
            <dt>Sent</dt>
            <dd>
              {stamp(transfer.sentAt)}
              {transfer.sentByName ? ` by ${transfer.sentByName}` : transfer.sentAt ? " automatically at the scheduled time" : ""}
            </dd>
            <dt>Expected arrival</dt>
            <dd>{stamp(transfer.expectedAt)}</dd>
            <dt>Driver / method</dt>
            <dd>
              {optionLabel(data.deliveryMethods, transfer.deliveryMethod)}
              {transfer.carrier ? ` · ${transfer.carrier}` : ""}
            </dd>
            <dt>Received</dt>
            <dd>
              {stamp(transfer.receivedAt)}
              {transfer.receivedByName ? ` by ${transfer.receivedByName}` : ""}
            </dd>
            {transfer.notes ? (
              <>
                <dt>Notes</dt>
                <dd>{transfer.notes}</dd>
              </>
            ) : null}
            <dt>Created</dt>
            <dd>
              {stamp(transfer.createdAt)}
              {transfer.createdByName ? ` by ${transfer.createdByName}` : ""}
            </dd>
          </dl>
        </Panel>

        <HistoryPanel events={transfer.events} />
      </div>
      <Sheet
        open={writeOff !== null}
        title={`Write off the difference on ${transfer.number}`}
        description={`${plural(transfer.outstandingUnits, "unit", "units")} never arrived (${moneyText(outstandingValue)} at cost). The loss is kept in the history and the transfer closes.`}
        onClose={() => setWriteOff(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setWriteOff(null)}>
              Cancel
            </Button>
            <Button variant="primary" loading={busy} onClick={confirmWriteOff}>
              Write off difference
            </Button>
          </>
        }
      >
        {writeOff !== null ? (
          <div className="form">
            <TextAreaField label="Reason" placeholder="Lost in transit, damaged on arrival" value={writeOff} maxLength={300} onChange={setWriteOff} />
          </div>
        ) : null}
      </Sheet>
    </>
  );
}
