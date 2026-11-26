import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { hasAreas } from "../../components/catalogue/AreaSelect";
import { EditorScreen } from "../../components/catalogue/EditorScreen";
import { Button, CheckboxField, SelectField, TextField } from "../../components/form-items";
import { ConfirmDialog, Panel, ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { getStocktakeFormData, primaryLocationId, type StocktakeFormData } from "../../services/formDataApi";
import {
  cancelStocktake,
  createStocktakes,
  getStocktake,
  prepareStocktake,
  startStocktake,
  updateStocktake,
  type Stocktake,
  type StocktakePrepared,
  type StocktakeSave,
} from "../../services/stocktakeApi";
import { countScope, countScopeOptions, countScopeValue, dateTimeInput, isoFrom, minutesText, STOCKTAKE_KIND_NOTE, STOCKTAKE_STATUS, STOCKTAKES } from "./model";
import { StocktakeCount } from "./StocktakeCount";
import { StocktakeView } from "./StocktakeView";

const TEAM = "team";

type SetupForm = {
  name: string;
  locationIds: string[];
  kind: string;
  categoryId: string;
  brandId: string;
  area: string;
  frequency: string;
  date: string;
  time: string;
  assignee: string;
  transferPolicy: string;
};

export default function StocktakeEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [data, setData] = useState<StocktakeFormData | null>(null);
  const [record, setRecord] = useState<Stocktake | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let live = true;
    setReady(false);
    Promise.all([getStocktakeFormData(), id ? getStocktake(id) : Promise.resolve(null)])
      .then(([lookups, stocktake]) => {
        if (live) {
          setData(lookups);
          setRecord(stocktake);
          setReady(true);
        }
      })
      .catch((error) => {
        if (live) {
          toast.error(readApiError(error));
          navigate(STOCKTAKES);
        }
      });
    return () => {
      live = false;
    };
  }, [id, navigate, toast]);

  if (!ready || !data) {
    return <ScreenLoader label="Loading stocktake" />;
  }
  if (record?.status === "in_progress") {
    return <StocktakeCount stocktake={record} data={data} onChange={setRecord} />;
  }
  if (record && record.status !== "scheduled") {
    return <StocktakeView stocktake={record} data={data} />;
  }
  return <StocktakeSetup key={record?.id || "new"} data={data} record={record} onSaved={setRecord} />;
}

function initialForm(data: StocktakeFormData, record: Stocktake | null, schedule: boolean): SetupForm {
  if (record) {
    const when = dateTimeInput(record.scheduledFor);
    return {
      name: record.name,
      locationIds: [record.locationId],
      kind: record.kind,
      categoryId: record.categoryId || "",
      brandId: record.brandId || "",
      area: countScopeValue(record.areaScope, record.areaId),
      frequency: record.frequency,
      date: when.date,
      time: when.time,
      assignee: record.assignedToUserId || (record.assignedToTeam ? TEAM : ""),
      transferPolicy: record.transferPolicy,
    };
  }
  const location = data.locations.find((entry) => entry.id === primaryLocationId(data.locations));
  return {
    name: schedule ? "Monthly full stocktake" : `Stocktake ${new Date().toLocaleDateString()}`,
    locationIds: location ? [location.id] : [],
    kind: schedule ? "full" : "quick",
    categoryId: "",
    brandId: "",
    area: "all",
    frequency: schedule ? "monthly" : "once",
    date: "",
    time: "07:00",
    assignee: "",
    transferPolicy: "continue_and_flag",
  };
}

