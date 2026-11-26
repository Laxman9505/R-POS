import { useState } from "react";
import { Button, CellInput, SelectField, TextField } from "../../components/form-items";
import { Panel, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import type { LoyaltyFormData } from "../../services/formDataApi";
import { testLoyaltyProgram, type LoyaltyTestResult } from "../../services/loyaltyApi";
import { lineKey, moneyText } from "../inventory/model";
import { SkuSearch } from "../products/bits";
import { pointsText, rulesFrom, type RuleForm } from "./model";

type SaleLine = { key: string; variantId: string; sku: string; name: string; quantity: string; price: string };

export function LoyaltyTest({ data, form }: { data: LoyaltyFormData; form: RuleForm }) {
  const toast = useToast();
  const [locationId, setLocationId] = useState(data.locations[0]?.id ?? "");
  const [channel, setChannel] = useState("pos");
  const [lifetimeSpend, setLifetimeSpend] = useState("0");
  const [progress, setProgress] = useState("0");
  const [lines, setLines] = useState<SaleLine[]>([]);
  const [result, setResult] = useState<LoyaltyTestResult | null>(null);
  const [running, setRunning] = useState(false);

  function patch(key: string, values: Partial<SaleLine>) {
    setLines(lines.map((line) => (line.key === key ? { ...line, ...values } : line)));
  }

  async function run() {
    if (!locationId) {
      toast.error("Choose the store to test at.");
      return;
    }
    if (lines.length === 0) {
      toast.error("Add at least one item to the test sale.");
      return;
    }
    if (lines.some((line) => !(Number(line.quantity) > 0) || (line.price.trim() !== "" && !(Number(line.price) >= 0)))) {
      toast.error("Each quantity must be greater than zero and each price zero or more.");
      return;
    }
    setRunning(true);
    try {
      setResult(
        await testLoyaltyProgram({
          program: rulesFrom(form),
          locationId,
          channel,
          memberId: null,
          lifetimeSpend: Number(lifetimeSpend) || 0,
          progress: Number(progress) || 0,
          lines: lines.map((line) => ({ variantId: line.variantId, quantity: Number(line.quantity), unitPriceIncTax: line.price.trim() === "" ? null : Number(line.price) })),
        }),
      );
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setRunning(false);
    }
  }

  return (
    <Panel title="Try a sale" note="Check what a member would earn with the rules on screen. Nothing is saved.">
      <div className="form">
        <div className="form-row">
          <SelectField label="Store" value={locationId} options={data.locations.map((location) => ({ value: location.id, label: location.name }))} onChange={setLocationId} />
          <SelectField
            label="Channel"
            value={channel}
            options={[
              { value: "pos", label: "Point of sale" },
              { value: "online", label: "Online" },
            ]}
            onChange={setChannel}
          />
        </div>
        <div className="form-row">
          <TextField label="Member's eligible spend so far ($)" type="number" inputMode="decimal" value={lifetimeSpend} hint="Sets their tier" onChange={setLifetimeSpend} />
          <TextField label="Progress so far" type="number" inputMode="decimal" value={progress} hint="Stamps, visits or spend toward the next reward" onChange={setProgress} />
        </div>
        <SkuSearch label="Add an item" onPick={(sku) => setLines([...lines, { key: lineKey(), variantId: sku.id, sku: sku.sku, name: sku.name, quantity: "1", price: "" }])} />
        {lines.length > 0 ? (
          <div className="table-wrap">
            <table className="record-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Quantity</th>
                  <th>Price each (inc tax)</th>
                  <th aria-label="Action" />
                </tr>
              </thead>
              <tbody>
                {lines.map((line) => (
                  <tr key={line.key}>
                    <td>
                      <span className="cell-strong">{line.name}</span>
                      <span className="cell-sub">{line.sku}</span>
                    </td>
                    <td>
                      <CellInput label={`Quantity of ${line.sku}`} value={line.quantity} onChange={(quantity) => patch(line.key, { quantity })} />
                    </td>
                    <td>
                      <CellInput label={`Price of ${line.sku}`} value={line.price} placeholder="Store price" onChange={(price) => patch(line.key, { price })} />
                    </td>
                    <td>
                      <button type="button" className="text-btn" onClick={() => setLines(lines.filter((item) => item.key !== line.key))}>
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        <div className="chip-row">
          <Button variant="secondary" loading={running} onClick={run}>
            Work it out
          </Button>
        </div>
        {result ? (
          <dl className="detail-list">
            <dt>Eligible spend</dt>
            <dd>{moneyText(result.eligibleValue)}</dd>
            {result.tierName ? (
              <>
                <dt>Tier</dt>
                <dd>{`${result.tierName}${result.multiplier !== 1 ? ` · × ${result.multiplier}` : ""}`}</dd>
              </>
            ) : null}
            <dt>Points earned</dt>
            <dd>{`${pointsText(result.points)}${result.points > 0 ? ` · worth ${moneyText(result.pointsValue)}` : ""}`}</dd>
            <dt>Store credit earned</dt>
            <dd>{moneyText(result.credit)}</dd>
            {result.progressChange > 0 ? (
              <>
                <dt>Progress added</dt>
                <dd>{result.progressChange}</dd>
              </>
            ) : null}
            {result.reasons.length > 0 ? (
              <>
                <dt>Why</dt>
                <dd>{result.reasons.join(" ")}</dd>
              </>
            ) : null}
          </dl>
        ) : null}
      </div>
    </Panel>
  );
}
