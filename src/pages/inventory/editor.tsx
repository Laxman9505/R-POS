import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { AreaSelect, hasAreas, UNASSIGNED } from "../../components/catalogue/AreaSelect";
import { EditorScreen } from "../../components/catalogue/EditorScreen";
import { Button, SelectField, TextAreaField, TextField } from "../../components/form-items";
import { ConfirmDialog, PageHeading, ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { getStockAdjustmentFormData, primaryLocationId, type StockAdjustmentFormData } from "../../services/formDataApi";
import {
  createStockAdjustment,
  getStockAdjustment,
  reverseStockAdjustment,
  searchStockItems,
  type AdjustmentType,
  type StockAdjustment,
  type StockItemOption,
  type StockStatus,
} from "../../services/stockApi";
import { StockItemSearch } from "./bits";
import {
  batchLabel,
  buildAdjustment,
  emptyAdjustment,
  lineBatches,
  lineKey,
  moneyText,
  NEW_BATCH,
  quantityText,
  reasonsFor,
  retype,
  STATUS_LABEL,
  TYPE_LABEL,
  usesNewBatch,
  type AdjustmentForm,
  type AdjustmentLineDraft,
} from "./model";

const BACK = "/inventory";
const TYPES: AdjustmentType[] = ["add", "remove", "status", "batch", "area"];

export default function AdjustmentEditor() {
  const { id } = useParams();
  return id ? <AdjustmentView id={id} /> : <NewAdjustment />;
}

function lineFrom(item: StockItemOption, type: AdjustmentType): AdjustmentLineDraft {
  return {
    key: lineKey(),
    variantId: item.variantId,
    sku: item.sku,
    name: item.name,
    sellingUnit: item.sellingUnit,
    trackBatches: item.trackBatches,
    batches: item.batches,
    ...lineBatches(type, item),
    areaId: "",
    toAreaId: "",
    newLotCode: "",
    newDateType: "use_by",
    newExpiryDate: "",
    quantity: "",
    status: "sellable",
    toStatus: type === "status" ? "damaged" : "sellable",
    unitCost: "",
  };
}

function NewAdjustment() {
  const navigate = useNavigate();
  const toast = useToast();
  const [params] = useSearchParams();
  const [data, setData] = useState<StockAdjustmentFormData | null>(null);
  const [form, setForm] = useState<AdjustmentForm | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let live = true;
    const variantId = params.get("variantId");
    const asked = params.get("type") as AdjustmentType | null;
    const type = asked && TYPES.includes(asked) ? asked : "add";
    Promise.all([getStockAdjustmentFormData(), variantId ? searchStockItems("", variantId) : Promise.resolve([])])
      .then(([lookups, items]) => {
        if (!live) {
          return;
        }
        setData(lookups);
        const primary = lookups.locations.find((location) => location.id === (params.get("locationId") || primaryLocationId(lookups.locations)));
        setForm({ ...emptyAdjustment(primary?.id || "", type, lookups), lines: items.map((item) => lineFrom(item, type)) });
      })
      .catch((error) => {
        if (live) {
          toast.error(readApiError(error));
          navigate(BACK);
        }
      });
    return () => {
      live = false;
    };
  }, [navigate, params, toast]);

  if (!data || !form) {
    return <ScreenLoader label="Loading stock adjustment" />;
  }

  const lookups = data;
  const current = form;
  const statuses = lookups.statuses as { value: StockStatus; label: string }[];
  const withAreas = hasAreas(lookups.areas, current.locationId);
  const types = withAreas ? lookups.types : lookups.types.filter((option) => option.value !== "area");

  function update(next: Partial<AdjustmentForm>) {
    setForm((value) => (value ? { ...value, ...next } : value));
  }

  function setLocation(locationId: string) {
    const type = current.type === "area" && !hasAreas(lookups.areas, locationId) ? "add" : current.type;
    update({
      locationId,
      type,
      reason: type === current.type ? current.reason : reasonsFor(type, lookups)[0]?.value || "",
      lines: current.lines.map((line) => ({ ...retype(type, line), areaId: "", toAreaId: "" })),
    });
  }

  function setType(type: AdjustmentType) {
    update({ type, reason: reasonsFor(type, lookups)[0]?.value || "", lines: current.lines.map((line) => retype(type, line)) });
  }

  function patchLine(key: string, values: Partial<AdjustmentLineDraft>) {
    update({ lines: current.lines.map((line) => (line.key === key ? { ...line, ...values } : line)) });
  }

  async function submit() {
    const built = buildAdjustment(current);
    setErrors(built.errors);
    if (Object.keys(built.errors).length > 0) {
      toast.error(Object.values(built.errors)[0]);
      return;
    }
    setSaving(true);
    try {
      const saved = await createStockAdjustment(built.request);
      toast.success(`Stock adjustment ${saved.number} posted.`);
      navigate(`/inventory/adjustments/${saved.id}`);
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setSaving(false);
    }
  }

  const existing = (line: AdjustmentLineDraft) => line.batches.map((batch) => ({ value: batch.id, label: batchLabel(batch, lookups.batchDateTypes) }));
  const noBatch = { value: "", label: "No batch" };
  const newBatch = { value: NEW_BATCH, label: "New batch…" };
  const statusLabel = { add: "Add as", remove: "Take from", status: "Move from", batch: "Status", area: "Status" }[current.type];
  const areaLabel = { add: "Put in area", remove: "Take from area", status: "Area", batch: "Area", area: "From area" }[current.type];

  function areaFields(line: AdjustmentLineDraft) {
    return (
      <>
        <AreaSelect areas={lookups.areas} locationId={current.locationId} label={areaLabel} value={line.areaId} onChange={(areaId) => patchLine(line.key, { areaId })} />
        {current.type === "area" ? (
          <AreaSelect areas={lookups.areas} locationId={current.locationId} label="To area" value={line.toAreaId} onChange={(toAreaId) => patchLine(line.key, { toAreaId })} />
        ) : null}
      </>
    );
  }

  function batchFields(line: AdjustmentLineDraft) {
    if (current.type === "batch") {
      return (
        <>
          <SelectField label="From batch" value={line.batchId} options={[noBatch, ...existing(line)]} onChange={(batchId) => patchLine(line.key, { batchId })} />
          <SelectField label="To batch" value={line.toBatchId} options={[...existing(line), newBatch]} onChange={(toBatchId) => patchLine(line.key, { toBatchId })} />
        </>
      );
    }
    if (!line.trackBatches && line.batches.length === 0 && current.type !== "add") {
      return null;
    }
    const options = current.type === "add" ? [...(line.trackBatches ? [] : [noBatch]), ...existing(line), newBatch] : [noBatch, ...existing(line)];
    return <SelectField label="Batch" value={line.batchId} options={options} onChange={(batchId) => patchLine(line.key, { batchId })} />;
  }

  return (
    <EditorScreen title="New stock adjustment" backTo={BACK} backLabel="Inventory" saving={saving} saveLabel="Post adjustment" onSubmit={submit} wide>
      <div className="form">
        <div className="form-row">
          <SelectField
            label="Location"
            value={current.locationId}
            error={errors.locationId}
            options={lookups.locations.map((location) => ({ value: location.id, label: location.name }))}
            onChange={setLocation}
          />
          <SelectField label="What are you doing?" value={current.type} options={types} onChange={(type) => setType(type as AdjustmentType)} />
          <SelectField label="Reason" value={current.reason} error={errors.reason} options={reasonsFor(current.type, lookups)} onChange={(reason) => update({ reason })} />
        </div>
        {current.type === "batch" ? (
          <p className="calc-line">Move stock from one batch to another, or give stock with no batch its batch number. The quantity at the location does not change.</p>
        ) : null}
        {current.type === "area" ? (
          <p className="calc-line">Move stock from one area to another, or put away stock that is still unassigned. The quantity at the location does not change.</p>
        ) : null}
        {withAreas && current.type !== "area" ? (
          <p className="calc-line">This location keeps stock by area. Choose the area for each line; Unassigned is stock that has not been put away yet.</p>
        ) : null}
        <TextAreaField label="Note" placeholder="Optional note for the history" value={current.note} maxLength={500} error={errors.note} onChange={(note) => update({ note })} />
        <p className="form-section">Items</p>
        {errors.lines ? <p className="field-error">{errors.lines}</p> : null}
        {current.lines.map((line) => (
          <div className="line-card" key={line.key}>
            <div className="line-card-head">
              <p className="form-subhead">
                {line.sku} · {line.name}
                {line.trackBatches ? " · tracks batches" : ""}
              </p>
              <button type="button" className="text-btn" onClick={() => update({ lines: current.lines.filter((entry) => entry.key !== line.key) })}>
                Remove
              </button>
            </div>
            <div className="adjust-line">
              {areaFields(line)}
              {batchFields(line)}
              <TextField label={`Quantity (${line.sellingUnit})`} type="number" placeholder="0" value={line.quantity} onChange={(quantity) => patchLine(line.key, { quantity })} />
              <SelectField label={statusLabel} value={line.status} options={statuses} onChange={(status) => patchLine(line.key, { status: status as StockStatus })} />
              {current.type === "status" ? (
                <SelectField label="Move to" value={line.toStatus} options={statuses} onChange={(toStatus) => patchLine(line.key, { toStatus: toStatus as StockStatus })} />
              ) : null}
              {current.type === "add" ? (
                <TextField
                  label="Unit cost ex tax"
                  type="number"
                  placeholder="Average cost"
                  tip="Leave empty to use the current average cost. A cost here updates the average."
                  value={line.unitCost}
                  onChange={(unitCost) => patchLine(line.key, { unitCost })}
                />
              ) : null}
            </div>
            {usesNewBatch(current.type, line) ? (
              <div className="adjust-line">
                <TextField
                  label="New batch or lot number"
                  placeholder="LOT-1042"
                  maxLength={60}
                  value={line.newLotCode}
                  onChange={(newLotCode) => patchLine(line.key, { newLotCode })}
                />
                <SelectField label="Date type" value={line.newDateType} options={lookups.batchDateTypes} onChange={(newDateType) => patchLine(line.key, { newDateType })} />
                <TextField label="Date" type="date" value={line.newExpiryDate} onChange={(newExpiryDate) => patchLine(line.key, { newExpiryDate })} />
              </div>
            ) : null}
            {errors[`line-${line.key}`] ? <p className="field-error">{errors[`line-${line.key}`]}</p> : null}
          </div>
        ))}
        <StockItemSearch onPick={(item) => update({ lines: [...current.lines, lineFrom(item, current.type)] })} />
        <p className="calc-line">
          Posting changes stock straight away and records every line in the stock history. A new batch number is saved on the SKU's Batch & traceability tab. A posted adjustment
          cannot be edited; reverse it instead.
        </p>
      </div>
    </EditorScreen>
  );
}

