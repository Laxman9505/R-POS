import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { EditorScreen } from "../../components/catalogue/EditorScreen";
import { Button, CheckboxField, SelectField, TextAreaField, TextField } from "../../components/form-items";
import { ConfirmDialog, ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { getRecallFormData, type RecallFormData } from "../../services/formDataApi";
import { activateRecall, createRecall, deleteRecall, getRecall, updateRecall, type Recall } from "../../services/recallApi";
import { searchStockItems, type StockBatchOption } from "../../services/stockApi";
import { StockItemSearch } from "./bits";
import { RecallCase } from "./RecallCase";
import {
  ACTIVATION_ACTIONS,
  batchLabel,
  buildRecall,
  emptyRecall,
  moneyText,
  optionLabel,
  quantityText,
  RECALL_TABS,
  recallFromRecord,
  recallLineFrom,
  type RecallForm,
} from "./model";

const BACK = "/inventory/recalls";
const TAB_OF_ERROR: Record<string, string> = { name: "details", reference: "details", scope: "details", lines: "products" };

export default function RecallEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [data, setData] = useState<RecallFormData | null>(null);
  const [record, setRecord] = useState<Recall | null>(null);
  const [batches, setBatches] = useState<Record<string, StockBatchOption[]>>({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let live = true;
    setReady(false);
    Promise.all([getRecallFormData(), id ? getRecall(id) : Promise.resolve(null)])
      .then(async ([lookups, recall]) => {
        const variantIds = recall?.status === "draft" ? [...new Set(recall.lines.map((line) => line.variantId))] : [];
        const found = await Promise.all(variantIds.map((variantId) => searchStockItems("", variantId)));
        if (!live) {
          return;
        }
        setBatches(Object.fromEntries(found.flat().map((item) => [item.variantId, item.batches])));
        setData(lookups);
        setRecord(recall);
        setReady(true);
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

  if (!ready || !data) {
    return <ScreenLoader label="Loading recall" />;
  }
  if (record && record.status !== "draft") {
    return <RecallCase recall={record} data={data} onChange={setRecord} />;
  }
  return <RecallBuilder key={record?.id || "new"} data={data} record={record} batches={batches} onActivated={setRecord} />;
}

function RecallBuilder({
  data,
  record,
  batches,
  onActivated,
}: {
  data: RecallFormData;
  record: Recall | null;
  batches: Record<string, StockBatchOption[]>;
  onActivated: (recall: Recall) => void;
}) {
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState<RecallForm>(() => (record ? recallFromRecord(record, batches) : emptyRecall(data)));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [tab, setTab] = useState("details");
  const [saving, setSaving] = useState(false);
  const [lot, setLot] = useState("");
  const [confirmActivate, setConfirmActivate] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  function set<K extends keyof RecallForm>(key: K, value: RecallForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function toggle(key: "locationIds" | "locationGroupIds", id: string, checked: boolean) {
    set(key, checked ? [...form[key], id] : form[key].filter((entry) => entry !== id));
  }

  async function save(): Promise<Recall | null> {
    const built = buildRecall(form);
    setErrors(built.errors);
    const first = Object.keys(built.errors)[0];
    if (first) {
      toast.error(built.errors[first]);
      setTab(TAB_OF_ERROR[first] || "details");
      return null;
    }
    setSaving(true);
    try {
      const saved = record ? await updateRecall(record.id, built.request) : await createRecall(built.request);
      return saved;
    } catch (error) {
      toast.error(readApiError(error));
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function saveDraft() {
    const saved = await save();
    if (saved) {
      toast.success(`${saved.number} saved as a draft in the recall register.`);
      navigate(`${BACK}/${saved.id}`, { replace: true });
      if (record) {
        onActivated(saved);
      }
    }
  }

  async function activate() {
    setConfirmActivate(false);
    const saved = await save();
    if (!saved) {
      return;
    }
    setSaving(true);
    try {
      const active = await activateRecall(saved.id);
      toast.success(`${active.number} is active. Sales are blocked and ${quantityText(active.totals.securedUnits)} units are in quarantine.`);
      navigate(`${BACK}/${active.id}`, { replace: true });
      onActivated(active);
    } catch (error) {
      toast.error(readApiError(error));
      navigate(`${BACK}/${saved.id}`, { replace: true });
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!record) {
      return;
    }
    try {
      await deleteRecall(record.id);
      toast.success("Draft recall deleted.");
      navigate(BACK);
    } catch (error) {
      toast.error(readApiError(error));
    }
  }

  async function loadBatch() {
    const code = lot.trim();
    if (!code) {
      return;
    }
    try {
      const items = await searchStockItems(code);
      const lines = items.flatMap((item) => item.batches.filter((batch) => batch.lotCode.toLowerCase() === code.toLowerCase()).map((batch) => recallLineFrom(item, batch.id)));
      const fresh = lines.filter((line) => !form.lines.some((entry) => entry.variantId === line.variantId && entry.batchId === line.batchId));
      if (lines.length === 0) {
        toast.error(`No product has batch ${code}.`);
        return;
      }
      set("lines", [...form.lines, ...fresh]);
      setLot("");
      toast.success(`${fresh.length} ${fresh.length === 1 ? "product" : "products"} loaded from batch ${code}.`);
    } catch (error) {
      toast.error(readApiError(error));
    }
  }

  const supplierOptions = [{ value: "", label: "No supplier" }, ...data.suppliers.map((supplier) => ({ value: supplier.id, label: supplier.name }))];
  const scopeText =
    form.scope === "selected"
      ? [
          ...data.locations.filter((x) => form.locationIds.includes(x.id)).map((x) => x.name),
          ...data.locationGroups.filter((x) => form.locationGroupIds.includes(x.id)).map((x) => `${x.name} (group)`),
        ].join(", ") || "No stores chosen"
      : optionLabel(data.scopes, form.scope);

  return (
    <>
      <EditorScreen
        title={record ? `Edit draft ${record.number}` : "Start batch recall"}
        context={record ? "Draft · not yet active" : "Quick batch recall"}
        backTo={BACK}
        backLabel="Recalls"
        saving={saving}
        saveLabel="Save draft"
        onSubmit={saveDraft}
        onDelete={record ? () => setConfirmDelete(true) : undefined}
        tabs={RECALL_TABS}
        tab={tab}
        onTab={setTab}
        wide
      >
        {tab === "details" ? (
          <div className="form">
            <div className="form-row">
              <TextField
                label="Recall name"
                placeholder="Supplier batch quality recall"
                value={form.name}
                maxLength={150}
                error={errors.name}
                onChange={(name) => set("name", name)}
              />
              <SelectField label="Supplier" value={form.supplierId} options={supplierOptions} onChange={(supplierId) => set("supplierId", supplierId)} />
            </div>
            <div className="form-row">
              <TextField
                label="Notice or shipment reference"
                placeholder="SUP-NOTICE-2606"
                value={form.reference}
                maxLength={100}
                error={errors.reference}
                onChange={(reference) => set("reference", reference)}
              />
              <SelectField label="Reason" value={form.reason} options={data.reasons} onChange={(reason) => set("reason", reason)} />
            </div>
            <div className="form-row">
              <SelectField
                label="Recall level"
                tip="Consumer: shoppers may have it at home and must be told. Trade: stock is still in the supply chain. Withdrawal and internal hold take stock off sale without a public recall."
                value={form.level}
                options={data.levels}
                onChange={(level) => set("level", level)}
              />
              <SelectField label="Scope" value={form.scope} error={errors.scope} options={data.scopes} onChange={(scope) => set("scope", scope)} />
            </div>
            {form.scope === "selected" ? (
              <>
                <p className="form-subhead">Stores</p>
                <div className="check-grid">
                  {data.locations.map((location) => (
                    <CheckboxField
                      key={location.id}
                      label={location.name}
                      checked={form.locationIds.includes(location.id)}
                      onChange={(checked) => toggle("locationIds", location.id, checked)}
                    />
                  ))}
                </div>
                {data.locationGroups.length > 0 ? (
                  <>
                    <p className="form-subhead">Store groups</p>
                    <div className="check-grid">
                      {data.locationGroups.map((group) => (
                        <CheckboxField
                          key={group.id}
                          label={`${group.name} (${group.locationIds.length} ${group.locationIds.length === 1 ? "store" : "stores"})`}
                          checked={form.locationGroupIds.includes(group.id)}
                          onChange={(checked) => toggle("locationGroupIds", group.id, checked)}
                        />
                      ))}
                    </div>
                  </>
                ) : null}
              </>
            ) : null}
            <p className="form-section">Resolution</p>
            <div className="form-row">
              <SelectField label="Customer resolution" value={form.customerResolution} options={data.customerResolutions} onChange={(value) => set("customerResolution", value)} />
              <SelectField label="Recall owner" value={form.owner} options={data.owners} onChange={(owner) => set("owner", owner)} />
            </div>
            <SelectField label="Supplier recovery" value={form.supplierRecovery} options={data.supplierRecoveries} onChange={(value) => set("supplierRecovery", value)} />
            <TextAreaField
              label="Notes"
              placeholder="What the notice says, who to contact, anything staff should know"
              value={form.notes}
              maxLength={1000}
              onChange={(notes) => set("notes", notes)}
            />
          </div>
        ) : null}

        {tab === "products" ? (
          <div className="form">
            <div className="notice-row is-plain">
              <TextField label="Recall batch or lot" placeholder="LOT-2410" value={lot} onChange={setLot} />
              <Button variant="secondary" onClick={loadBatch}>
                Find batch
              </Button>
            </div>
            <p className="calc-line">
              Finding a batch loads every product that has that batch number. Or add products one by one below; a product without a batch recalls all of its stock.
            </p>
            {errors.lines ? <p className="field-error">{errors.lines}</p> : null}
            <div className="table-wrap">
              <table className="record-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Batch</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {form.lines.length === 0 ? (
                    <tr>
                      <td className="empty-cell" colSpan={3}>
                        No affected products yet.
                      </td>
                    </tr>
                  ) : (
                    form.lines.map((line) => (
                      <tr key={line.key}>
                        <td>
                          <span className="cell-strong">{line.sku}</span>
                          <span className="cell-sub">{line.name}</span>
                        </td>
                        <td>
                          <SelectField
                            label="Batch"
                            value={line.batchId}
                            options={[
                              { value: "", label: "All stock of this SKU" },
                              ...line.batches.map((batch) => ({ value: batch.id, label: batchLabel(batch, data.batchDateTypes) })),
                            ]}
                            onChange={(batchId) =>
                              set(
                                "lines",
                                form.lines.map((entry) => (entry.key === line.key ? { ...entry, batchId } : entry)),
                              )
                            }
                          />
                        </td>
                        <td>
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
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <StockItemSearch onPick={(item) => set("lines", [...form.lines, recallLineFrom(item)])} />
          </div>
        ) : null}

        {tab === "review" ? (
          <div className="form">
            <dl className="stock-grid">
              <div>
                <dt>Recall</dt>
                <dd>{form.name || "—"}</dd>
              </div>
              <div>
                <dt>Level</dt>
                <dd>{optionLabel(data.levels, form.level)}</dd>
              </div>
              <div>
                <dt>Products</dt>
                <dd>{form.lines.length}</dd>
              </div>
              <div>
                <dt>Scope</dt>
                <dd>{scopeText}</dd>
              </div>
            </dl>
            {record ? (
              <p className="calc-line">
                Right now {quantityText(record.totals.affectedUnits)} units are on hand across {record.totals.locationCount}{" "}
                {record.totals.locationCount === 1 ? "location" : "locations"}, worth {moneyText(record.totals.valueExTax)} at cost. Save the draft again after changing products to
                refresh this.
              </p>
            ) : (
              <p className="calc-line">Save the draft to see how many units and locations are affected.</p>
            )}
            <p className="form-section">Actions on activation</p>
            <ul className="check-list">
              {ACTIVATION_ACTIONS.map((action) => (
                <li key={action.label}>
                  <span className={action.now ? "pill" : "pill pill-off"}>{action.now ? "Now" : "When built"}</span> {action.label}
                </li>
              ))}
            </ul>
            <p className="calc-line">
              One activation protects every location in scope. POSApt keeps approvals, stock movements, supplier recovery and closure evidence in one recall record.
            </p>
            <div className="chip-row">
              <Button variant="primary" loading={saving} onClick={() => setConfirmActivate(true)}>
                Activate batch recall
              </Button>
            </div>
          </div>
        ) : null}
      </EditorScreen>
      <ConfirmDialog
        open={confirmActivate}
        title="Activate this recall"
        message="Sales of the listed products and batches are blocked straight away, and their sellable and damaged stock at every location in scope moves to quarantine. Continue?"
        confirmLabel="Activate"
        busy={saving}
        onConfirm={activate}
        onClose={() => setConfirmActivate(false)}
      />
      <ConfirmDialog
        open={confirmDelete}
        title="Delete draft recall"
        message="Delete this draft? Nothing has been blocked or moved yet."
        confirmLabel="Delete"
        onConfirm={remove}
        onClose={() => setConfirmDelete(false)}
      />
    </>
  );
}
