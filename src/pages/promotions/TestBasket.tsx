import { useState } from "react";
import { Button, SelectField, TextField } from "../../components/form-items";
import { Panel, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import type { PromotionFormData } from "../../services/formDataApi";
import { testPromotions, type PromotionTestResult } from "../../services/promotionApi";
import { isoFrom, lineKey, moneyText, quantityText } from "../inventory/model";
import { SkuSearch } from "../products/bits";
import { CustomerPicker } from "./bits";

type BasketLine = { key: string; variantId: string; sku: string; name: string; quantity: string; price: string };

export function TestBasket({ data, promotionId, beforeTest }: { data: PromotionFormData; promotionId: string | null; beforeTest?: () => Promise<string | null> }) {
  const toast = useToast();
  const [locationId, setLocationId] = useState(data.locations[0]?.id || "");
  const [channelId, setChannelId] = useState("");
  const [customers, setCustomers] = useState<{ id: string; name: string }[]>([]);
  const [codes, setCodes] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [lines, setLines] = useState<BasketLine[]>([]);
  const [result, setResult] = useState<PromotionTestResult | null>(null);
  const [running, setRunning] = useState(false);

  function patch(key: string, values: Partial<BasketLine>) {
    setLines(lines.map((line) => (line.key === key ? { ...line, ...values } : line)));
  }

  async function run() {
    if (!locationId) {
      toast.error("Choose the store to test at.");
      return;
    }
    if (lines.length === 0) {
      toast.error("Add at least one item to the test basket.");
      return;
    }
    if (lines.some((line) => !(Number(line.quantity) > 0) || (line.price.trim() !== "" && !(Number(line.price) >= 0)))) {
      toast.error("Each quantity must be greater than zero and each price zero or more.");
      return;
    }
    setRunning(true);
    try {
      const id = beforeTest ? await beforeTest() : promotionId;
      if (beforeTest && !id) {
        return;
      }
      const tested = await testPromotions({
        locationId,
        channelId: channelId || null,
        customerId: customers[0]?.id || null,
        at: date ? isoFrom(date, time || "12:00") : null,
        promotionId: id,
        codes: codes.split(/[\s,]+/).filter(Boolean),
        lines: lines.map((line) => ({ variantId: line.variantId, quantity: Number(line.quantity), unitPriceIncTax: line.price.trim() === "" ? null : Number(line.price) })),
      });
      setResult(tested);
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setRunning(false);
    }
  }

  return (
    <Panel title="Try a pretend basket" note="Tests every active offer, plus this one, on a basket. No sale is made and no customer is told.">
      <div className="form">
        <div className="form-row">
          <SelectField label="Store" value={locationId} options={data.locations.map((location) => ({ value: location.id, label: location.name }))} onChange={setLocationId} />
          <SelectField label="Channel" value={channelId} options={[{ value: "", label: "Any channel" }, ...data.channels.map((channel) => ({ value: channel.id, label: channel.name }))]} onChange={setChannelId} />
        </div>
        <div className="form-row">
          <TextField label="Codes entered" placeholder="SAVE10" tip="Separate several codes with a space or comma." value={codes} onChange={setCodes} />
          <TextField label="Test date" type="date" tip="Leave empty to test now." value={date} onChange={setDate} />
          <TextField label="Test time" type="time" value={time} onChange={setTime} />
        </div>
        <CustomerPicker customers={customers} onChange={(next) => setCustomers(next.slice(-1))} />
        {lines.map((line) => (
          <div className="form-row align-end" key={line.key}>
            <TextField label={`${line.sku} · ${line.name}`} type="number" placeholder="1" value={line.quantity} onChange={(quantity) => patch(line.key, { quantity })} />
            <TextField label="Price inc tax" type="number" placeholder="Store price" tip="Leave empty to use the store's own price." value={line.price} onChange={(price) => patch(line.key, { price })} />
            <div className="line-action">
              <button type="button" className="text-btn" onClick={() => setLines(lines.filter((entry) => entry.key !== line.key))}>
                Remove
              </button>
            </div>
          </div>
        ))}
        <SkuSearch label="Add an item" onPick={(hit) => setLines([...lines, { key: lineKey(), variantId: hit.id, sku: hit.sku, name: hit.name, quantity: "1", price: "" }])} />
        <div>
          <Button variant="primary" loading={running} onClick={run}>
            Test this basket
          </Button>
        </div>
        {result ? (
          <>
            <div className="table-wrap">
              <table className="record-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Qty</th>
                    <th>Price</th>
                    <th>Line total</th>
                    <th>Discount</th>
                    <th>To pay</th>
                  </tr>
                </thead>
                <tbody>
                  {result.lines.map((line, index) => (
                    <tr key={`${line.variantId}-${index}`}>
                      <td>
                        <span className="cell-strong">{line.name}</span>
                        <span className="cell-sub">{line.promotions.length ? line.promotions.join(", ") : line.sku}</span>
                      </td>
                      <td>{quantityText(line.quantity)}</td>
                      <td>{moneyText(line.unitPriceIncTax)}</td>
                      <td>{moneyText(line.lineTotal)}</td>
                      <td>{line.discount ? `-${moneyText(line.discount)}` : "—"}</td>
                      <td className="cell-strong">{moneyText(line.netTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="calc-line">
              Subtotal {moneyText(result.subtotal)} · saving <strong>{moneyText(result.saving)}</strong> · to pay <strong>{moneyText(result.total)}</strong>
              {result.applied.length ? ` · applied: ${result.applied.join(" + ")}` : " · no offer applied"}
            </p>
            <div className="table-wrap">
              <table className="record-table">
                <thead>
                  <tr>
                    <th>Offer</th>
                    <th>Result</th>
                  </tr>
                </thead>
                <tbody>
                  {result.offers.length === 0 ? (
                    <tr>
                      <td className="empty-cell" colSpan={2}>
                        No active offers to test.
                      </td>
                    </tr>
                  ) : (
                    result.offers.map((offer) => (
                      <tr key={offer.promotionId}>
                        <td>
                          <span className="cell-strong">{offer.name}</span>
                          <span className="cell-sub">{offer.class === "order" ? "Order discount" : "Product discount"}</span>
                        </td>
                        <td>
                          <span className={offer.applied ? "pill" : offer.eligible ? "pill pill-zone" : "pill pill-off"}>{offer.applied ? `Applied · -${moneyText(offer.saving)}` : offer.eligible ? "Eligible" : "Does not apply"}</span>
                          {offer.reasons.map((reason) => (
                            <span key={reason} className="cell-sub offer-reason">
                              {reason}
                            </span>
                          ))}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        ) : null}
      </div>
    </Panel>
  );
}
