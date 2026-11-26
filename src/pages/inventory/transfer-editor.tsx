import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { EditorScreen } from "../../components/catalogue/EditorScreen";
import { Button, SelectField, TextAreaField, TextField } from "../../components/form-items";
import { ConfirmDialog, ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { AreaSelect, areaChoices, hasAreas } from "../../components/catalogue/AreaSelect";
import { getStockTransferFormData, type StockTransferFormData } from "../../services/formDataApi";
import {
  cancelStockTransfer,
  createStockTransfer,
  getStockTransfer,
  getStockTransferSuggestions,
  searchStockTransferItems,
  sendStockTransfer,
  updateStockTransfer,
  type StockTransfer,
  type StockTransferItem,
  type StockTransferSave,
  type StockTransferSuggestion,
} from "../../services/stockTransferApi";
import { TransferItemSearch } from "./bits";
import {
  batchLabel,
  dateTimeInput,
  isoFrom,
  fullestArea,
  lineAvailable,
  placeAvailable,
  quantityText,
  TRANSFER_EDITABLE,
  TRANSFER_STATUS,
  transferLineFrom,
  transferPolicy,
  TRANSFERS,
  type TransferLineDraft,
} from "./model";
import { TransferCase } from "./TransferCase";
import { readWorkingLocation } from "../../helpers/workingLocation";

type TransferForm = {
  fromLocationId: string;
  toLocationId: string;
  dispatch: "now" | "schedule";
  scheduleDate: string;
  scheduleTime: string;
  expectedDate: string;
  expectedTime: string;
  deliveryMethod: string;
  carrier: string;
  notes: string;
  lines: TransferLineDraft[];
};

export default function TransferEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [data, setData] = useState<StockTransferFormData | null>(null);
  const [record, setRecord] = useState<StockTransfer | null>(null);
  const [items, setItems] = useState<StockTransferItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let live = true;
    setReady(false);
    (async () => {
      const [lookups, transfer] = await Promise.all([getStockTransferFormData(), id ? getStockTransfer(id) : Promise.resolve(null)]);
      const editable = transfer && TRANSFER_EDITABLE.includes(transfer.status);
      const variantIds = editable ? [...new Set(transfer.lines.map((line) => line.variantId))] : [];
      const found = editable ? await Promise.all(variantIds.map((variantId) => searchStockTransferItems(transfer.fromLocationId, transfer.toLocationId, "", variantId))) : [];
      return { lookups, transfer, found: found.flat() };
    })()
      .then(({ lookups, transfer, found }) => {
        if (live) {
          setData(lookups);
          setRecord(transfer);
          setItems(found);
          setReady(true);
        }
      })
      .catch((error) => {
        if (live) {
          toast.error(readApiError(error));
          navigate(TRANSFERS);
        }
      });
    return () => {
      live = false;
    };
  }, [id, navigate, toast]);

  if (!ready || !data) {
    return <ScreenLoader label="Loading stock transfer" />;
  }
  if (record && !TRANSFER_EDITABLE.includes(record.status)) {
    return <TransferCase transfer={record} data={data} onChange={setRecord} />;
  }
  return <TransferBuilder key={record?.id || "new"} data={data} record={record} items={items} onSaved={setRecord} />;
}

function initialForm(data: StockTransferFormData, record: StockTransfer | null, items: StockTransferItem[], schedule: boolean): TransferForm {
  if (record) {
    const scheduled = dateTimeInput(record.scheduledFor);
    const expected = dateTimeInput(record.expectedAt);
    return {
      fromLocationId: record.fromLocationId,
      toLocationId: record.toLocationId,
      dispatch: record.scheduledFor ? "schedule" : "now",
      scheduleDate: scheduled.date,
      scheduleTime: scheduled.time,
      expectedDate: expected.date,
      expectedTime: expected.time,
      deliveryMethod: record.deliveryMethod,
      carrier: record.carrier || "",
      notes: record.notes || "",
      lines: record.lines.map((line) => {
        const item = items.find((entry) => entry.variantId === line.variantId);
        return item
          ? transferLineFrom(item, String(line.quantity), line.batchId, line.fromAreaId, line.toAreaId)
          : {
              key: line.id,
              variantId: line.variantId,
              sku: line.sku,
              name: line.productName,
              sellingUnit: line.sellingUnit,
              trackBatches: line.trackBatches,
              batches: [],
              availableWithoutBatch: 0,
              destinationOnHand: 0,
              places: [],
              batchId: line.batchId || "",
              fromAreaId: line.fromAreaId || "",
              toAreaId: line.toAreaId || "",
              quantity: String(line.quantity),
            };
      }),
    };
  }
  const owned = data.locations.filter((location) => location.ownership !== "franchise");
  const from =
    data.locations.find((location) => location.id === readWorkingLocation()) ||
    owned.find((location) => location.type === "warehouse") ||
    owned.find((location) => location.isPrimary) ||
    owned[0] ||
    data.locations.find((location) => location.isPrimary) ||
    data.locations[0];
  const to = data.destinations.find((location) => location.id !== from?.id && !transferPolicy(from, location)?.blocked);
  return {
    fromLocationId: from?.id || "",
    toLocationId: to?.id || "",
    dispatch: schedule ? "schedule" : "now",
    scheduleDate: "",
    scheduleTime: "09:00",
    expectedDate: "",
    expectedTime: "",
    deliveryMethod: data.deliveryMethods[0]?.value || "",
    carrier: "",
    notes: "",
    lines: [],
  };
}

