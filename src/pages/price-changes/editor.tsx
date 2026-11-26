import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button, CellInput, SelectField, TextAreaField, TextField } from "../../components/form-items";
import { PageHeading, Panel, ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { getPriceChangeFormData, type PriceChangeFormData } from "../../services/formDataApi";
import {
  applyPriceChange,
  createPriceChange,
  getPriceChange,
  previewPriceChange,
  schedulePriceChange,
  searchPriceChangeItems,
  updatePriceChange,
  type PriceChange,
  type PriceChangeItem,
  type PriceChangeLine,
  type PriceChangeSave,
} from "../../services/priceChangeApi";
import { isoFrom, moneyText } from "../inventory/model";
import { emptyRule, overrideError, percentText, PRICE_CHANGES, ruleError, ruleFromRecord, storePriceText, type ChosenItem, type RuleForm } from "./model";

const PREVIEW_DELAY = 400;

export default function PriceChangeEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [data, setData] = useState<PriceChangeFormData | null>(null);
  const [record, setRecord] = useState<PriceChange | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let live = true;
    Promise.all([getPriceChangeFormData(), id ? getPriceChange(id) : Promise.resolve(null)])
      .then(([lookups, change]) => {
        if (!live) {
          return;
        }
        if (change && change.status !== "draft" && change.status !== "scheduled") {
          navigate(`${PRICE_CHANGES}/${change.id}`, { replace: true });
          return;
        }
        setData(lookups);
        setRecord(change);
        setReady(true);
      })
      .catch((error) => {
        if (live) {
          toast.error(readApiError(error));
          navigate(PRICE_CHANGES);
        }
      });
    return () => {
      live = false;
    };
  }, [id, navigate, toast]);

  if (!ready || !data) {
    return <ScreenLoader label="Loading price change" />;
  }
  return <PriceChangeBuilder key={record?.id || "new"} data={data} record={record} />;
}

