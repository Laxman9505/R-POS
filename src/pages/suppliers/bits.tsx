import { useEffect, useState } from "react";
import type { PrintSummaryRow } from "../../components/catalogue/PrintDocument";
import { TextField } from "../../components/form-items";
import { searchPurchasingItems, type DocumentTotals, type PurchasingItem } from "../../services/purchasingApi";
import { moneyText } from "./model";

export function PurchasingItemSearch({ supplierId, onPick }: { supplierId: string | null; onPick: (item: PurchasingItem) => void }) {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<PurchasingItem[]>([]);

  useEffect(() => {
    const text = query.trim();
    if (text.length < 1) {
      setHits([]);
      return;
    }
    let live = true;
    const timer = window.setTimeout(() => {
      searchPurchasingItems(supplierId, text)
        .then((rows) => {
          if (live) {
            setHits(rows);
          }
        })
        .catch(() => {
          if (live) {
            setHits([]);
          }
        });
    }, 300);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [query, supplierId]);

  return (
    <div className="sku-search">
      <TextField
        label="Add an item"
        tip="Search by SKU, product name, supplier SKU, or scan a barcode. Items this supplier sells are listed first."
        placeholder="Search or scan"
        value={query}
        onChange={setQuery}
      />
      {query.trim() && hits.length === 0 ? <p className="calc-line">No stocked items match. Services, gift cards, kits and archived products cannot be bought in.</p> : null}
      {hits.length > 0 ? (
        <ul className="sku-hits">
          {hits.map((hit) => (
            <li key={hit.variantId}>
              <button
                type="button"
                onClick={() => {
                  onPick(hit);
                  setQuery("");
                  setHits([]);
                }}
              >
                {hit.sku} · {hit.name}
                {hit.supplierSku ? ` · supplier SKU ${hit.supplierSku}` : ""}
                {hit.buyPriceExTax != null ? ` · ${moneyText(hit.buyPriceExTax)}` : ""}
                {hit.hasOffer ? "" : " · not listed for this supplier"}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function TotalsList({ totals, extrasLabel = "Freight and other costs" }: { totals: DocumentTotals; extrasLabel?: string }) {
  return (
    <dl className="detail-list doc-totals">
      <dt>Subtotal ex tax</dt>
      <dd>{moneyText(totals.subtotal)}</dd>
      {totals.extras ? (
        <>
          <dt>{extrasLabel}</dt>
          <dd>{moneyText(totals.extras)}</dd>
        </>
      ) : null}
      <dt>Tax</dt>
      <dd>{moneyText(totals.tax)}</dd>
      <dt>Total</dt>
      <dd className="cell-strong">{moneyText(totals.total)}</dd>
    </dl>
  );
}

export function totalRows(totals: DocumentTotals, currencyCode: string, extrasLabel = "Freight and other costs"): PrintSummaryRow[] {
  return [
    { label: "Subtotal ex tax", value: moneyText(totals.subtotal) },
    ...(totals.extras ? [{ label: extrasLabel, value: moneyText(totals.extras) }] : []),
    { label: "Tax", value: moneyText(totals.tax) },
    { label: `Total ${currencyCode}`, value: moneyText(totals.total), strong: true },
  ];
}
