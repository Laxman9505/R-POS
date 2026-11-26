import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button, CheckboxField, SelectField, TextAreaField, TextField } from "../../components/form-items";
import { PageHeading, Panel, ScreenLoader, Steps, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { getPromotionFormData, type PromotionFormData } from "../../services/formDataApi";
import { activatePromotion, changePromotionStatus, createPromotion, getPromotion, updatePromotion, type Promotion } from "../../services/promotionApi";
import { CustomerPicker, TargetPicker, TierEditor } from "./bits";
import {
  buildPromotion,
  emptyPromotion,
  FAVOURITES,
  hasRewardItems,
  hasTiers,
  hasValue,
  isPercentType,
  optionLabel,
  PROMOTIONS,
  promotionFromRecord,
  qualifyLabel,
  STEP_OF_FIELD,
  STEPS,
  usesSets,
  valueLabel,
  withType,
  type PromotionForm,
} from "./model";
import { TestBasket } from "./TestBasket";

export default function PromotionEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [data, setData] = useState<PromotionFormData | null>(null);
  const [record, setRecord] = useState<Promotion | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let live = true;
    Promise.all([getPromotionFormData(), id ? getPromotion(id) : Promise.resolve(null)])
      .then(([lookups, promotion]) => {
        if (!live) {
          return;
        }
        if (promotion && promotion.status !== "draft" && promotion.status !== "paused") {
          navigate(`${PROMOTIONS}/${promotion.id}`, { replace: true });
          return;
        }
        setData(lookups);
        setRecord(promotion);
        setReady(true);
      })
      .catch((error) => {
        if (live) {
          toast.error(readApiError(error));
          navigate(PROMOTIONS);
        }
      });
    return () => {
      live = false;
    };
  }, [id, navigate, toast]);

  if (!ready || !data) {
    return <ScreenLoader label="Loading offer" />;
  }
  return <PromotionBuilder key={record?.id || "new"} data={data} record={record} />;
}

