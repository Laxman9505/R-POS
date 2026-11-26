import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Button, CheckboxField, SelectField, TextField } from "../../components/form-items";
import { Panel, ScreenLoader, Steps, useToast } from "../../components/ui";
import { FEATURE_MAP, filterOptions } from "../../constants/featureMap";
import { useFeatureAccess } from "../../hooks/useFeatureAccess";
import { readApiError } from "../../helpers/apiError";
import type { LabelFormData } from "../../services/formDataApi";
import { getLabelJob, getLabelSource, previewLabels, printLabels, type LabelPreview, type LabelSource } from "../../services/labelApi";
import { searchStockItems, type StockBatchOption } from "../../services/stockApi";
import { SkuSearch } from "../products/bits";
import { LabelCard, LabelSheet } from "./LabelCard";
import { buildLabelRequest, emptyLabelForm, formFromJob, lineDraft, sizeOf, STEPS, type LabelForm } from "./model";

const SOURCES: LabelSource[] = ["delivery", "transfer", "price_change"];
const PREVIEW_LIMIT = 12;

export function LabelMaker({ data }: { data: LabelFormData }) {
  const toast = useToast();
  const access = useFeatureAccess();
  const [params, setParams] = useSearchParams();
  const [form, setForm] = useState<LabelForm | null>(null);
  const [batches, setBatches] = useState<Record<string, StockBatchOption[]>>({});
  const [preview, setPreview] = useState<LabelPreview | null>(null);
  const [printed, setPrinted] = useState<{
    number: string;
    labels: number;
  } | null>(null);
  const [sheet, setSheet] = useState<LabelPreview | null>(null);
  const [busy, setBusy] = useState(false);
  const templates = useMemo(() => filterOptions(access, FEATURE_MAP.labels.templates, data.templates), [access, data]);

  useEffect(() => {
    let live = true;
    const start = async () => {
      const lookups = data;
      const allowed = filterOptions(access, FEATURE_MAP.labels.templates, lookups.templates);
      let next = emptyLabelForm(lookups, allowed);
      const source = params.get("source") as LabelSource | null;
      const id = params.get("id");
      const reprint = params.get("reprint");
      if (reprint) {
        next = formFromJob(await getLabelJob(reprint), next);
      } else if (source && id && SOURCES.includes(source)) {
        const found = await getLabelSource(source, id);
        next = {
          ...next,
          source,
          sourceNumber: found.number,
          locationId: found.locationId || next.locationId,
          lines: found.lines.map((line) => lineDraft(line)),
        };
      }
      if (live) {
        setForm(next);
      }
    };
    start().catch((error) => {
      if (live) {
        toast.error(readApiError(error));
      }
    });
    return () => {
      live = false;
    };
  }, [access, data, params, toast]);

  useEffect(() => {
    if (!form || form.template !== "expiry") {
      return;
    }
    const missing = [...new Set(form.lines.map((line) => line.variantId))].filter((id) => !batches[id]);
    if (missing.length === 0) {
      return;
    }
    Promise.all(missing.map((id) => searchStockItems("", id)))
      .then((found) =>
        setBatches((current) => ({
          ...current,
          ...Object.fromEntries(found.flat().map((item) => [item.variantId, item.batches])),
        })),
      )
      .catch((error) => toast.error(readApiError(error)));
  }, [batches, form, toast]);

  if (!form) {
    return <ScreenLoader label="Loading labels" />;
  }

  const lookups = data;
  const current = form;
  const size = sizeOf(lookups.sizes, current.size);
  const weighted = current.template === "weighted";
  const step = printed ? 4 : preview ? 3 : current.lines.length > 0 ? 2 : 1;

  function change(patch: Partial<LabelForm>) {
    setForm({ ...current, ...patch });
    setPreview(null);
    setPrinted(null);
  }

  function chooseTemplate(value: string) {
    const template = lookups.templates.find((item) => item.value === value);
    change({
      template: value,
      size: template?.defaultSize || current.size,
      fields: template?.fields || current.fields,
    });
  }

  function patchLine(key: string, values: Partial<LabelForm["lines"][number]>) {
    change({
      lines: current.lines.map((line) => (line.key === key ? { ...line, ...values } : line)),
    });
  }

  async function runPreview() {
    const built = buildLabelRequest(current);
    if (built.errors.length) {
      toast.error(built.errors[0]);
      return;
    }
    setBusy(true);
    try {
      const result = await previewLabels(built.request);
      setPreview(result);
      setPrinted(null);
      setForm({
        ...current,
        lines: current.lines.map((line) => {
          const item = result.items.find((entry) => entry.variantId === line.variantId);
          return item && !line.sku ? { ...line, sku: item.sku, name: item.name } : line;
        }),
      });
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setBusy(false);
    }
  }

  async function print() {
    if (!preview) {
      return;
    }
    const built = buildLabelRequest(current);
    setBusy(true);
    try {
      const job = await printLabels({
        ...built.request,
        printerId: current.printerId || null,
        source: current.source,
        sourceNumber: current.sourceNumber || null,
        reprintOf: current.reprintOf || null,
      });
      setSheet(preview);
      setPrinted({ number: job.number, labels: preview.totalLabels });
      window.setTimeout(() => {
        window.print();
        setSheet(null);
      }, 50);
      if (params.toString()) {
        setParams({}, { replace: true });
      }
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setBusy(false);
    }
  }

  const blocking = preview ? preview.items.some((item) => item.problems.length > 0) || preview.problems.length > 0 : true;
  const printers = lookups.printers.filter((printer) => printer.locationId === current.locationId);

  return (
    <div className="doc-case">
      <Steps steps={STEPS} current={step} />
      <Panel
        title="Choose products"
        note={
          current.sourceNumber ? `Loaded from ${current.sourceNumber}. Change quantities or add more items.` : "Search by SKU, name or barcode, then add what you want to print."
        }
        action={
          current.lines.length ? (
            <Button variant="secondary" onClick={() => change({ lines: [], source: "search", sourceNumber: "" })}>
              Clear
            </Button>
          ) : null
        }
      >
        <div className="form">
          {current.lines.map((line) => (
            <div className="form-row align-end" key={line.key}>
              <TextField
                label={line.sku ? `${line.sku} · ${line.name}` : "Labels for this item"}
                type="number"
                placeholder={current.labelsPerItem}
                tip="Empty uses labels per item."
                value={line.quantity}
                onChange={(quantity) => patchLine(line.key, { quantity })}
              />
              {weighted ? <TextField label="Weight (grams)" type="number" placeholder="750" value={line.grams} onChange={(grams) => patchLine(line.key, { grams })} /> : null}
              {current.template === "expiry" ? (
                <SelectField
                  label="Batch"
                  value={line.batchId}
                  placeholder="Choose a batch"
                  options={(batches[line.variantId] || []).map((batch) => ({
                    value: batch.id,
                    label: `${batch.lotCode}${batch.expiryDate ? ` · ${new Date(batch.expiryDate).toLocaleDateString()}` : ""}`,
                  }))}
                  onChange={(batchId) => patchLine(line.key, { batchId })}
                />
              ) : null}
              <div className="line-action">
                <button
                  type="button"
                  className="text-btn"
                  onClick={() =>
                    change({
                      lines: current.lines.filter((entry) => entry.key !== line.key),
                    })
                  }
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
          <SkuSearch
            label="Add an item"
            onPick={(hit) =>
              change({
                lines: [
                  ...current.lines,
                  {
                    ...lineDraft(
                      {
                        variantId: hit.id,
                        batchId: null,
                        quantity: null,
                        grams: null,
                      },
                      hit.sku,
                      hit.name,
                    ),
                  },
                ],
              })
            }
          />
        </div>
      </Panel>
      <Panel title="Label setup">
        <div className="form">
          <div className="form-row">
            <SelectField
              label="Store"
              tip="Prices come from this store's price books and today's offers."
              value={current.locationId}
              options={lookups.locations.map((location) => ({
                value: location.id,
                label: location.name,
              }))}
              onChange={(locationId) =>
                change({
                  locationId,
                  printerId: lookups.printers.find((printer) => printer.locationId === locationId)?.id || "",
                })
              }
            />
            <SelectField
              label="Label template"
              value={current.template}
              options={templates.map((item) => ({
                value: item.value,
                label: item.label,
              }))}
              onChange={chooseTemplate}
            />
          </div>
          <div className="form-row">
            {!weighted ? (
              <SelectField label="Barcode format" value={current.format} options={lookups.formats} onChange={(format) => change({ format: format as LabelForm["format"] })} />
            ) : (
              <SelectField label="Weighted barcode holds" value={current.embed} options={lookups.embeds} onChange={(embed) => change({ embed })} />
            )}
            <SelectField
              label="Label size"
              value={current.size}
              options={lookups.sizes.map((item) => ({
                value: item.value,
                label: item.label,
              }))}
              onChange={(value) => change({ size: value })}
            />
          </div>
          <div className="form-row">
            <TextField label="Labels per item" type="number" placeholder="1" value={current.labelsPerItem} onChange={(labelsPerItem) => change({ labelsPerItem })} />
            <TextField label="Copies" type="number" placeholder="1" value={current.copies} onChange={(copies) => change({ copies })} />
            <SelectField
              label="Label printer"
              tip="Label printers are set up in Settings › Printers. Printing goes through the browser's print dialog."
              value={current.printerId}
              options={[
                {
                  value: "",
                  label: printers.length ? "Choose in the print dialog" : "No label printer at this store",
                },
                ...printers.map((printer) => ({
                  value: printer.id,
                  label: printer.name,
                })),
              ]}
              onChange={(printerId) => change({ printerId })}
            />
          </div>
          <p className="form-subhead">Information shown</p>
          <div className="check-grid">
            {lookups.fields.map((field) => (
              <CheckboxField
                key={field.value}
                label={field.label}
                checked={current.fields.includes(field.value)}
                onChange={(checked) =>
                  change({
                    fields: checked ? [...current.fields, field.value] : current.fields.filter((entry) => entry !== field.value),
                  })
                }
              />
            ))}
          </div>
          {current.fields.includes("member_price") ? (
            <SelectField
              label="Member price group"
              tip="The member price is this customer group's special price on the SKU."
              value={current.memberGroupId}
              placeholder="Choose a customer group"
              options={lookups.customerGroups.map((group) => ({
                value: group.id,
                label: group.name,
              }))}
              onChange={(memberGroupId) => change({ memberGroupId })}
            />
          ) : null}
          {weighted ? <p className="calc-line">Prefix 20 holds the weight, prefix 21 the calculated price. The till reads the PLU and checks today's price.</p> : null}
          <div>
            <Button variant="primary" loading={busy} onClick={runPreview}>
              Preview labels
            </Button>
          </div>
        </div>
      </Panel>
      {preview ? (
        <Panel
          title="Preview"
          note={`${preview.items.length} ${preview.items.length === 1 ? "item" : "items"} · ${preview.totalLabels} labels. Prices are checked now; missing barcodes, missing prices and duplicate barcodes stop printing.`}
          action={
            <Button variant="primary" loading={busy} disabled={blocking} onClick={print}>
              Print {preview.totalLabels} labels
            </Button>
          }
        >
          {preview.problems.length || preview.items.some((item) => item.problems.length) ? (
            <ul className="offer-problems">
              {preview.problems.map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
              {preview.items.flatMap((item) => item.problems.map((problem) => <li key={`${item.variantId}-${item.batchId}-${problem}`}>{`${item.sku}: ${problem}`}</li>))}
            </ul>
          ) : null}
          {printed ? (
            <p className="calc-line">{`${printed.number} recorded · ${printed.labels} labels sent to the print dialog. Reprint it any time from Print history.`}</p>
          ) : null}
          <div className="label-previews">
            {preview.items.slice(0, PREVIEW_LIMIT).map((item) => (
              <div className="label-preview" key={`${item.variantId}-${item.batchId}`}>
                <LabelCard item={item} size={size} format={current.format} fields={current.fields} weighted={weighted} />
                <span className="cell-sub">
                  {item.sku} · {item.quantity} {item.quantity === 1 ? "label" : "labels"}
                  {item.saleName ? ` · ${item.saleName}` : ""}
                </span>
              </div>
            ))}
          </div>
          {preview.items.length > PREVIEW_LIMIT ? <p className="calc-line">{`Showing the first ${PREVIEW_LIMIT} items. All ${preview.items.length} print.`}</p> : null}
        </Panel>
      ) : null}
      {sheet ? <LabelSheet items={sheet.items} size={size} format={current.format} fields={current.fields} weighted={weighted} copies={Number(current.copies) || 1} /> : null}
    </div>
  );
}
