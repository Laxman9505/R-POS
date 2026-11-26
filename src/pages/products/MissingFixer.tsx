import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Button, TextField } from "../../components/form-items";
import { PageLoader, Sheet, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { fixMissing, listMissing, type MissingFilter, type MissingRow, type MissingRule } from "../../services/missingDetailApi";
import { moneyText } from "./model";

type MissingFixerProps = {
  open: boolean;
  rule: MissingRule;
  filter: Omit<MissingFilter, "page" | "pageSize" | "sort" | "code">;
  onClose: () => void;
  onFixed: () => void;
};

export const FIELD_LABELS: Record<string, string> = {
  price: "Selling price (incl. tax)",
  cost: "Unit cost (ex tax)",
  barcode: "Barcode",
};

export function fixPlaceholder(fix: string) {
  return fix === "barcode" ? "Scan or type it" : "$0.00";
}

export function currentValue(rule: MissingRule, row: MissingRow) {
  if (rule.fix === "price") {
    return `Now ${moneyText(row.sellPriceIncTax)}${row.costExTax ? ` · cost ${moneyText(row.costExTax)} ex tax` : ""}`;
  }
  if (rule.fix === "cost") {
    return `Selling price ${moneyText(row.sellPriceIncTax)}`;
  }
  return row.detail ?? "";
}

export function MissingFixer({ open, rule, filter, onClose, onFixed }: MissingFixerProps) {
  const toast = useToast();
  const [rows, setRows] = useState<MissingRow[]>([]);
  const [total, setTotal] = useState(0);
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState(0);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    return listMissing({ ...filter, code: rule.code, page: 1, pageSize: 100, searchKeywords: filter.searchKeywords ?? "", sort: "" })
      .then((result) => {
        setRows(result.data.filter((row) => !(rule.fix === "cost" && row.costLocked)));
        setTotal(result.total);
      })
      .catch((reason) => toast.error(readApiError(reason)))
      .finally(() => setLoading(false));
  }, [filter, rule, toast]);

  useEffect(() => {
    if (!open) {
      return;
    }
    setIndex(0);
    setDone(0);
    setValue("");
    setError("");
    void load();
  }, [open, load]);

  const row = rows[index];

  function next() {
    setValue("");
    setError("");
    setIndex((current) => current + 1);
  }

  async function save(event?: FormEvent) {
    event?.preventDefault();
    if (!row?.variantId) {
      return;
    }
    if (!value.trim()) {
      setError(rule.fix === "barcode" ? "Enter a barcode." : "Enter an amount.");
      return;
    }
    setSaving(true);
    try {
      await fixMissing({ productId: row.productId, variantId: row.variantId, code: rule.code, value: value.trim() });
      setDone((current) => current + 1);
      onFixed();
      next();
    } catch (reason) {
      setError(readApiError(reason));
    } finally {
      setSaving(false);
    }
  }

  const finished = !loading && !row;

  return (
    <Sheet
      open={open}
      title={`Fix: ${rule.label.toLowerCase()}`}
      description={rule.reason}
      onClose={onClose}
      footer={
        finished ? (
          <Button variant="primary" onClick={onClose}>
            Done
          </Button>
        ) : (
          <>
            <Button variant="secondary" disabled={saving || !row} onClick={next}>
              Skip
            </Button>
            <Button variant="primary" loading={saving} disabled={!row} onClick={() => void save()}>
              Save and next
            </Button>
          </>
        )
      }
    >
      {loading ? <PageLoader /> : null}
      {finished ? (
        <div className="fixer-done">
          <h3>{done > 0 ? `${done} fixed.` : "Nothing left here."}</h3>
          <p>{index > done ? "The ones you skipped are still on the list." : "This list is clear for now."}</p>
        </div>
      ) : null}
      {!loading && row ? (
        <form className="fixer" onSubmit={save}>
          <p className="fixer-progress">
            Item {index + 1} of {Math.min(rows.length, total).toLocaleString()}
            {total > rows.length ? ` (first ${rows.length} of ${total.toLocaleString()})` : ""}
          </p>
          <div className="fixer-item">
            <strong>{row.productName}</strong>
            <span>{[row.sku, row.categoryName, row.brandName].filter(Boolean).join(" · ")}</span>
            <span>{currentValue(rule, row)}</span>
          </div>
          <TextField
            key={`${row.variantId}-${index}`}
            label={FIELD_LABELS[rule.fix] ?? rule.label}
            type={rule.fix === "barcode" ? "text" : "number"}
            inputMode={rule.fix === "barcode" ? "numeric" : "decimal"}
            placeholder={fixPlaceholder(rule.fix)}
            autoFocus
            value={value}
            error={error}
            onChange={setValue}
          />
          <button type="submit" hidden />
        </form>
      ) : null}
    </Sheet>
  );
}
