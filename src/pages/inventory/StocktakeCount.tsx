import { useEffect, useRef, useState } from "react";
import { PrintButton, PrintDocument } from "../../components/catalogue/PrintDocument";
import { Button, CellInput, SelectField } from "../../components/form-items";
import { ConfirmDialog, MetricCard, PageHeading, Panel, Steps, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import type { StocktakeFormData } from "../../services/formDataApi";
import {
  addStocktakeLine,
  cancelStocktake,
  finaliseStocktake,
  saveStocktakeCounts,
  type Stocktake,
  type StocktakeCount as CountRow,
  type StocktakeLine,
} from "../../services/stocktakeApi";
import { AreaSelect, hasAreas } from "../../components/catalogue/AreaSelect";
import { StockItemSearch } from "./bits";
import { moneyText, quantityText, RECOUNT_STATUS, signedMoney, signedText, STOCKTAKES, unitTotal } from "./model";

const STEPS = ["Count stock", "Review & post"] as const;
const AUTOSAVE_DELAY = 800;

function countsFrom(stocktake: Stocktake) {
  return Object.fromEntries(stocktake.lines.map((line) => [line.id, line.countedQuantity == null ? "" : String(line.countedQuantity)]));
}

function reasonsFrom(stocktake: Stocktake) {
  return Object.fromEntries(stocktake.lines.map((line) => [line.id, line.reason || ""]));
}

export function StocktakeCount({ stocktake, data, onChange }: { stocktake: Stocktake; data: StocktakeFormData; onChange: (stocktake: Stocktake) => void }) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [counts, setCounts] = useState<Record<string, string>>(() => countsFrom(stocktake));
  const [reasons, setReasons] = useState<Record<string, string>>(() => reasonsFrom(stocktake));
  const [parts, setParts] = useState<Record<string, Record<string, string>>>({});
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<"finalise" | "cancel" | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const edits = useRef(new Map<string, number>());
  const revision = useRef(0);
  const inFlight = useRef(false);
  const latestCounts = useRef(counts);
  const latestReasons = useRef(reasons);
  latestCounts.current = counts;
  latestReasons.current = reasons;
  const blind = stocktake.settings.blindCount;
  const counted = stocktake.lines.filter((line) => (counts[line.id] ?? "").trim() !== "").length;
  const [addArea, setAddArea] = useState(stocktake.areaId || "");
  const byArea = stocktake.lines.some((line) => line.areaName);
  const scopeText = stocktake.areaLabel || "Entire store";

  function rows(lineIds: string[]): CountRow[] {
    return lineIds.map((lineId) => {
      const value = (latestCounts.current[lineId] ?? "").trim();
      return { lineId, countedQuantity: value === "" ? null : Number(value), reason: latestReasons.current[lineId] || null };
    });
  }

  function touch(lineId: string) {
    revision.current += 1;
    edits.current.set(lineId, revision.current);
    setDirty(true);
  }

  async function save(): Promise<Stocktake | null> {
    window.clearTimeout(timer.current);
    while (inFlight.current) {
      await new Promise((resolve) => window.setTimeout(resolve, 100));
    }
    const sent = new Map(edits.current);
    const payload = rows([...sent.keys()]);
    if (payload.some((row) => row.countedQuantity != null && (Number.isNaN(row.countedQuantity) || row.countedQuantity < 0))) {
      toast.error("Enter a valid non-negative count for each item.");
      return null;
    }
    if (payload.length === 0) {
      setDirty(false);
      return stocktake;
    }
    inFlight.current = true;
    setSaving(true);
    try {
      const saved = await saveStocktakeCounts(stocktake.id, payload);
      sent.forEach((sentRevision, lineId) => {
        if (edits.current.get(lineId) === sentRevision) {
          edits.current.delete(lineId);
        }
      });
      const fresh = countsFrom(saved);
      const freshReasons = reasonsFrom(saved);
      setCounts((current) => Object.fromEntries(Object.keys(fresh).map((id) => [id, edits.current.has(id) ? current[id] ?? "" : fresh[id]])));
      setReasons((current) => Object.fromEntries(Object.keys(freshReasons).map((id) => [id, edits.current.has(id) ? current[id] ?? "" : freshReasons[id]])));
      onChange(saved);
      setDirty(edits.current.size > 0);
      return saved;
    } catch (error) {
      toast.error(readApiError(error));
      return null;
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  useEffect(() => {
    if (!dirty || saving) {
      return;
    }
    timer.current = window.setTimeout(() => void save(), AUTOSAVE_DELAY);
    return () => window.clearTimeout(timer.current);
  }, [counts, reasons, dirty, saving]);

  function setCount(lineId: string, value: string) {
    latestCounts.current = { ...latestCounts.current, [lineId]: value };
    setCounts(latestCounts.current);
    touch(lineId);
  }

  function setPart(line: StocktakeLine, unit: string, value: string) {
    const next = { ...(parts[line.id] || {}), [unit]: value };
    setParts({ ...parts, [line.id]: next });
    setCount(line.id, String(unitTotal(line.units, next)));
  }

  async function addItem(variantId: string) {
    try {
      const saved = await addStocktakeLine(stocktake.id, variantId, null, addArea || null);
      onChange(saved);
      setCounts((current) => ({ ...countsFrom(saved), ...current }));
      setReasons((current) => ({ ...reasonsFrom(saved), ...current }));
      toast.success("Item added to the count.");
    } catch (error) {
      toast.error(readApiError(error));
    }
  }

  async function review() {
    if (counted === 0) {
      toast.error("Count at least one item first.");
      return;
    }
    if (await save()) {
      setStep(2);
    }
  }

  async function finalise() {
    setConfirm(null);
    const saved = await save();
    if (!saved) {
      return;
    }
    setBusy(true);
    try {
      const done = await finaliseStocktake(stocktake.id);
      toast.success("Stocktake finalised and inventory updated.");
      onChange(done);
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setBusy(false);
    }
  }

  async function cancel() {
    setConfirm(null);
    try {
      const cancelled = await cancelStocktake(stocktake.id);
      toast.success(`${cancelled.number} cancelled. No stock was changed.`);
      onChange(cancelled);
    } catch (error) {
      toast.error(readApiError(error));
    }
  }

  const hidden = stocktake.expectedHidden;
  const material = stocktake.lines.filter((line) => line.material);

  return (
    <>
      <PageHeading
        backTo={STOCKTAKES}
        backLabel="Stocktakes"
        title={step === 1 ? "Count stock" : "Review variance"}
        context={`${stocktake.number} · ${stocktake.name} · ${stocktake.locationName} · ${stocktake.kindLabel}`}
        action={
          <>
            <PrintButton />
            <Button variant="secondary" onClick={() => setConfirm("cancel")}>
              Cancel stocktake
            </Button>
            {step === 1 ? (
              <Button variant="primary" loading={saving} onClick={review}>
                Review count
              </Button>
            ) : (
              <>
                <Button variant="secondary" onClick={() => setStep(1)}>
                  Back
                </Button>
                <Button variant="primary" loading={busy} disabled={stocktake.approvalRequired && !stocktake.canApprove} onClick={() => setConfirm("finalise")}>
                  Finalise stocktake
                </Button>
              </>
            )}
          </>
        }
      />
      <PrintDocument
        business={data.business}
        title="Stocktake count sheet"
        number={stocktake.number}
        status={stocktake.statusLabel}
        parties={[
          { label: "Location", lines: [stocktake.locationName, scopeText] },
          { label: "Count", lines: [stocktake.name, stocktake.kindLabel] },
        ]}
        details={[
          ["Started", stocktake.startedAt ? new Date(stocktake.startedAt).toLocaleString() : null],
          ["Started by", stocktake.startedByName],
          ["Transfers", stocktake.transferPolicyLabel],
        ]}
        columns={[
          ...(byArea ? [{ label: "Area" }] : []),
          { label: "SKU" },
          { label: "Item" },
          { label: "Batch" },
          { label: "Unit" },
          ...(blind ? [] : [{ label: "Expected", end: true }]),
          { label: "Counted", end: true },
        ]}
        rows={stocktake.lines.map((line) => [
          ...(byArea ? [line.areaName || ""] : []),
          line.sku,
          line.productName,
          line.lotCode || "",
          line.sellingUnit || "each",
          ...(blind ? [] : [quantityText(line.expectedQuantity)]),
          "__________",
        ])}
        summary={[{ label: "Lines to count", value: String(stocktake.lines.length), strong: true }]}
        footer="Counted by: ____________________   Checked by: ____________________"
      />
      <div className="doc-case">
        <Steps steps={STEPS} current={step} />
        {step === 1 ? (
          <Panel
            title={`${stocktake.locationName} · ${scopeText}`}
            note={blind ? "Count what is physically here. Expected quantities remain hidden." : "Count what is physically here."}
            action={
              <span className={dirty || saving ? "pill pill-warn" : "pill"}>
                {saving ? "Saving…" : dirty ? "Not saved yet" : "Autosaved"} · {counted} of {stocktake.lines.length} counted
              </span>
            }
          >
            <div className="table-wrap">
              <table className="record-table">
                <thead>
                  <tr>
                    {byArea ? <th>Area</th> : null}
                    <th>Item</th>
                    <th>Batch</th>
                    <th>Count</th>
                    <th>Count by unit</th>
                    {blind ? null : <th>Expected</th>}
                  </tr>
                </thead>
                <tbody>
                  {stocktake.lines.map((line) => (
                    <tr key={line.id}>
                      {byArea ? <td>{line.areaName}</td> : null}
                      <td>
                        <span className="cell-strong">{line.productName}</span>
                        <span className="cell-sub">
                          {line.sku} · {line.sellingUnit || "each"}
                          {line.priority === "high" ? " · priority" : ""}
                        </span>
                      </td>
                      <td>{line.lotCode || "—"}</td>
                      <td>
                        <CellInput label={`Count ${line.sku}`} placeholder="Count" value={counts[line.id] ?? ""} onChange={(value) => setCount(line.id, value)} />
                      </td>
                      <td>
                        {line.units.length > 0 ? (
                          <span className="unit-count">
                            {line.units.map((unit) => (
                              <span key={unit.name} className="unit-count-part">
                                <CellInput label={`${unit.name} counted`} value={parts[line.id]?.[unit.name] ?? ""} onChange={(value) => setPart(line, unit.name, value)} />
                                <span className="cell-sub">
                                  {unit.name} ×{quantityText(unit.baseQuantity)}
                                </span>
                              </span>
                            ))}
                            <span className="unit-count-part">
                              <CellInput label="Loose counted" value={parts[line.id]?.loose ?? ""} onChange={(value) => setPart(line, "loose", value)} />
                              <span className="cell-sub">loose {line.sellingUnit || "each"}</span>
                            </span>
                          </span>
                        ) : (
                          <span className="cell-sub">—</span>
                        )}
                      </td>
                      {blind ? null : <td>{quantityText(line.expectedQuantity + line.movementsDuringCount)}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <AreaSelect areas={data.areas} locationId={stocktake.locationId} label="Found in area" value={addArea} within={{ areaScope: stocktake.areaScope, areaId: stocktake.areaId }} onChange={setAddArea} />
            <StockItemSearch onPick={(item) => addItem(item.variantId)} />
            <p className="calc-line">Scan or search to add an item you found that is not on the list{byArea || hasAreas(data.areas, stocktake.locationId) ? ", in the area chosen above" : ""}.</p>
          </Panel>
        ) : (
          <>
            <section className="metric-grid">
              <MetricCard label="Items counted" value={`${stocktake.countedLines} of ${stocktake.lines.length}`} detail={stocktake.kindLabel} />
              <MetricCard label="Not counted" value={String(stocktake.notCounted)} detail="Keep their expected quantity" />
              <MetricCard label="Variance value" value={signedMoney(stocktake.varianceValueExTax)} detail="At current unit cost" />
              <MetricCard label="Needs recount" value={String(stocktake.needsRecount)} detail="Material differences" />
            </section>
            <p className="notice-row is-plain">
              <span className="cell-strong">
                Approval:{" "}
                {stocktake.approvalRequired ? (stocktake.canApprove ? "Required · you can approve" : "Required · someone with stocktake approval must finalise") : "Not required"} (
                {moneyText(stocktake.settings.approvalThreshold)} threshold).
              </span>{" "}
              Review only meaningful differences. Small variances can be posted without explanation. Items you didn't count keep their expected quantity and post no adjustment.
              {stocktake.movedLines ? ` ${stocktake.movedLines} line(s) moved during the count; that movement is already in Expected.` : ""}
            </p>
            <Panel title="Variance">
              <div className="table-wrap">
                <table className="record-table">
                  <thead>
                    <tr>
                      {byArea ? <th>Area</th> : null}
                      <th>Product</th>
                      <th>Batch</th>
                      {hidden ? null : <th>Expected</th>}
                      <th>Counted</th>
                      {hidden ? null : <th>Variance</th>}
                      {hidden ? null : <th>Value</th>}
                      <th>Check</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stocktake.lines.map((line) => (
                      <tr key={line.id}>
                        {byArea ? <td>{line.areaName}</td> : null}
                        <td>
                          <span className="cell-strong">{line.productName}</span>
                          <span className="cell-sub">{line.sku}</span>
                        </td>
                        <td>{line.lotCode || "—"}</td>
                        {hidden ? null : (
                          <td>
                            {quantityText(line.expectedAtCount)}
                            {line.movementsDuringCount ? <span className="cell-sub">{signedText(line.movementsDuringCount)} moved during count</span> : null}
                          </td>
                        )}
                        <td>
                          <CellInput label={`Counted ${line.sku}`} placeholder="Not counted" value={counts[line.id] ?? ""} onChange={(value) => setCount(line.id, value)} />
                        </td>
                        {hidden ? null : <td className="cell-strong">{line.varianceQuantity == null ? "—" : signedText(line.varianceQuantity)}</td>}
                        {hidden ? null : <td>{line.varianceQuantity == null ? "—" : signedMoney(line.varianceValueExTax)}</td>}
                        <td>
                          <span className={RECOUNT_STATUS[line.recountStatus] || "pill"}>{line.recountStatus}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
            {material.length > 0 ? (
              <Panel title="Reasons for material differences" note={`Lines over ${quantityText(stocktake.settings.recountThreshold)} units need a recount or a reason.`}>
                <div className="form">
                  {material.map((line) => (
                    <SelectField
                      key={line.id}
                      label={hidden ? `${line.sku} · ${line.productName}` : `${line.sku} · ${line.productName} · ${signedText(line.varianceQuantity || 0)}`}
                      placeholder="Select reason"
                      value={reasons[line.id] || ""}
                      options={data.reasons}
                      onChange={(value) => {
                        latestReasons.current = { ...latestReasons.current, [line.id]: value };
                        setReasons(latestReasons.current);
                        touch(line.id);
                      }}
                    />
                  ))}
                </div>
              </Panel>
            ) : null}
          </>
        )}
      </div>
      <ConfirmDialog
        open={confirm === "finalise"}
        title="Finalise stocktake"
        message="Post these stocktake variances to inventory? Counted items are set to what was counted; items you didn't count keep their quantity."
        confirmLabel="Finalise stocktake"
        busy={busy}
        onConfirm={finalise}
        onClose={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={confirm === "cancel"}
        title="Cancel this stocktake"
        message="Cancel this count? Counts entered so far are kept in the record but no stock is changed."
        confirmLabel="Cancel stocktake"
        onConfirm={cancel}
        onClose={() => setConfirm(null)}
      />
    </>
  );
}