function PromotionBuilder({ data, record }: { data: PromotionFormData; record: Promotion | null }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState<PromotionForm>(() => (record ? promotionFromRecord(record) : emptyPromotion()));
  const [step, setStep] = useState(record ? 2 : 1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState<Promotion | null>(record);
  const [saving, setSaving] = useState(false);
  const typeInfo = data.types.find((type) => type.value === form.type);
  const isOrder = typeInfo?.class === "order";
  const hasFranchise = data.locations.some((location) => location.ownership === "franchise");

  function set<K extends keyof PromotionForm>(key: K, value: PromotionForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function toggle(key: "locationIds" | "locationGroupIds" | "customerGroupIds", value: string, checked: boolean) {
    set(key, checked ? [...form[key], value] : form[key].filter((entry) => entry !== value));
  }

  function check(upTo: number) {
    const built = buildPromotion(form);
    const shown = Object.fromEntries(Object.entries(built.errors).filter(([field]) => (STEP_OF_FIELD[field] || 5) <= upTo));
    setErrors(shown);
    const first = Object.keys(shown)[0];
    if (first) {
      toast.error(shown[first]);
      setStep(STEP_OF_FIELD[first] || step);
      return null;
    }
    return built.request;
  }

  async function persist(): Promise<Promotion | null> {
    const request = check(5);
    if (!request) {
      return null;
    }
    setSaving(true);
    try {
      const result = saved ? await updatePromotion(saved.id, request) : await createPromotion(request);
      setSaved(result);
      return result;
    } catch (error) {
      toast.error(readApiError(error));
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function next() {
    if (!check(step)) {
      return;
    }
    if (step === 4) {
      const result = await persist();
      if (!result) {
        return;
      }
    }
    setStep(Math.min(5, step + 1));
  }

  async function saveDraft() {
    const result = await persist();
    if (result) {
      toast.success(`${result.number} saved.`);
      navigate(`${PROMOTIONS}/${result.id}`);
    }
  }

  async function start() {
    const result = await persist();
    if (!result) {
      return;
    }
    setSaving(true);
    try {
      if (result.status === "paused") {
        await changePromotionStatus([result.id], "resume");
      } else {
        await activatePromotion(result.id);
      }
      toast.success(`${result.name} is on. It applies from ${new Date(result.startsAt).toLocaleString()}.`);
      navigate(`${PROMOTIONS}/${result.id}`);
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setSaving(false);
    }
  }

  function generateCode() {
    const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    set("code", `SAVE-${Array.from({ length: 6 }, () => letters[Math.floor(Math.random() * letters.length)]).join("")}`);
  }

  const problemStep = (problem: string) =>
    /name|percentage|amount|quantit|price|tier|set size|bundle|gift|items on sale|code|spend|reward/i.test(problem) ? 2 : /customer|store|share/i.test(problem) ? 3 : /date|end/i.test(problem) ? 4 : 5;

  return (
    <>
      <PageHeading
        backTo={saved ? `${PROMOTIONS}/${saved.id}` : PROMOTIONS}
        backLabel={saved ? saved.number : "Promotions"}
        title={record ? `Edit ${record.name}` : "Create an offer"}
        context={saved ? `${saved.number} · ${saved.statusLabel}` : "Offer setup"}
        action={
          <>
            <Button variant="secondary" loading={saving} onClick={saveDraft}>
              Save draft
            </Button>
            {step === 5 ? (
              <Button variant="primary" loading={saving} disabled={Boolean(saved?.problems.length)} onClick={start}>
                {saved?.status === "paused" ? "Resume offer" : "Start offer"}
              </Button>
            ) : (
              <Button variant="primary" loading={saving} onClick={next}>
                Next
              </Button>
            )}
          </>
        }
      />
      <Steps steps={STEPS} current={step} />
      <div className="doc-case">
        {step === 1 ? (
          <>
            <Panel title="Same-item favourites" note="Pick one. You can change it later.">
              <div className="offer-favourites">
                {FAVOURITES.map((favourite) => (
                  <Button
                    key={favourite.buy}
                    variant="secondary"
                    onClick={() => {
                      setForm({ ...withType(form, "buy_x_get_y"), name: form.name || favourite.label, buyQuantity: String(favourite.buy), getQuantity: "1", rewardKind: "free" });
                      setStep(2);
                    }}
                  >
                    {favourite.label}
                  </Button>
                ))}
              </div>
            </Panel>
            {(["product", "order"] as const).map((group) => (
              <Panel key={group} title={group === "product" ? "Product discounts" : "Order discounts"} note={group === "product" ? "Discount items in the basket." : "Discount the whole basket."}>
                <div className="offer-types">
                  {data.types
                    .filter((type) => type.class === group)
                    .map((type) => (
                      <button key={type.value} type="button" className={form.type === type.value ? "offer-type selected" : "offer-type"} onClick={() => setForm(withType(form, type.value))}>
                        <strong>{type.title}</strong>
                        <span>{type.label}</span>
                        <small>{type.description}</small>
                      </button>
                    ))}
                </div>
              </Panel>
            ))}
          </>
        ) : null}

        {step === 2 ? (
          <Panel title={typeInfo?.title || "Set reward"} note={typeInfo?.description}>
            <div className="form">
              <div className="form-row">
                <TextField label="Offer name" placeholder="Weekend sale" value={form.name} maxLength={150} error={errors.name} onChange={(name) => set("name", name)} />
                <SelectField label="How does it apply?" value={form.method} options={data.methods} onChange={(method) => set("method", method)} />
              </div>
              {form.method === "code" ? (
                <div className="form-row align-end">
                  <TextField label="Discount code" placeholder="SAVE10" value={form.code} maxLength={40} error={errors.code} onChange={(code) => set("code", code.toUpperCase())} />
                  <div className="line-action">
                    <Button variant="secondary" onClick={generateCode}>
                      Generate
                    </Button>
                  </div>
                </div>
              ) : null}
              {hasValue(form.type) ? (
                <div className="form-row">
                  <TextField
                    label={valueLabel(form.type)}
                    type="number"
                    placeholder={isPercentType(form.type) ? "10" : "0.00"}
                    value={form.value}
                    error={errors.value}
                    onChange={(value) => set("value", value)}
                  />
                  {usesSets(form.type) ? (
                    <TextField label="Items in each set" type="number" placeholder="3" value={form.setQuantity} onChange={(setQuantity) => set("setQuantity", setQuantity)} />
                  ) : null}
                </div>
              ) : null}
              {form.type === "amount_off_products" ? (
                <CheckboxField
                  label="Take the amount off once per order"
                  tip="Off: the amount comes off every eligible item. On: it comes off once, spread over the eligible items."
                  checked={form.amountOncePerOrder}
                  onChange={(amountOncePerOrder) => set("amountOncePerOrder", amountOncePerOrder)}
                />
              ) : null}
              {form.type === "buy_x_get_y" ? (
                <>
                  <div className="form-row">
                    <TextField label="Customer buys this many" type="number" placeholder="2" value={form.buyQuantity} onChange={(buyQuantity) => set("buyQuantity", buyQuantity)} />
                    <TextField label="Customer gets this many" type="number" placeholder="1" value={form.getQuantity} onChange={(getQuantity) => set("getQuantity", getQuantity)} />
                  </div>
                  <div className="form-row">
                    <SelectField label="Reward" value={form.rewardKind} options={data.rewardKinds} onChange={(rewardKind) => set("rewardKind", rewardKind)} />
                    {form.rewardKind !== "free" ? (
                      <TextField
                        label={form.rewardKind === "percent" ? "Percentage off each reward" : "Money off each reward"}
                        type="number"
                        placeholder={form.rewardKind === "percent" ? "50" : "5.00"}
                        value={form.rewardValue}
                        error={errors.rewardValue}
                        onChange={(rewardValue) => set("rewardValue", rewardValue)}
                      />
                    ) : null}
                  </div>
                </>
              ) : null}
              {form.type === "spend_get_item" ? (
                <div className="form-row">
                  <TextField label="Spend at least" type="number" placeholder="80.00" value={form.minimumSpend} onChange={(minimumSpend) => set("minimumSpend", minimumSpend)} />
                  <TextField label="Number of free items" type="number" placeholder="1" value={form.getQuantity} onChange={(getQuantity) => set("getQuantity", getQuantity)} />
                  <TextField label="Maximum gift value (empty = no cap)" type="number" placeholder="0.00" value={form.rewardValue} onChange={(rewardValue) => set("rewardValue", rewardValue)} />
                </div>
              ) : null}
              {hasTiers(form.type) ? <TierEditor tiers={form.tiers} spend={form.type === "spend_tiers"} error={errors.tiers} onChange={(tiers) => set("tiers", tiers)} /> : null}
              <TargetPicker title={qualifyLabel(form.type)} role="qualify" targets={form.targets} data={data} withQuantity={form.type === "bundle_price"} onChange={(targets) => set("targets", targets)} />
              {hasRewardItems(form.type) ? (
                <TargetPicker
                  title={form.type === "buy_x_get_y" ? "Which items are the reward? (empty = the same items)" : "Which item is the gift?"}
                  role="reward"
                  targets={form.targets}
                  data={data}
                  onChange={(targets) => set("targets", targets)}
                />
              ) : null}
              <TargetPicker title="Leave these out" role="exclude" targets={form.targets} data={data} onChange={(targets) => set("targets", targets)} />
              {form.type !== "spend_get_item" ? (
                <div className="form-row">
                  <SelectField label="Minimum purchase" value={form.requirement} options={data.requirements} onChange={(requirement) => set("requirement", requirement)} />
                  {form.requirement === "spend" ? (
                    <TextField label="Minimum spend" type="number" placeholder="50.00" value={form.minimumSpend} onChange={(minimumSpend) => set("minimumSpend", minimumSpend)} />
                  ) : null}
                  {form.requirement === "quantity" ? (
                    <TextField label="Minimum quantity" type="number" placeholder="2" value={form.minimumQuantity} onChange={(minimumQuantity) => set("minimumQuantity", minimumQuantity)} />
                  ) : null}
                </div>
              ) : null}
            </div>
          </Panel>
        ) : null}

        {step === 3 ? (
          <Panel title="Who & where">
            <div className="form">
              <div className="form-row">
                <SelectField label="Customers" value={form.audience} options={data.audiences} onChange={(audience) => set("audience", audience)} />
                <SelectField
                  label="Sales channel"
                  value={form.channelId}
                  options={[{ value: "", label: "All channels" }, ...data.channels.map((channel) => ({ value: channel.id, label: channel.name }))]}
                  onChange={(channelId) => set("channelId", channelId)}
                />
              </div>
              {form.audience === "groups" ? (
                <div className="check-grid">
                  {data.customerGroups.length === 0 ? <p className="calc-line">No customer groups yet. Add them in Customers.</p> : null}
                  {data.customerGroups.map((group) => (
                    <CheckboxField key={group.id} label={group.name} checked={form.customerGroupIds.includes(group.id)} onChange={(checked) => toggle("customerGroupIds", group.id, checked)} />
                  ))}
                </div>
              ) : null}
              {form.audience === "customers" ? <CustomerPicker customers={form.customers} onChange={(customers) => set("customers", customers)} /> : null}
              <SelectField label="Stores" value={form.locationScope} options={data.locationScopes} onChange={(locationScope) => set("locationScope", locationScope)} />
              {form.locationScope === "selected" ? (
                <>
                  <p className="calc-line">Choose any mix of stores and store groups. Stores added to a group later get the offer too.</p>
                  <div className="check-grid">
                    {data.locations.map((location) => (
                      <CheckboxField key={location.id} label={location.name} checked={form.locationIds.includes(location.id)} onChange={(checked) => toggle("locationIds", location.id, checked)} />
                    ))}
                  </div>
                  {data.locationGroups.length > 0 ? (
                    <div className="check-grid">
                      {data.locationGroups.map((group) => (
                        <CheckboxField
                          key={group.id}
                          label={`${group.name} (group)`}
                          checked={form.locationGroupIds.includes(group.id)}
                          onChange={(checked) => toggle("locationGroupIds", group.id, checked)}
                        />
                      ))}
                    </div>
                  ) : null}
                </>
              ) : null}
              {hasFranchise && form.locationScope !== "company" ? (
                <>
                  <p className="form-subhead">Franchise stores</p>
                  <div className="form-row">
                    <SelectField label="Franchise participation" value={form.franchiseParticipation} options={data.participations} onChange={(value) => set("franchiseParticipation", value)} />
                    <SelectField label="Who pays the discount" value={form.funding} options={data.fundings} onChange={(funding) => set("funding", funding)} />
                  </div>
                  {form.funding === "split" ? (
                    <TextField
                      label="Head office share (%)"
                      type="number"
                      placeholder="50"
                      tip="The rest is paid by the franchisee."
                      value={form.headOfficeSharePercent}
                      error={errors.share}
                      onChange={(value) => set("headOfficeSharePercent", value)}
                    />
                  ) : null}
                </>
              ) : null}
            </div>
          </Panel>
        ) : null}

        {step === 4 ? (
          <Panel title="Dates & limits">
            <div className="form">
              {errors.dates ? <p className="field-error">{errors.dates}</p> : null}
              <div className="form-row">
                <TextField label="Starts" type="date" value={form.startDate} onChange={(startDate) => set("startDate", startDate)} />
                <TextField label="Start time" type="time" value={form.startTime} onChange={(startTime) => set("startTime", startTime)} />
                <TextField label="Ends (optional)" type="date" value={form.endDate} onChange={(endDate) => set("endDate", endDate)} />
                <TextField label="End time" type="time" value={form.endTime} onChange={(endTime) => set("endTime", endTime)} />
              </div>
              <p className="form-subhead">Repeat on days and hours</p>
              <div className="check-grid">
                {data.weekdays.map((day) => (
                  <CheckboxField
                    key={day.value}
                    label={day.label}
                    checked={(form.weekdays & Number(day.value)) !== 0}
                    onChange={(checked) => set("weekdays", checked ? form.weekdays | Number(day.value) : form.weekdays & ~Number(day.value))}
                  />
                ))}
              </div>
              <p className="calc-line">No days selected means every day. Hours use each store's own time zone.</p>
              <div className="form-row">
                <TextField label="Daily start" type="time" value={form.dailyStart} error={errors.hours} onChange={(dailyStart) => set("dailyStart", dailyStart)} />
                <TextField label="Daily end" type="time" value={form.dailyEnd} onChange={(dailyEnd) => set("dailyEnd", dailyEnd)} />
              </div>
              <p className="form-subhead">Usage limits & profit protection</p>
              {errors.limits ? <p className="field-error">{errors.limits}</p> : null}
              <div className="form-row">
                <TextField label="Total uses (empty = unlimited)" type="number" placeholder="0" value={form.maxUses} onChange={(maxUses) => set("maxUses", maxUses)} />
                <TextField label="Times per order (empty = unlimited)" type="number" placeholder="0" value={form.maxPerOrder} onChange={(maxPerOrder) => set("maxPerOrder", maxPerOrder)} />
              </div>
              <div className="form-row">
                <TextField label="Budget (empty = no budget)" type="number" placeholder="0.00" value={form.budget} onChange={(budget) => set("budget", budget)} />
                <TextField
                  label="Minimum profit margin (%)"
                  type="number"
                  placeholder="0"
                  tip="The offer does not apply when the basket's margin would drop below this, using cost of goods."
                  value={form.minimumMarginPercent}
                  onChange={(minimumMarginPercent) => set("minimumMarginPercent", minimumMarginPercent)}
                />
              </div>
              <CheckboxField label="Once per customer" checked={form.oncePerCustomer} onChange={(oncePerCustomer) => set("oncePerCustomer", oncePerCustomer)} />
              <p className="calc-line">Total uses, budget and once per customer are counted from sales once the till is connected.</p>
              <p className="form-subhead">Combining</p>
              {isOrder ? (
                <CheckboxField
                  label="Can combine with product discounts"
                  tip="Both offers must allow it. Product discounts apply first, then one order discount."
                  checked={form.combinesWithProduct}
                  onChange={(combinesWithProduct) => set("combinesWithProduct", combinesWithProduct)}
                />
              ) : (
                <CheckboxField
                  label="Can combine with order discounts"
                  tip="Both offers must allow it. Product discounts apply first, then one order discount."
                  checked={form.combinesWithOrder}
                  onChange={(combinesWithOrder) => set("combinesWithOrder", combinesWithOrder)}
                />
              )}
              <TextAreaField
                label="Message to customers (optional)"
                placeholder="Shown on the receipt and online, such as 'Weekend sale: 20% off'."
                value={form.customerMessage}
                onChange={(customerMessage) => set("customerMessage", customerMessage)}
              />
            </div>
          </Panel>
        ) : null}

        {step === 5 && saved ? (
          <>
            <Panel title={saved.name} note={`${saved.typeLabel} · ${optionLabel(data.methods, saved.method)}${saved.code ? ` · ${saved.code}` : ""}`}>
              <p className="calc-line">
                <strong>{saved.summary}</strong>
                {` · ${optionLabel(data.locationScopes, saved.locationScope)} · from ${new Date(saved.startsAt).toLocaleString()}${saved.endsAt ? ` to ${new Date(saved.endsAt).toLocaleString()}` : ", no end date"}`}
              </p>
              {saved.problems.length > 0 ? (
                <ul className="offer-problems">
                  {saved.problems.map((problem) => (
                    <li key={problem}>
                      <button type="button" onClick={() => setStep(problemStep(problem))}>
                        {problem}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="calc-line">Ready to start.</p>
              )}
            </Panel>
            <TestBasket data={data} promotionId={saved.id} beforeTest={async () => (await persist())?.id || null} />
          </>
        ) : null}
        {step > 1 ? (
          <div>
            <Button variant="secondary" onClick={() => setStep(step - 1)}>
              Back
            </Button>
          </div>
        ) : null}
      </div>
    </>
  );
}