function AdjustmentView({ id }: { id: string }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [record, setRecord] = useState<StockAdjustment | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    setRecord(null);
    getStockAdjustment(id)
      .then((result) => {
        if (live) {
          setRecord(result);
        }
      })
      .catch((error) => {
        if (live) {
          toast.error(readApiError(error));
          navigate(BACK);
        }
      });
    return () => {
      live = false;
    };
  }, [id, navigate, toast]);

  async function reverse() {
    setBusy(true);
    try {
      const reversal = await reverseStockAdjustment(id);
      toast.success(`Reversed with ${reversal.number}.`);
      setConfirming(false);
      navigate(`/inventory/adjustments/${reversal.id}`);
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setBusy(false);
    }
  }

  if (!record) {
    return <ScreenLoader label="Loading stock adjustment" />;
  }

  const canReverse = !record.reversedByAdjustmentId && !record.reversesAdjustmentId;
  const totalValue = record.lines.reduce((sum, line) => sum + line.valueExTax, 0);
  const showArea = record.lines.some((line) => line.areaName || line.toAreaName);

  return (
    <>
      <PageHeading
        backTo={BACK}
        backLabel="Inventory"
        title={`Stock adjustment ${record.number}`}
        context={`${record.locationName} · ${TYPE_LABEL[record.type]} · ${record.reasonLabel}`}
        action={
          canReverse ? (
            <Button variant="secondary" onClick={() => setConfirming(true)}>
              Reverse
            </Button>
          ) : null
        }
      />
      <div className="list-sheet">
        <p className="calc-line list-note">
          Posted {new Date(record.createdAt).toLocaleString()}
          {record.createdByName ? ` by ${record.createdByName}` : ""}.{record.note ? ` ${record.note}` : ""}
          {record.reversedByAdjustmentId ? (
            <>
              {" "}
              Reversed by <Link to={`/inventory/adjustments/${record.reversedByAdjustmentId}`}>{record.reversedByNumber}</Link>.
            </>
          ) : null}
          {record.reversesAdjustmentId ? (
            <>
              {" "}
              Reverses <Link to={`/inventory/adjustments/${record.reversesAdjustmentId}`}>{record.reversesNumber}</Link>.
            </>
          ) : null}
        </p>
        <div className="table-wrap">
          <table className="record-table">
            <thead>
              <tr>
                <th>Product</th>
                {showArea ? <th>Area</th> : null}
                <th>Batch</th>
                <th>Quantity</th>
                <th>Status</th>
                <th>Unit cost</th>
                <th>Value</th>
              </tr>
            </thead>
            <tbody>
              {record.lines.map((line) => (
                <tr key={line.id}>
                  <td>
                    <Link to={`/products/${line.productId}`} className="cell-strong">
                      {line.sku}
                    </Link>
                    <span className="cell-sub">{line.productName}</span>
                  </td>
                  {showArea ? <td>{line.toAreaName ? `${line.areaName || UNASSIGNED} → ${line.toAreaName}` : line.areaName || "—"}</td> : null}
                  <td>{line.toBatchId ? `${line.lotCode || "No batch"} → ${line.toLotCode}` : line.lotCode || "—"}</td>
                  <td>{quantityText(line.quantity)}</td>
                  <td>{line.toStatus ? `${STATUS_LABEL[line.status]} → ${STATUS_LABEL[line.toStatus]}` : STATUS_LABEL[line.status]}</td>
                  <td>{moneyText(line.unitCostExTax)}</td>
                  <td>{moneyText(line.valueExTax)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="calc-line list-note">Total value {moneyText(totalValue)} excluding tax, at the cost when posted.</p>
      </div>
      <ConfirmDialog
        open={confirming}
        title="Reverse this adjustment"
        message={`Post a new adjustment that undoes every line of ${record.number}? The original stays in the history.`}
        confirmLabel="Reverse"
        busy={busy}
        onConfirm={reverse}
        onClose={() => setConfirming(false)}
      />
    </>
  );
}