function PriceChangeBuilder({ data, record }: { data: PriceChangeFormData; record: PriceChange | null }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [filter, setFilter] = useState({ searchKeywords: "", categoryId: "", brandId: "", supplierId: "" });
  const [found, setFound] = useState<PriceChangeItem[]>([]);
  const [chosen, setChosen] = useState<ChosenItem[]>(() => record?.lines.map((line) => ({ variantId: line.variantId, sku: line.sku, name: line.name, priceIncTax: line.currentPrice })) ?? []);
  const [overrides, setOverrides] = useState<Record<string, string>>(() =>
    Object.fromEntries((record?.lines ?? []).filter((line) => line.isOverride).map((line) => [line.variantId, String(line.priceAfter)])),
  );
  const [rule, setRule] = useState<RuleForm>(() => (record ? ruleFromRecord(record) : emptyRule()));
  const [preview, setPreview] = useState<PriceChangeLine[]>([]);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleTime, setScheduleTime] = useState("06:00");
  const chosenIds = useMemo(() => new Set(chosen.map((item) => item.variantId)), [chosen]);
  const problem = ruleError(rule) || overrideError(overrides);

  useEffect(() => {
    if (chosen.length === 0 || problem) {
      setPreview([]);
      return;
    }
    let live = true;
    const timer = window.setTimeout(() => {
      previewPriceChange({ direction: rule.direction, method: rule.method, amount: Number(rule.amount), rounding: rule.rounding, lines: lines() })
        .then((rows) => {
          if (live) {
            setPreview(rows);
          }
        })
        .catch((error) => {
          if (live) {
            toast.error(readApiError(error));
          }
        });
    }, PREVIEW_DELAY);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [chosen, overrides, rule, problem, toast]);

  function lines() {
    return chosen.map((item) => {
      const value = (overrides[item.variantId] ?? "").trim();
      return { variantId: item.variantId, priceAfter: value === "" ? null : Number(value) };
    });
  }

  async function search() {
    setSearching(true);
    try {
      setFound(await searchPriceChangeItems(filter));
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setSearching(false);
    }
  }

  function choose(items: PriceChangeItem[]) {
    setChosen([...chosen, ...items.filter((item) => !chosenIds.has(item.variantId)).map((item) => ({ variantId: item.variantId, sku: item.sku, name: item.name, priceIncTax: item.priceIncTax }))]);
  }

  async function save(): Promise<PriceChange | null> {
    if (chosen.length === 0) {
      toast.error("Choose at least one product.");
      return null;
    }
    if (problem) {
      toast.error(problem);
      return null;
    }
    const unpriced = preview.find((line) => line.priceAfter <= 0 && !overrides[line.variantId]);
    if (unpriced) {
      toast.error(`${unpriced.sku} would be $0.00. Lower the change or type a price for it.`);
      return null;
    }
    const request: PriceChangeSave = {
      direction: rule.direction,
      method: rule.direction === "set" ? "amount" : rule.method,
      amount: Number(rule.amount),
      rounding: rule.rounding,
      reason: rule.reason,
      note: rule.note.trim() || null,
      lines: lines(),
    };
    setSaving(true);
    try {
      return record ? await updatePriceChange(record.id, request) : await createPriceChange(request);
    } catch (error) {
      toast.error(readApiError(error));
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function finish(action: "draft" | "apply" | "schedule") {
    let effectiveAt: string | null = null;
    if (action === "schedule") {
      effectiveAt = isoFrom(scheduleDate, scheduleTime);
      if (!effectiveAt || new Date(effectiveAt) <= new Date()) {
        toast.error("Choose a time in the future, or apply the change now.");
        return;
      }
    }
    const saved = await save();
    if (!saved) {
      return;
    }
    setSaving(true);
    try {
      const result = action === "apply" ? await applyPriceChange(saved.id) : action === "schedule" && effectiveAt ? await schedulePriceChange(saved.id, effectiveAt) : saved;
      toast.success(action === "apply" ? `${result.number} applied. ${result.lines.length} prices changed.` : action === "schedule" ? `${result.number} scheduled.` : `${result.number} saved as a draft.`);
      navigate(`${PRICE_CHANGES}/${result.id}`);
    } catch (error) {
      toast.error(readApiError(error));
      navigate(`${PRICE_CHANGES}/${saved.id}`);
    } finally {
      setSaving(false);
    }
  }

  const impact = preview.reduce((sum, line) => sum + line.priceAfter - line.priceBefore, 0);
  const withStorePrices = preview.filter((line) => line.storePrices > 0).length;
  const categoryOptions = data.categories.map((item) => ({ value: item.id, label: item.parentName ? `${item.parentName} › ${item.name}` : item.name }));

  return (
    <>
      <PageHeading
        backTo={record ? `${PRICE_CHANGES}/${record.id}` : PRICE_CHANGES}
        backLabel={record ? record.number : "Bulk sales price change"}
        title={record ? `Edit ${record.number}` : "New price change"}
        context="Changes each SKU's own selling price, used at every store unless a price book sets another."
        action={
          <>
            <Button variant="secondary" loading={saving} onClick={() => finish("draft")}>
              Save draft
            </Button>
            <Button variant="primary" loading={saving} onClick={() => finish("apply")}>
              Apply now
            </Button>
          </>
        }
      />
      <div className="doc-case">
        <Panel title="Choose products" note="Filter, then add the products you want to change.">
          <div className="form">
            <div className="form-row align-end">
              <TextField label="Search" placeholder="SKU, name or barcode" value={filter.searchKeywords} onChange={(searchKeywords) => setFilter({ ...filter, searchKeywords })} />
              <SelectField label="Category" value={filter.categoryId} options={[{ value: "", label: "All categories" }, ...categoryOptions]} onChange={(categoryId) => setFilter({ ...filter, categoryId })} />
              <SelectField label="Brand" value={filter.brandId} options={[{ value: "", label: "All brands" }, ...data.brands.map((item) => ({ value: item.id, label: item.name }))]} onChange={(brandId) => setFilter({ ...filter, brandId })} />
              <SelectField
                label="Supplier"
                value={filter.supplierId}
                options={[{ value: "", label: "All suppliers" }, ...data.suppliers.map((item) => ({ value: item.id, label: item.name }))]}
                onChange={(supplierId) => setFilter({ ...filter, supplierId })}
              />
              <div className="line-action">
                <Button variant="secondary" loading={searching} onClick={search}>
                  Find
                </Button>
              </div>
            </div>
            {found.length > 0 ? (
              <>
                <div className="list-tools">
                  <p className="calc-line">{`${found.length} found${found.length >= 500 ? " (first 500)" : ""}`}</p>
                  <Button variant="secondary" onClick={() => choose(found)}>
                    Add all found
                  </Button>
                </div>
                <div className="table-wrap">
                  <table className="record-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Category</th>
                        <th>Price</th>
                        <th aria-label="Action" />
                      </tr>
                    </thead>
                    <tbody>
                      {found.slice(0, 50).map((item) => (
                        <tr key={item.variantId}>
                          <td>
                            <span className="cell-strong">{item.name}</span>
                            <span className="cell-sub">{item.sku}</span>
                          </td>
                          <td>{item.categoryName || "—"}</td>
                          <td>{moneyText(item.priceIncTax)}</td>
                          <td>
                            {chosenIds.has(item.variantId) ? (
                              <span className="cell-sub">Added</span>
                            ) : (
                              <button type="button" className="text-btn" onClick={() => choose([item])}>
                                Add
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : null}
          </div>
        </Panel>
        <Panel title="Price rule">
          <div className="form">
            <div className="form-row">
              <SelectField label="Change" value={rule.direction} options={data.directions} onChange={(direction) => setRule({ ...rule, direction })} />
              {rule.direction !== "set" ? <SelectField label="By" value={rule.method} options={data.methods} onChange={(method) => setRule({ ...rule, method })} /> : null}
              <TextField
                label={rule.direction === "set" ? "New selling price" : rule.method === "percent" ? "Change percentage" : "Change amount"}
                type="number"
                placeholder={rule.direction === "set" ? "0.00" : "10"}
                value={rule.amount}
                error={ruleError(rule) || undefined}
                onChange={(amount) => setRule({ ...rule, amount })}
              />
              <SelectField label="Rounding" value={rule.rounding} options={data.roundings} onChange={(rounding) => setRule({ ...rule, rounding })} />
            </div>
            <div className="form-row">
              <SelectField label="Reason" value={rule.reason} options={data.reasons} onChange={(reason) => setRule({ ...rule, reason })} />
            </div>
            <TextAreaField label="Note (optional)" placeholder="Supplier price list from 1 December." value={rule.note} onChange={(note) => setRule({ ...rule, note })} />
          </div>
        </Panel>
        <Panel
          title="Preview"
          note={
            chosen.length === 0
              ? "Add products to see the new prices."
              : `${chosen.length} products · total change ${impact >= 0 ? "+" : ""}${moneyText(impact)} across one of each. Type a new price on any line to override the rule.`
          }
        >
          {chosen.length > 0 ? (
            <div className="table-wrap">
              <table className="record-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Now</th>
                    <th>New price</th>
                    <th>Margin</th>
                    <th aria-label="Action" />
                  </tr>
                </thead>
                <tbody>
                  {chosen.map((item) => {
                    const line = preview.find((entry) => entry.variantId === item.variantId);
                    return (
                      <tr key={item.variantId}>
                        <td>
                          <span className="cell-strong">{item.name}</span>
                          <span className="cell-sub">{line && line.storePrices > 0 ? `${item.sku} · ${storePriceText(line.storePrices)}` : item.sku}</span>
                        </td>
                        <td>{moneyText(line?.priceBefore ?? item.priceIncTax)}</td>
                        <td>
                          <CellInput
                            label={`New price for ${item.sku}`}
                            placeholder={line ? line.priceAfter.toFixed(2) : "—"}
                            value={overrides[item.variantId] ?? ""}
                            onChange={(value) => setOverrides({ ...overrides, [item.variantId]: value })}
                          />
                          {line && line.priceAfter <= 0 && !overrides[item.variantId] ? <span className="pill pill-bad">Would be $0.00</span> : null}
                        </td>
                        <td>{line ? `${percentText(line.marginBefore)} → ${percentText(line.marginAfter)}` : "—"}</td>
                        <td>
                          <button
                            type="button"
                            className="text-btn"
                            onClick={() => {
                              setChosen(chosen.filter((entry) => entry.variantId !== item.variantId));
                              const { [item.variantId]: _removed, ...rest } = overrides;
                              setOverrides(rest);
                            }}
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : null}
          {withStorePrices > 0 ? (
            <p className="calc-line">{`${withStorePrices} of these products have their own price at some stores in Head office › Price books. This change does not touch those store prices.`}</p>
          ) : null}
        </Panel>
        <Panel title="Schedule instead" note="Pick a time to apply the change automatically, for example before the store opens.">
          <div className="form-row align-end">
            <TextField label="Date" type="date" value={scheduleDate} onChange={setScheduleDate} />
            <TextField label="Time" type="time" value={scheduleTime} onChange={setScheduleTime} />
            <div className="line-action">
              <Button variant="secondary" loading={saving} onClick={() => finish("schedule")}>
                Schedule
              </Button>
            </div>
          </div>
        </Panel>
      </div>
    </>
  );
}