function TransferBuilder({
  data,
  record,
  items,
  onSaved,
}: {
  data: StockTransferFormData;
  record: StockTransfer | null;
  items: StockTransferItem[];
  onSaved: (transfer: StockTransfer) => void;
}) {
  const navigate = useNavigate();
  const toast = useToast();
  const [params] = useSearchParams();
  const [form, setForm] = useState<TransferForm>(() => initialForm(data, record, items, params.get("dispatch") === "schedule"));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [suggestions, setSuggestions] = useState<StockTransferSuggestion[]>([]);
  const [unranged, setUnranged] = useState<StockTransferItem | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const from = data.locations.find((location) => location.id === form.fromLocationId);
  const to = data.destinations.find((location) => location.id === form.toLocationId);
  const fromAreas = hasAreas(data.areas, form.fromLocationId);
  const policy = transferPolicy(from, to);

  useEffect(() => {
    const variantId = params.get("variantId");
    if (record || !variantId || !form.fromLocationId) {
      return;
    }
    searchStockTransferItems(form.fromLocationId, form.toLocationId || null, "", variantId)
      .then((found) => found.forEach((item) => addItem(item)))
      .catch((error) => toast.error(readApiError(error)));
  }, []);

  useEffect(() => {
    if (!form.fromLocationId || !form.toLocationId || form.fromLocationId === form.toLocationId) {
      setSuggestions([]);
      return;
    }
    let live = true;
    getStockTransferSuggestions(form.fromLocationId, form.toLocationId)
      .then((rows) => {
        if (live) {
          setSuggestions(rows);
        }
      })
      .catch(() => {
        if (live) {
          setSuggestions([]);
        }
      });
    return () => {
      live = false;
    };
  }, [form.fromLocationId, form.toLocationId]);

  function set<K extends keyof TransferForm>(key: K, value: TransferForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function patchLine(key: string, values: Partial<TransferLineDraft>) {
    setForm((current) => ({ ...current, lines: current.lines.map((line) => (line.key === key ? { ...line, ...values } : line)) }));
  }

  async function refreshLines(fromLocationId: string, toLocationId: string, sameSource: boolean, sameDestination: boolean) {
    if (!fromLocationId || form.lines.length === 0) {
      return;
    }
    try {
      const found = (
        await Promise.all([...new Set(form.lines.map((line) => line.variantId))].map((variantId) => searchStockTransferItems(fromLocationId, toLocationId || null, "", variantId)))
      ).flat();
      setForm((current) => ({
        ...current,
        lines: current.lines.map((line) => {
          const item = found.find((entry) => entry.variantId === line.variantId);
          if (!item) {
            return line;
          }
          const batchId = item.batches.some((batch) => batch.id === line.batchId) ? line.batchId : undefined;
          const fromAreaId = sameSource && item.places.some((place) => (place.areaId || "") === line.fromAreaId && (place.batchId || "") === (batchId || "")) ? line.fromAreaId : undefined;
          return { ...transferLineFrom(item, line.quantity, batchId, fromAreaId, sameDestination ? line.toAreaId : null), key: line.key };
        }),
      }));
    } catch (error) {
      toast.error(readApiError(error));
    }
  }

  function chooseRoute(fromLocationId: string, toLocationId: string) {
    const sameSource = fromLocationId === form.fromLocationId;
    const sameDestination = toLocationId === form.toLocationId;
    setForm((current) => ({ ...current, fromLocationId, toLocationId }));
    void refreshLines(fromLocationId, toLocationId, sameSource, sameDestination);
  }

  function addItem(item: StockTransferItem, quantity = "") {
    setForm((current) =>
      current.lines.some((line) => line.variantId === item.variantId && quantity === "") ? current : { ...current, lines: [...current.lines, transferLineFrom(item, quantity)] },
    );
  }

  function pick(item: StockTransferItem) {
    if (!item.rangedAtDestination) {
      setUnranged(item);
      return;
    }
    addItem(item);
  }

  async function applySuggestion() {
    try {
      const found = await Promise.all(suggestions.map((row) => searchStockTransferItems(form.fromLocationId, form.toLocationId, "", row.variantId)));
      const lines = found.flat().map((item) => transferLineFrom(item, String(suggestions.find((row) => row.variantId === item.variantId)?.quantity || "")));
      setForm((current) => ({ ...current, lines: [...current.lines.filter((line) => !lines.some((entry) => entry.variantId === line.variantId)), ...lines] }));
    } catch (error) {
      toast.error(readApiError(error));
    }
  }

  function build(strict: boolean) {
    const next: Record<string, string> = {};
    if (!form.fromLocationId) {
      next.fromLocationId = "Choose where the stock comes from.";
    }
    if (!form.toLocationId) {
      next.toLocationId = "Choose where the stock goes.";
    } else if (form.toLocationId === form.fromLocationId) {
      next.toLocationId = "Choose distinct source and destination locations.";
    } else if (policy?.blocked) {
      next.toLocationId = policy.text;
    }
    const scheduledFor = form.dispatch === "schedule" ? isoFrom(form.scheduleDate, form.scheduleTime) : null;
    if (form.dispatch === "schedule" && (!scheduledFor || new Date(scheduledFor) <= new Date())) {
      next.scheduleDate = "Choose a dispatch date and time in the future.";
    }
    if (form.lines.length === 0) {
      next.lines = "Add transfer items.";
    }
    form.lines.forEach((line, index) => {
      const quantity = Number(line.quantity);
      if (!line.quantity.trim() || Number.isNaN(quantity) || quantity <= 0) {
        next[`line-${line.key}`] = `Line ${index + 1}: transfer quantities must be greater than zero.`;
      } else if (strict && quantity > lineAvailable(line, fromAreas)) {
        next[`line-${line.key}`] = `Line ${index + 1}: only ${quantityText(lineAvailable(line, fromAreas))} available to send${fromAreas ? " from that area" : ""}.`;
      }
    });
    const request: StockTransferSave = {
      fromLocationId: form.fromLocationId,
      toLocationId: form.toLocationId,
      scheduledFor,
      expectedAt: isoFrom(form.expectedDate, form.expectedTime),
      deliveryMethod: form.deliveryMethod,
      carrier: form.carrier.trim() || null,
      notes: form.notes.trim() || null,
      lines: form.lines.map((line) => ({
        variantId: line.variantId,
        batchId: line.batchId || null,
        fromAreaId: line.fromAreaId || null,
        toAreaId: line.toAreaId || null,
        quantity: Number(line.quantity),
      })),
    };
    return { errors: next, request };
  }

  async function save(mode: "draft" | "submit") {
    const strict = mode === "submit" && form.dispatch === "now";
    const built = build(strict);
    if (mode === "draft") {
      built.request.scheduledFor = null;
      delete built.errors.scheduleDate;
    }
    setErrors(built.errors);
    if (Object.keys(built.errors).length > 0) {
      toast.error(Object.values(built.errors)[0]);
      return;
    }
    setSaving(true);
    try {
      let saved = record ? await updateStockTransfer(record.id, built.request) : await createStockTransfer(built.request);
      if (strict) {
        try {
          saved = await sendStockTransfer(saved.id);
          toast.success(`${saved.number} sent. Source stock moved to in transit.`);
        } catch (error) {
          toast.error(readApiError(error));
        }
      } else {
        toast.success(saved.status === "scheduled" ? `${saved.number} scheduled.` : `${saved.number} saved as a draft.`);
      }
      navigate(`${TRANSFERS}/${saved.id}`, { replace: true });
      onSaved(saved);
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setSaving(false);
    }
  }

  async function cancel() {
    if (!record) {
      return;
    }
    try {
      const cancelled = await cancelStockTransfer(record.id);
      toast.success(`${cancelled.number} cancelled.`);
      onSaved(cancelled);
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setConfirmCancel(false);
    }
  }

  const locationOptions = data.locations.map((location) => ({ value: location.id, label: location.name }));
  const fromBinOptions = (line: TransferLineDraft) =>
    areaChoices(data.areas, form.fromLocationId).map((choice) => ({ ...choice, label: `${choice.label} · ${quantityText(placeAvailable(line.places, line.batchId, choice.value))} available` }));
  const batchOptions = (line: TransferLineDraft) => [
    ...(line.availableWithoutBatch > 0 || !line.trackBatches ? [{ value: "", label: `No batch · ${quantityText(line.availableWithoutBatch)} available` }] : []),
    ...line.batches.map((batch) => ({ value: batch.id, label: `${batchLabel(batch, data.batchDateTypes)} · ${quantityText(batch.available)} available` })),
  ];

  return (
    <>
      <EditorScreen
        title={record ? `Transfer ${record.number}` : "Create & send transfer"}
        context={record ? record.statusLabel : "Move stock, check availability and track receiving differences."}
        backTo={TRANSFERS}
        backLabel="Transfers"
        saving={saving}
        saveLabel={form.dispatch === "schedule" ? "Schedule transfer" : "Send transfer"}
        onSubmit={() => save("submit")}
        secondaryAction={
          <Button variant="secondary" type="button" disabled={saving} onClick={() => save("draft")}>
            Save draft
          </Button>
        }
        wide
      >
        <div className="form">
          {record ? (
            <p className="calc-line">
              <span className={TRANSFER_STATUS[record.status]}>{record.statusLabel}</span>{" "}
              {record.status === "scheduled" ? "Sends itself at the dispatch time if the stock is there." : "Not sent yet. Nothing has moved."}
            </p>
          ) : null}
          {record?.blockedReason ? <p className="notice-row is-bad">Blocked at dispatch: {record.blockedReason} Change the lines or the stock, then send again.</p> : null}
          <p className="form-section">Route</p>
          <div className="form-row">
            <SelectField
              label="From"
              placeholder="Choose a location"
              value={form.fromLocationId}
              error={errors.fromLocationId}
              options={locationOptions}
              onChange={(value) => chooseRoute(value, form.toLocationId)}
            />
            <SelectField
              label="To"
              placeholder="Choose a location"
              value={form.toLocationId}
              error={errors.toLocationId}
              options={data.destinations.filter((location) => location.id !== form.fromLocationId).map((location) => ({ value: location.id, label: location.name }))}
              onChange={(value) => chooseRoute(form.fromLocationId, value)}
            />
          </div>
          {policy ? (
            <div className={policy.blocked ? "notice-row is-bad" : "notice-row is-plain"}>
              <p className="cell-strong">{policy.title}</p>
              <p className="calc-line">{policy.text}</p>
            </div>
          ) : null}

          <p className="form-section">Dispatch details</p>
          <div className="form-row">
            <SelectField
              label="Dispatch"
              value={form.dispatch}
              options={[
                { value: "now", label: "Now" },
                { value: "schedule", label: "Schedule for later" },
              ]}
              onChange={(value) => set("dispatch", value as TransferForm["dispatch"])}
            />
            <SelectField label="Driver / method" value={form.deliveryMethod} options={data.deliveryMethods} onChange={(value) => set("deliveryMethod", value)} />
          </div>
          {form.dispatch === "schedule" ? (
            <div className="form-row">
              <TextField label="Dispatch date" type="date" value={form.scheduleDate} error={errors.scheduleDate} onChange={(value) => set("scheduleDate", value)} />
              <TextField label="Dispatch time" type="time" value={form.scheduleTime} onChange={(value) => set("scheduleTime", value)} />
            </div>
          ) : null}
          <div className="form-row">
            <TextField label="Expected arrival" type="date" value={form.expectedDate} onChange={(value) => set("expectedDate", value)} />
            <TextField label="Arrival time" type="time" value={form.expectedTime} onChange={(value) => set("expectedTime", value)} />
          </div>
          <div className="form-row">
            <TextField
              label="Driver or courier"
              placeholder="Sam, or courier and tracking number"
              value={form.carrier}
              maxLength={100}
              onChange={(value) => set("carrier", value)}
            />
          </div>
          <TextAreaField label="Notes" placeholder="Optional instructions" value={form.notes} maxLength={1000} onChange={(value) => set("notes", value)} />

          <p className="form-section">Items</p>
          {suggestions.length > 0 ? (
            <div className="notice-row is-plain">
              <p className="cell-strong">Suggested transfer</p>
              <p className="calc-line">
                {suggestions.length} item{suggestions.length === 1 ? "" : "s"} below minimum at {to?.name} with spare stock at {from?.name}:{" "}
                {suggestions
                  .slice(0, 5)
                  .map((row) => `${row.name} × ${quantityText(row.quantity)}`)
                  .join(" · ")}
              </p>
              <div className="chip-row">
                <Button variant="secondary" onClick={applySuggestion}>
                  Use suggestion
                </Button>
              </div>
            </div>
          ) : null}
          {errors.lines ? <p className="field-error">{errors.lines}</p> : null}
          {form.lines.map((line) => {
            const available = lineAvailable(line, fromAreas);
            const quantity = Number(line.quantity) || 0;
            const enough = quantity > 0 && quantity <= available;
            return (
              <div className="line-card" key={line.key}>
                <div className="line-card-head">
                  <p className="form-subhead">
                    {line.sku} · {line.name}
                    {line.trackBatches ? " · tracks batches" : ""}
                  </p>
                  <button
                    type="button"
                    className="text-btn"
                    onClick={() =>
                      set(
                        "lines",
                        form.lines.filter((entry) => entry.key !== line.key),
                      )
                    }
                  >
                    Remove
                  </button>
                </div>
                <div className="adjust-line">
                  {line.batches.length > 0 || line.trackBatches ? (
                    <SelectField label="Batch" value={line.batchId} options={batchOptions(line)} onChange={(batchId) => patchLine(line.key, { batchId, fromAreaId: fullestArea(line, batchId) })} />
                  ) : null}
                  {fromAreas ? (
                    <SelectField label="From bin" value={line.fromAreaId} options={fromBinOptions(line)} onChange={(fromAreaId) => patchLine(line.key, { fromAreaId })} />
                  ) : null}
                  <AreaSelect areas={data.areas} locationId={form.toLocationId} label="To bin" value={line.toAreaId} onChange={(toAreaId) => patchLine(line.key, { toAreaId })} />
                  <TextField
                    label={`Send (${line.sellingUnit || "each"})`}
                    type="number"
                    placeholder="0"
                    value={line.quantity}
                    onChange={(value) => patchLine(line.key, { quantity: value })}
                  />
                </div>
                <p className="calc-line">
                  Available here {quantityText(available)} · {to?.name || "Destination"} after {quantityText(line.destinationOnHand + quantity)} ·{" "}
                  <span className={enough ? "pill" : "pill pill-warn"}>{enough ? "Enough ✓" : "Check quantity"}</span>
                </p>
                {errors[`line-${line.key}`] ? <p className="field-error">{errors[`line-${line.key}`]}</p> : null}
              </div>
            );
          })}
          <TransferItemSearch fromLocationId={form.fromLocationId} toLocationId={form.toLocationId} onPick={pick} />
          <p className="calc-line">
            Sending takes the stock out of {from?.name || "the source"} straight away and shows it as in transit. {to?.name || "The destination"} adds it when they receive it. Only
            sellable stock is sent; quarantined or damaged stock stays where it is.
          </p>
          {record ? (
            <div className="chip-row">
              <Button variant="secondary" disabled={saving} onClick={() => setConfirmCancel(true)}>
                Cancel transfer
              </Button>
            </div>
          ) : null}
        </div>
      </EditorScreen>
      <ConfirmDialog
        open={Boolean(unranged)}
        title="Not ranged at the destination"
        message={unranged ? `${unranged.name} is not ranged at ${to?.name}. Send the stock anyway (for example ahead of a launch)?` : ""}
        confirmLabel="Add anyway"
        onConfirm={() => {
          if (unranged) {
            addItem(unranged);
          }
          setUnranged(null);
        }}
        onClose={() => setUnranged(null)}
      />
      <ConfirmDialog
        open={confirmCancel}
        title="Cancel this transfer"
        message="Cancel this transfer? It has not been sent, so no stock has moved."
        confirmLabel="Cancel transfer"
        onConfirm={cancel}
        onClose={() => setConfirmCancel(false)}
      />
    </>
  );
}