function StocktakeSetup({ data, record, onSaved }: { data: StocktakeFormData; record: Stocktake | null; onSaved: (stocktake: Stocktake) => void }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [params] = useSearchParams();
  const schedule = Boolean(record) || params.get("mode") === "schedule";
  const [form, setForm] = useState<SetupForm>(() => initialForm(data, record, schedule));
  const [prepared, setPrepared] = useState<StocktakePrepared | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const firstLocation = form.locationIds[0] || "";
  const needsScope = form.kind === "cycle" && !form.categoryId && !form.brandId;
  const scopeAreas = form.locationIds.length === 1 && hasAreas(data.areas, firstLocation);
  const area = scopeAreas ? form.area : "all";

  useEffect(() => {
    if (!firstLocation || needsScope) {
      setPrepared(null);
      return;
    }
    let live = true;
    prepareStocktake(firstLocation, form.kind, form.kind === "cycle" ? form.categoryId || null : null, form.kind === "cycle" ? form.brandId || null : null, countScope(area))
      .then((result) => {
        if (live) {
          setPrepared(result);
          setSelected(result.items.map((item) => item.variantId));
        }
      })
      .catch((error) => {
        if (live) {
          setPrepared(null);
          toast.error(readApiError(error));
        }
      });
    return () => {
      live = false;
    };
  }, [firstLocation, form.kind, form.categoryId, form.brandId, area, needsScope, toast]);

  function set<K extends keyof SetupForm>(key: K, value: SetupForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function toggleLocation(locationId: string, checked: boolean) {
    setForm((current) => ({ ...current, area: "all", locationIds: checked ? [...current.locationIds, locationId] : current.locationIds.filter((entry) => entry !== locationId) }));
  }

  function build(startNow: boolean) {
    const next: Record<string, string> = {};
    if (!form.name.trim()) {
      next.name = "Enter a name for the stocktake.";
    }
    if (form.locationIds.length === 0) {
      next.locationIds = "Choose at least one store.";
    }
    if (needsScope) {
      next.categoryId = "Choose a category or brand for a cycle count.";
    }
    const scheduledFor = startNow ? null : isoFrom(form.date, form.time);
    if (!startNow && (!scheduledFor || new Date(scheduledFor) <= new Date())) {
      next.date = "Choose a date and start time in the future.";
    }
    if (startNow && selected.length === 0) {
      next.items = "Select at least one item to count.";
    }
    const request: StocktakeSave = {
      name: form.name.trim(),
      locationIds: form.locationIds,
      kind: form.kind,
      categoryId: form.kind === "cycle" ? form.categoryId || null : null,
      brandId: form.kind === "cycle" ? form.brandId || null : null,
      ...countScope(area),
      frequency: startNow ? "once" : form.frequency,
      scheduledFor,
      assignedToUserId: form.assignee && form.assignee !== TEAM ? form.assignee : null,
      assignedToTeam: form.assignee === TEAM,
      transferPolicy: form.transferPolicy,
      startNow,
      variantIds: startNow && prepared && selected.length < prepared.items.length ? selected : null,
    };
    return { errors: next, request };
  }

  async function submit() {
    const built = build(!schedule);
    setErrors(built.errors);
    if (Object.keys(built.errors).length > 0) {
      toast.error(Object.values(built.errors)[0]);
      return;
    }
    setSaving(true);
    try {
      if (record) {
        const saved = await updateStocktake(record.id, built.request);
        toast.success(`${saved.number} updated.`);
        onSaved(saved);
      } else {
        const created = await createStocktakes(built.request);
        if (schedule) {
          toast.success(created.length === 1 ? `${created[0].number} scheduled.` : `${created.length} stocktakes scheduled, one for each store.`);
          navigate(STOCKTAKES);
        } else {
          toast.success(`${created[0].number} started. Count what is physically here.`);
          navigate(`${STOCKTAKES}/${created[0].id}`, { replace: true });
          onSaved(created[0]);
        }
      }
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setSaving(false);
    }
  }

  async function startNow() {
    if (!record) {
      return;
    }
    setSaving(true);
    try {
      const started = await startStocktake(record.id);
      toast.success(`${started.number} started.`);
      onSaved(started);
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
      const cancelled = await cancelStocktake(record.id);
      toast.success(`${cancelled.number} cancelled.`);
      onSaved(cancelled);
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setConfirmCancel(false);
    }
  }

  const locationOptions = data.locations.map((location) => ({ value: location.id, label: location.name }));
  const assigneeOptions = [
    { value: "", label: "Unassigned" },
    { value: TEAM, label: "Store inventory team" },
    ...data.staff.map((person) => ({ value: person.userId, label: person.name })),
  ];
  const allLocations = form.locationIds.length === data.locations.length;

  return (
    <>
      <EditorScreen
        title={record ? `${record.number} · ${record.name}` : schedule ? "Schedule stocktake" : "Start a stocktake"}
        context={schedule ? "Choose timing, scope and how transfers should behave during the count." : "Choose scope, then enter the physical count."}
        backTo={STOCKTAKES}
        backLabel="Stocktakes"
        saving={saving}
        saveLabel={record ? "Save changes" : schedule ? "Schedule stocktake" : "Start counting"}
        onSubmit={submit}
        secondaryAction={
          record ? (
            <Button variant="secondary" type="button" disabled={saving} onClick={startNow}>
              Start count now
            </Button>
          ) : undefined
        }
        wide
      >
        <div className="form">
          {record ? (
            <p className="calc-line">
              <span className={STOCKTAKE_STATUS[record.status]}>{record.statusLabel}</span> Starts {new Date(record.scheduledFor || "").toLocaleString()} · {record.frequencyLabel}.
              The expected quantities are taken when the count starts.
            </p>
          ) : null}
          <p className="form-section">{schedule ? "Prepare the count before the team starts" : "Where are you counting?"}</p>
          <div className="form-row">
            <TextField label={schedule ? "Schedule name" : "Name"} value={form.name} maxLength={150} error={errors.name} onChange={(value) => set("name", value)} />
            <SelectField label="Count type" value={form.kind} options={data.kinds} onChange={(value) => set("kind", value)} />
          </div>
          <p className="calc-line">{STOCKTAKE_KIND_NOTE[form.kind]}</p>
          {schedule && !record ? (
            <>
              <p className="form-subhead">Count at</p>
              <div className="check-grid">
                <CheckboxField
                  label="All stores and warehouses"
                  checked={allLocations}
                  onChange={(checked) => setForm((current) => ({ ...current, area: "all", locationIds: checked ? data.locations.map((location) => location.id) : [] }))}
                />
                {data.locations.map((location) => (
                  <CheckboxField
                    key={location.id}
                    label={location.name}
                    checked={form.locationIds.includes(location.id)}
                    onChange={(checked) => toggleLocation(location.id, checked)}
                  />
                ))}
              </div>
              {errors.locationIds ? <p className="field-error">{errors.locationIds}</p> : null}
              {form.locationIds.length > 1 ? <p className="calc-line">One count is scheduled for each store, each counting the entire store.</p> : null}
              {scopeAreas ? (
                <SelectField label="Count scope" value={form.area} options={countScopeOptions(data.areas, firstLocation)} onChange={(value) => set("area", value)} />
              ) : null}
            </>
          ) : (
            <div className="form-row">
              <SelectField label="Store" value={firstLocation} options={locationOptions} onChange={(value) => setForm((current) => ({ ...current, locationIds: [value], area: "all" }))} />
              {scopeAreas ? (
                <SelectField label="Count scope" value={form.area} options={countScopeOptions(data.areas, firstLocation)} onChange={(value) => set("area", value)} />
              ) : null}
            </div>
          )}
          {form.kind === "cycle" ? (
            <div className="form-row">
              <SelectField
                label="Category"
                value={form.categoryId}
                error={errors.categoryId}
                options={[{ value: "", label: "Any category" }, ...data.categories.map((entry) => ({ value: entry.id, label: entry.name }))]}
                onChange={(value) => set("categoryId", value)}
              />
              <SelectField
                label="Brand"
                value={form.brandId}
                options={[{ value: "", label: "Any brand" }, ...data.brands.map((entry) => ({ value: entry.id, label: entry.name }))]}
                onChange={(value) => set("brandId", value)}
              />
            </div>
          ) : null}

          {schedule ? (
            <>
              <p className="form-section">Timing</p>
              <div className="form-row">
                <SelectField label="Repeat" value={form.frequency} options={data.frequencies} onChange={(value) => set("frequency", value)} />
                <SelectField label="Assigned to" value={form.assignee} options={assigneeOptions} onChange={(value) => set("assignee", value)} />
              </div>
              <div className="form-row">
                <TextField label="Date" type="date" value={form.date} error={errors.date} onChange={(value) => set("date", value)} />
                <TextField label="Start time" type="time" value={form.time} onChange={(value) => set("time", value)} />
              </div>
            </>
          ) : null}

          <p className="form-section">Stock movement during count</p>
          <SelectField label="Transfer handling" value={form.transferPolicy} options={data.transferPolicies} onChange={(value) => set("transferPolicy", value)} />
          <div className="notice-row is-plain">
            <p className="cell-strong">Transfer-aware stocktake</p>
            <p className="calc-line">
              Continue and flag is recommended. Transfers can proceed while POSApt records stock moving in or out after counting begins and includes it in reconciliation.
            </p>
          </div>

          <Panel title="Prepared scope">
            <p className="calc-line">
              {prepared
                ? `${prepared.items.length} products · ${prepared.lineCount} lines · ${countScopeOptions(data.areas, firstLocation).find((option) => option.value === area)?.label || "Entire store"} · ${minutesText(prepared.estimatedMinutes)}`
                : needsScope
                  ? "Choose a category or brand to prepare the count."
                  : "Preparing the count…"}
            </p>
            {data.settings.blindCount ? <p className="calc-line">Expected quantities stay hidden during counting. They show when you review the count.</p> : null}
          </Panel>

          {!schedule && prepared ? (
            <Panel
              title="Select items to count"
              note="Choose the products included in this stocktake."
              action={
                <div className="chip-row">
                  <Button variant="secondary" onClick={() => setSelected(prepared.items.map((item) => item.variantId))}>
                    Select all
                  </Button>
                  <Button variant="secondary" onClick={() => setSelected([])}>
                    Clear
                  </Button>
                </div>
              }
            >
              {errors.items ? <p className="field-error">{errors.items}</p> : null}
              <div className="table-wrap">
                <table className="record-table">
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>Category</th>
                      <th>Count unit</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {prepared.items.length === 0 ? (
                      <tr>
                        <td className="empty-cell" colSpan={4}>
                          Nothing to count in this scope.
                        </td>
                      </tr>
                    ) : (
                      prepared.items.map((item) => (
                        <tr key={item.variantId}>
                          <td>
                            <CheckboxField
                              label={item.productName}
                              checked={selected.includes(item.variantId)}
                              onChange={(checked) => setSelected(checked ? [...selected, item.variantId] : selected.filter((entry) => entry !== item.variantId))}
                            />
                            <span className="cell-sub">
                              {item.sku}
                              {item.batchLines > 1 ? ` · ${item.batchLines} batches` : ""}
                            </span>
                          </td>
                          <td>{item.categoryName}</td>
                          <td>{item.sellingUnit || "each"}</td>
                          <td>
                            <span className={item.lowStock ? "pill pill-warn" : "pill"}>{item.lowStock ? "Low stock" : "Active"}</span>
                            {item.priority === "high" ? <span className="cell-sub">Priority</span> : null}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </Panel>
          ) : null}

          {record ? (
            <div className="chip-row">
              <Button variant="secondary" disabled={saving} onClick={() => setConfirmCancel(true)}>
                Cancel stocktake
              </Button>
            </div>
          ) : null}
        </div>
      </EditorScreen>
      <ConfirmDialog
        open={confirmCancel}
        title="Cancel this stocktake"
        message="Cancel this scheduled stocktake? Nothing has been counted yet."
        confirmLabel="Cancel stocktake"
        onConfirm={cancel}
        onClose={() => setConfirmCancel(false)}
      />
    </>
  );
}
