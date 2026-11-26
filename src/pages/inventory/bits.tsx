import { useEffect, useState } from "react";
import { TextField } from "../../components/form-items";
import { searchStockItems, type StockItemOption } from "../../services/stockApi";
import { searchStockTransferItems, type StockTransferItem } from "../../services/stockTransferApi";
import { quantityText } from "./model";

export function StockItemSearch({ onPick }: { onPick: (item: StockItemOption) => void }) {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<StockItemOption[]>([]);

  useEffect(() => {
    const text = query.trim();
    if (text.length < 1) {
      setHits([]);
      return;
    }
    let live = true;
    const timer = window.setTimeout(() => {
      searchStockItems(text)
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
  }, [query]);

  return (
    <div className="sku-search">
      <TextField label="Add an item" tip="Search by SKU, product name, or scan a barcode." placeholder="Search or scan" value={query} onChange={setQuery} />
      {query.trim() && hits.length === 0 ? (
        <p className="calc-line">No stocked items match. Services, gift cards, kits and products that do not track stock cannot be adjusted.</p>
      ) : null}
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
                {hit.shortDescription && hit.shortDescription !== hit.name ? ` · ${hit.shortDescription}` : ""}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function TransferItemSearch({ fromLocationId, toLocationId, onPick }: { fromLocationId: string; toLocationId: string; onPick: (item: StockTransferItem) => void }) {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<StockTransferItem[]>([]);

  useEffect(() => {
    const text = query.trim();
    if (text.length < 1 || !fromLocationId) {
      setHits([]);
      return;
    }
    let live = true;
    const timer = window.setTimeout(() => {
      searchStockTransferItems(fromLocationId, toLocationId || null, text)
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
  }, [query, fromLocationId, toLocationId]);

  return (
    <div className="sku-search">
      <TextField
        label="Add an item"
        tip="Search product, scan a barcode, or enter a SKU or batch number."
        placeholder={fromLocationId ? "Search product, scan barcode or enter SKU" : "Choose where the stock comes from first"}
        value={query}
        onChange={setQuery}
      />
      {query.trim() && hits.length === 0 ? <p className="calc-line">No stocked items match. Services, gift cards and kits are not transferred.</p> : null}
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
                {hit.sku} · {hit.name} · {quantityText(hit.available)} available here
                {hit.rangedAtDestination ? "" : " · not ranged at the destination"}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
