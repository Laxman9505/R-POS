import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button, CheckboxField, Switch, TextField } from "../../components/form-items";
import { ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { useLocationAccess } from "../../hooks/useLocationAccess";
import { getTaxSettings, saveTaxSettings, type TaxSettings as TaxSettingsRecord } from "../../services/settingsApi";
import { duplicateIndexes, lineKey } from "./model";

type RateRow = {
  key: string;
  id?: string;
  name: string;
  ratePercent: string;
  isDefault: boolean;
  skuCount: number;
};

function skus(count: number) {
  return count === 1 ? "1 SKU" : `${count.toLocaleString()} SKUs`;
}

function rowsFrom(record: TaxSettingsRecord): RateRow[] {
  return record.rates.map((rate) => ({
    key: rate.id,
    id: rate.id,
    name: rate.name,
    ratePercent: String(Number(rate.ratePercent)),
    isDefault: rate.id === record.defaultTaxClassId,
    skuCount: rate.skuCount,
  }));
}

export function TaxSettings() {
  const locationAccess = useLocationAccess();
  const toast = useToast();
  const [taxName, setTaxName] = useState("GST");
  const [registered, setRegistered] = useState(true);
  const [pricesIncludeTax, setPricesIncludeTax] = useState(true);
  const [rates, setRates] = useState<RateRow[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const canEdit = locationAccess.all;

  function load(record: TaxSettingsRecord) {
    setTaxName(record.taxName);
    setRegistered(record.registered);
    setPricesIncludeTax(record.pricesIncludeTax);
    setRates(rowsFrom(record));
  }

  useEffect(() => {
    let live = true;
    getTaxSettings()
      .then((record) => {
        if (live) {
          load(record);
          setReady(true);
        }
      })
      .catch((error) => {
        if (live) {
          toast.error(readApiError(error));
          setReady(true);
        }
      });
    return () => {
      live = false;
    };
  }, [toast]);

  function patch(key: string, change: Partial<RateRow>) {
    setRates(rates.map((row) => (row.key === key ? { ...row, ...change } : row)));
  }

  function changeRegistered(value: boolean) {
    setRegistered(value);
    if (!value) {
      const zero = rates.find((row) => Number(row.ratePercent) === 0);
      if (zero) {
        setRates(rates.map((row) => ({ ...row, isDefault: row.key === zero.key })));
      }
    }
  }

  function submit() {
    const next: Record<string, string> = {};
    if (rates.length === 0) {
      next.list = "Keep at least one rate.";
    } else if (rates.filter((row) => row.isDefault).length !== 1) {
      next.list = "Choose one default rate for new items.";
    }
    const duplicates = duplicateIndexes(rates.map((row) => row.name));
    rates.forEach((row, index) => {
      const rate = Number(row.ratePercent);
      if (!row.name.trim()) {
        next[`${row.key}-name`] = "Rate name is required.";
      } else if (row.name.trim().length > 60) {
        next[`${row.key}-name`] = "Rate name is too long.";
      } else if (duplicates.has(index)) {
        next[`${row.key}-name`] = "Each rate must be unique.";
      }
      if (row.ratePercent.trim() === "" || Number.isNaN(rate) || rate < 0 || rate > 100) {
        next[`${row.key}-rate`] = "Enter a rate between 0 and 100.";
      }
      if (!registered && row.isDefault && rate > 0) {
        next.list = `You are not registered for ${taxName}, so new items must default to a 0% rate.`;
      }
    });
    setErrors(next);
    if (Object.keys(next).length > 0) {
      return;
    }
    setSaving(true);
    saveTaxSettings({
      registered,
      pricesIncludeTax,
      rates: rates.map((row) => ({ id: row.id, name: row.name.trim(), ratePercent: Number(row.ratePercent), isDefault: row.isDefault })),
    })
      .then((record) => {
        load(record);
        toast.success(`${taxName} settings saved.`);
      })
      .catch((error) => toast.error(readApiError(error)))
      .finally(() => setSaving(false));
  }

  if (!ready) {
    return <ScreenLoader label="Loading tax settings" />;
  }

  const stillCharging = rates.filter((row) => row.id && Number(row.ratePercent) > 0 && row.skuCount > 0);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div className="list-tools">
        <p className="calc-line">How {taxName} works in your business: whether you charge it, how prices are typed, and the rates items can use.</p>
        {canEdit ? (
          <Button variant="primary" type="submit" loading={saving}>
            Save
          </Button>
        ) : null}
      </div>
      <section className="editor-panel tax-settings">
        <div className="form setup-form">
          <p className="form-subhead">Registration</p>
          <Switch
            label={`Registered for ${taxName}`}
            hint={registered ? `Prices include ${taxName} and receipts show it.` : `You don't charge ${taxName}. New items start ${rates.find((row) => Number(row.ratePercent) === 0)?.name ?? "at 0%"}.`}
            checked={registered}
            disabled={!canEdit}
            onChange={changeRegistered}
          />
          {!registered && stillCharging.length > 0 ? (
            <div className="notice-row">
              <p>
                {stillCharging.map((row, index) => (
                  <span key={row.key}>
                    {index > 0 ? " · " : ""}
                    {skus(row.skuCount)} still use {row.name}.{" "}
                    <Link to={`/products?taxClassId=${row.id}`}>Show them</Link>
                  </span>
                ))}{" "}
                Select them in the product list and use Bulk actions › Change tax class.
              </p>
            </div>
          ) : null}

          <p className="form-subhead">Typing prices</p>
          <div className="choice-cards" role="radiogroup" aria-label="How prices are typed">
            {[
              { value: true, title: `Including ${taxName}`, text: "What the customer pays. Best for shops." },
              { value: false, title: `Excluding ${taxName}`, text: `The amount before ${taxName}. Handy if your price lists are ex ${taxName}.` },
            ].map((option) => (
              <label key={String(option.value)} className={pricesIncludeTax === option.value ? "choice-card is-active" : "choice-card"}>
                <input type="radio" name="prices-include-tax" checked={pricesIncludeTax === option.value} disabled={!canEdit} onChange={() => setPricesIncludeTax(option.value)} />
                <span>
                  <strong>{option.title}</strong>
                  <span>{option.text}</span>
                </span>
              </label>
            ))}
          </div>
          <p className="calc-line">Both amounts are shown side by side on the item. This picks the one you type first. Prices are always saved including {taxName}.</p>

          <p className="form-subhead">Rates</p>
          {errors.list ? <p className="field-error">{errors.list}</p> : null}
          {rates.map((row) => (
            <div className="line-card" key={row.key}>
              <div className="setup-row">
                <div className="form-row">
                  <TextField label="Name" placeholder={`${taxName} 10%`} maxLength={60} value={row.name} error={errors[`${row.key}-name`]} onChange={(name) => patch(row.key, { name })} />
                  <TextField label="Rate %" type="number" inputMode="decimal" placeholder="10" value={row.ratePercent} error={errors[`${row.key}-rate`]} onChange={(ratePercent) => patch(row.key, { ratePercent })} />
                </div>
                <div className="line-card-actions">
                  {canEdit && row.skuCount === 0 && rates.length > 1 ? (
                    <button type="button" className="text-btn" onClick={() => setRates(rates.filter((item) => item.key !== row.key))}>
                      Remove
                    </button>
                  ) : null}
                </div>
              </div>
              <div className="form-row align-end">
                <CheckboxField label="Default for new items" checked={row.isDefault} onChange={() => setRates(rates.map((item) => ({ ...item, isDefault: item.key === row.key })))} />
                <p className="calc-line">{row.skuCount > 0 ? `Used by ${skus(row.skuCount)}. Changing the rate keeps their prices and changes the ${taxName} inside them.` : "Not used yet."}</p>
              </div>
            </div>
          ))}
          {canEdit ? (
            <Button variant="secondary" onClick={() => setRates([...rates, { key: lineKey(), name: "", ratePercent: "", isDefault: false, skuCount: 0 }])}>
              Add rate
            </Button>
          ) : null}
        </div>
      </section>
    </form>
  );
}
