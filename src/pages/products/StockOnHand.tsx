import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "../../components/form-items";
import { PageLoader } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { getVariantStock, type StockLot, type StockSummary, type VariantStock } from "../../services/stockApi";
import { moneyText, quantityText } from "./model";

const DATE_WORDS: Record<string, string> = {
  best_before: "best before",
  use_by: "use by",
  expiry: "expires",
  packed_on: "packed",
  sell_by: "sell by",
};

function unsellableText(summary: StockSummary) {
  return [
    summary.damaged ? `${quantityText(summary.damaged)} damaged` : "",
    summary.quarantine ? `${quantityText(summary.quarantine)} in quarantine` : "",
    summary.expired ? `${quantityText(summary.expired)} expired` : "",
  ]
    .filter(Boolean)
    .join(" · ");
}

function lotText(lot: StockLot) {
  const date = lot.expiryDate ? ` · ${DATE_WORDS[lot.dateType || ""] || "date"} ${new Date(lot.expiryDate).toLocaleDateString()}` : "";
  const flags = `${lot.isExpired ? " · expired" : ""}${lot.isRecalled ? " · recalled" : ""}`;
  return `${lot.lotCode ? `Batch ${lot.lotCode}` : "No batch"}${date}${flags} · ${quantityText(lot.onHand)} on hand`;
}

export function StockOnHand({ variantId }: { variantId: string }) {
  const navigate = useNavigate();
  const [stock, setStock] = useState<VariantStock | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    getVariantStock(variantId)
      .then((result) => {
        if (live) {
          setStock(result);
        }
      })
      .catch((reason) => {
        if (live) {
          setError(readApiError(reason));
        }
      });
    return () => {
      live = false;
    };
  }, [variantId]);

  if (error) {
    return <p className="calc-line">{error}</p>;
  }
  if (!stock) {
    return <PageLoader label="Loading stock" />;
  }
  if (!stock.trackStock) {
    return <p className="calc-line">This product does not hold stock. Turn on Track stock on the product, or adjust the items inside a kit.</p>;
  }

  const totals = stock.totals;
  const unbatched = stock.locations.find((location) => location.lots.some((lot) => !lot.batchId && lot.onHand !== 0));
  return (
    <div className="form">
      <dl className="stock-grid">
        <div>
          <dt>On hand</dt>
          <dd>{quantityText(totals.onHand)}</dd>
        </div>
        <div>
          <dt>Available to sell</dt>
          <dd>{quantityText(totals.availableToSell)}</dd>
        </div>
        <div>
          <dt>Unsellable</dt>
          <dd>{quantityText(totals.unsellable)}</dd>
        </div>
        <div>
          <dt>In transit</dt>
          <dd>{quantityText(totals.inTransit)}</dd>
        </div>
        <div>
          <dt>On order</dt>
          <dd>{quantityText(totals.onOrder)}</dd>
        </div>
        <div>
          <dt>Average cost</dt>
          <dd>{moneyText(stock.averageCostExTax)}</dd>
        </div>
      </dl>
      {stock.recalls.map((recall) => (
        <div className="notice-row is-bad" key={recall.recallId}>
          <p className="calc-line">
            Under recall {recall.number} · {recall.name}.{" "}
            {recall.batchId ? "One batch is blocked from sale and held in quarantine." : "All stock of this SKU is blocked from sale and held in quarantine."}
          </p>
          <Button variant="secondary" onClick={() => navigate(`/inventory/recalls/${recall.recallId}`)}>
            Open recall
          </Button>
        </div>
      ))}
      {stock.withoutBatch !== 0 ? (
        <div className="notice-row">
          <p className="calc-line">
            {quantityText(stock.withoutBatch)} on hand have no batch, because they were added before Track batches was turned on. Give them their batch numbers so expiry and
            recalls work.
          </p>
          <Button
            variant="secondary"
            onClick={() => navigate(`/inventory/adjustments/new?variantId=${variantId}&type=batch${unbatched ? `&locationId=${unbatched.locationId}` : ""}`)}
          >
            Assign batches
          </Button>
        </div>
      ) : null}
      <div className="table-wrap">
        <table className="record-table">
          <thead>
            <tr>
              <th>Location</th>
              <th>On hand</th>
              <th>Available to sell</th>
              <th>Unsellable</th>
              <th>In transit</th>
              <th>On order</th>
            </tr>
          </thead>
          <tbody>
            {stock.locations.length === 0 ? (
              <tr>
                <td className="empty-cell" colSpan={6}>
                  No stock recorded yet. Use Adjust stock to add opening stock.
                </td>
              </tr>
            ) : (
              stock.locations.map((location) => (
                <tr key={location.locationId}>
                  <td>
                    <span className="cell-strong">{location.locationName}</span>
                    {location.lastMovementAt ? <span className="cell-sub">Last change {new Date(location.lastMovementAt).toLocaleDateString()}</span> : null}
                    {location.areas.map((area) => (
                      <span className="cell-sub" key={area.areaId || "unassigned"}>
                        {area.path} · {quantityText(area.onHand)} on hand
                      </span>
                    ))}
                    {location.lots.map((lot) => (
                      <span className="cell-sub" key={lot.batchId || "none"}>
                        {lotText(lot)}
                      </span>
                    ))}
                  </td>
                  <td>{quantityText(location.onHand)}</td>
                  <td>{quantityText(location.availableToSell)}</td>
                  <td>
                    {quantityText(location.unsellable)}
                    {unsellableText(location) ? <span className="cell-sub">{unsellableText(location)}</span> : null}
                  </td>
                  <td>{quantityText(location.inTransit)}</td>
                  <td>{quantityText(location.onOrder)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <p className="calc-line">
        Stock changes only through stock adjustments, deliveries, transfers and sales, so every change is in the history. Stock past a use-by or expiry date counts as unsellable; a
        best-before date does not stop a sale.
      </p>
      <div className="chip-row">
        <Button variant="secondary" onClick={() => navigate(`/inventory/adjustments/new?variantId=${variantId}`)}>
          Adjust stock
        </Button>
        <Button variant="secondary" onClick={() => navigate(`/suppliers/orders/new?variantId=${variantId}`)}>
          Order from supplier
        </Button>
        <Button variant="secondary" onClick={() => navigate(`/inventory/transfers/new?variantId=${variantId}`)}>
          Transfer stock
        </Button>
        <Button variant="ghost" onClick={() => navigate(`/inventory/movements?variantId=${variantId}`)}>
          View stock history
        </Button>
      </div>
    </div>
  );
}
