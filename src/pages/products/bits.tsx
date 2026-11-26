import { useEffect, useState, type KeyboardEvent } from "react";
import { TextField } from "../../components/form-items";
import { searchSkus, type SkuOption } from "../../services/productApi";

export function stopEnterSubmit(event: KeyboardEvent<HTMLElement>) {
  if (event.key === "Enter" && (event.target as HTMLElement).tagName === "INPUT") {
    event.preventDefault();
  }
}

export function SectionError({ message }: { message?: string }) {
  if (!message) {
    return null;
  }
  return <p className="field-error">{message}</p>;
}

export function Calc({ label, value }: { label: string; value: string }) {
  return (
    <p className="calc-line">
      {label}: <strong>{value}</strong>
    </p>
  );
}

export function SkuSearch({
  label,
  tip,
  excludeId,
  onPick,
}: {
  label: string;
  tip?: string;
  excludeId?: string;
  onPick: (sku: SkuOption) => void;
}) {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SkuOption[]>([]);

  useEffect(() => {
    const text = query.trim();
    if (text.length < 1) {
      setHits([]);
      return;
    }
    let live = true;
    const timer = window.setTimeout(() => {
      searchSkus(text)
        .then((rows) => {
          if (live) {
            setHits(rows.filter((row) => row.id !== excludeId));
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
  }, [excludeId, query]);

  return (
    <div className="sku-search">
      <TextField label={label} tip={tip} placeholder="Search by SKU or name" value={query} onChange={setQuery} />
      {hits.length > 0 ? (
        <ul className="sku-hits">
          {hits.map((hit) => (
            <li key={hit.id}>
              <button
                type="button"
                onClick={() => {
                  onPick(hit);
                  setQuery("");
                  setHits([]);
                }}
              >
                {hit.sku} · {hit.name}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

type TaxedPriceFieldProps = {
  label: string;
  value: string;
  rate: number;
  taxName: string;
  includeFirst: boolean;
  error?: string;
  tip?: string;
  onChange: (incTax: string) => void;
};

export function TaxedPriceField({ label, value, rate, taxName, includeFirst, error, tip, onChange }: TaxedPriceFieldProps) {
  const [exDraft, setExDraft] = useState<string | null>(null);

  useEffect(() => {
    setExDraft(null);
  }, [rate]);

  const inc = Number(value);
  const exShown = exDraft ?? (value.trim() === "" || Number.isNaN(inc) ? "" : (inc / (1 + rate)).toFixed(2));
  const incField = (
    <TextField
      label={`${label} incl. ${taxName}`}
      type="number"
      inputMode="decimal"
      placeholder="0.00"
      value={value}
      error={includeFirst ? error : undefined}
      tip={includeFirst ? tip : undefined}
      onChange={(next) => {
        setExDraft(null);
        onChange(next);
      }}
    />
  );
  const exField = (
    <TextField
      label={`${label} excl. ${taxName}`}
      type="number"
      inputMode="decimal"
      placeholder="0.00"
      value={exShown}
      error={includeFirst ? undefined : error}
      tip={includeFirst ? undefined : tip}
      onChange={(next) => {
        setExDraft(next);
        const amount = Number(next);
        onChange(next.trim() === "" || Number.isNaN(amount) ? "" : (Math.round(amount * (1 + rate) * 100) / 100).toFixed(2));
      }}
    />
  );
  return <div className="form-row">{includeFirst ? [incField, exField] : [exField, incField]}</div>;
}
