import { useEffect, useState } from "react";
import { HistoryPanel } from "../../components/catalogue/HistoryPanel";
import { Button, CellInput, CheckboxField, SelectField, TextField } from "../../components/form-items";
import { ConfirmDialog, PageLoader, Panel, Steps, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import type { LoyaltyFormData } from "../../services/formDataApi";
import { activateLoyaltyProgram, getLoyaltyProgram, pauseLoyaltyProgram, saveLoyaltyProgram, type LoyaltyProgram, type LoyaltyRules } from "../../services/loyaltyApi";
import { lineKey, moneyText } from "../inventory/model";
import { SkuSearch } from "../products/bits";
import { LoyaltyTest } from "./LoyaltyTest";
import { PROGRAM_PILL, rulesFrom, type RuleForm, type TierForm } from "./model";

const STEPS = ["Reward", "Eligibility", "Customer experience", "Review & start"];
const POINT_TYPES = ["points", "products", "categories", "tiers", "multistore"];
const MILESTONE_TYPES = ["spend", "stamp", "visits", "gamified"];
const PRODUCT_TYPES = ["products", "stamp"];

function formFrom(program: LoyaltyProgram): RuleForm {
  return {
    type: program.type,
    pointsEarned: String(program.pointsEarned),
    spendUnit: String(program.spendUnit),
    rounding: program.rounding,
    pointsPerDollarRedeemed: String(program.pointsPerDollarRedeemed),
    minimumSpend: String(program.minimumSpend),
    cashbackPercent: String(program.cashbackPercent),
    cashbackCap: String(program.cashbackCap),
    target: String(program.target),
    rewardAmount: String(program.rewardAmount),
    visitHours: String(program.visitHours),
    channels: program.channels,
    locationIds: program.locationIds,
    products: program.products,
    categoryIds: program.categoryIds,
    tiers: program.tiers.map((tier) => ({ key: lineKey(), id: tier.id, name: tier.name, spend: String(tier.spend), multiplier: String(tier.multiplier), memberCount: tier.memberCount })),
  };
}

export function ProgramBuilder({ data }: { data: LoyaltyFormData }) {
  const toast = useToast();
  const [program, setProgram] = useState<LoyaltyProgram | null>(null);
  const [form, setForm] = useState<RuleForm | null>(null);
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<"activate" | "pause" | null>(null);
  const manage = data.canManageProgram;

  useEffect(() => {
    let live = true;
    getLoyaltyProgram()
      .then((result) => {
        if (live) {
          setProgram(result);
          setForm(formFrom(result));
        }
      })
      .catch((error) => toast.error(readApiError(error)));
    return () => {
      live = false;
    };
  }, [toast]);

  if (!program || !form) {
    return <PageLoader label="Loading program" />;
  }

  const current = form;
  const typeInfo = data.types.find((type) => type.value === current.type);
  const set = (key: keyof RuleForm, value: RuleForm[keyof RuleForm]) => setForm({ ...current, [key]: value });
  const toggle = (key: "locationIds" | "categoryIds", id: string, checked: boolean) => set(key, checked ? [...current[key], id] : current[key].filter((value) => value !== id));
  const changedType = program.saved && program.type !== current.type && program.activatedAt != null;

  async function run(action: (rules: LoyaltyRules) => Promise<LoyaltyProgram>, message: string) {
    setConfirm(null);
    setBusy(true);
    try {
      const result = await action(rulesFrom(current));
      setProgram(result);
      setForm(formFrom(result));
      toast.success(message);
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setBusy(false);
    }
  }

  function setTier(key: string, values: Partial<TierForm>) {
    set(
      "tiers",
      current.tiers.map((tier) => (tier.key === key ? { ...tier, ...values } : tier)),
    );
  }

  return (
    <>
      <Panel
        title="Program type"
        note="One program runs at a time. Members earn on paid sales once the till is connected."
        action={<span className={PROGRAM_PILL[program.status]}>{program.statusLabel}</span>}
      >
        <div className="offer-types">
          {data.types.map((type) => (
            <button key={type.value} type="button" disabled={!manage} className={current.type === type.value ? "offer-type selected" : "offer-type"} onClick={() => set("type", type.value)}>
              <strong>{type.label}</strong>
              <span>{type.summary}</span>
              <small>{type.example}</small>
            </button>
          ))}
        </div>
        {changedType ? <p className="notice-row">Changing the program type restarts stamp, visit and spend progress for every member when you save.</p> : null}
      </Panel>
      <Steps steps={STEPS} current={step} />
      <div className="doc-case">
        {step === 1 ? (
          <Panel title={`${typeInfo?.label ?? "Program"} reward`} note={typeInfo?.summary}>
            <div className="form">
              {POINT_TYPES.includes(current.type) ? (
                <div className="form-row">
                  <TextField label="Points earned" type="number" inputMode="decimal" value={current.pointsEarned} onChange={(value) => set("pointsEarned", value)} />
                  <TextField label="For every spend of" type="number" inputMode="decimal" value={current.spendUnit} hint="Dollars, before tax" onChange={(value) => set("spendUnit", value)} />
                  <SelectField label="Rounding" value={current.rounding} options={data.roundings} onChange={(value) => set("rounding", value)} />
                </div>
              ) : null}
              {current.type === "cashback" ? (
                <div className="form-row">
                  <TextField label="Cashback rate (%)" type="number" inputMode="decimal" value={current.cashbackPercent} onChange={(value) => set("cashbackPercent", value)} />
                  <TextField label="Most credit per sale" type="number" inputMode="decimal" value={current.cashbackCap} hint="0 means no limit" onChange={(value) => set("cashbackCap", value)} />
                </div>
              ) : null}
              {MILESTONE_TYPES.includes(current.type) ? (
                <div className="form-row">
                  <TextField
                    label={current.type === "spend" ? "Eligible spend target ($)" : current.type === "stamp" ? "Qualifying items" : "Qualifying visits"}
                    type="number"
                    inputMode="decimal"
                    value={current.target}
                    onChange={(value) => set("target", value)}
                  />
                  <TextField label="Store credit reward" type="number" inputMode="decimal" value={current.rewardAmount} hint="Each time the target is reached" onChange={(value) => set("rewardAmount", value)} />
                  {current.type === "visits" || current.type === "gamified" ? (
                    <TextField label="Hours between visits" type="number" inputMode="numeric" value={current.visitHours} onChange={(value) => set("visitHours", value)} />
                  ) : null}
                </div>
              ) : null}
              {PRODUCT_TYPES.includes(current.type) ? (
                <>
                  <p className="form-subhead">Qualifying products</p>
                  <div className="chip-row">
                    {current.products.map((product) => (
                      <span key={product.id} className="chip">
                        {product.name}
                        {manage ? (
                          <button type="button" aria-label={`Remove ${product.name}`} onClick={() => set("products", current.products.filter((item) => item.id !== product.id))}>
                            ×
                          </button>
                        ) : null}
                      </span>
                    ))}
                  </div>
                  {manage ? (
                    <SkuSearch
                      label="Add a product"
                      onPick={(sku) => {
                        if (!current.products.some((product) => product.id === sku.productId)) {
                          set("products", [...current.products, { id: sku.productId, name: sku.name }]);
                        }
                      }}
                    />
                  ) : null}
                </>
              ) : null}
              {current.type === "categories" ? (
                <>
                  <p className="form-subhead">Qualifying categories</p>
                  <div className="check-grid">
                    {data.categories.map((category) => (
                      <CheckboxField
                        key={category.id}
                        label={category.parentName ? `${category.parentName} › ${category.name}` : category.name}
                        checked={current.categoryIds.includes(category.id)}
                        onChange={(checked) => toggle("categoryIds", category.id, checked)}
                      />
                    ))}
                  </div>
                </>
              ) : null}
            </div>
          </Panel>
        ) : null}
        {step === 2 ? (
          <Panel title="Eligibility" note="Members earn on product spend after discounts, excluding tax, delivery and gift cards.">
            <div className="form">
              <div className="form-row">
                <SelectField label="Channels" value={current.channels} options={data.channels} onChange={(value) => set("channels", value)} />
                <TextField label="Minimum eligible spend per sale" type="number" inputMode="decimal" value={current.minimumSpend} onChange={(value) => set("minimumSpend", value)} />
              </div>
              <p className="form-subhead">Stores · leave all unticked for every store</p>
              <div className="check-grid">
                {data.locations.map((location) => (
                  <CheckboxField key={location.id} label={location.name} checked={current.locationIds.includes(location.id)} onChange={(checked) => toggle("locationIds", location.id, checked)} />
                ))}
              </div>
            </div>
          </Panel>
        ) : null}
        {step === 3 ? (
          <>
            <Panel title="Redeeming points" note="At the till, members pay with points at this rate.">
              <div className="form-row">
                <TextField
                  label="Points for each $1"
                  type="number"
                  inputMode="numeric"
                  value={current.pointsPerDollarRedeemed}
                  hint={`${current.pointsPerDollarRedeemed || 0} points = $1.00`}
                  onChange={(value) => set("pointsPerDollarRedeemed", value)}
                />
              </div>
            </Panel>
            <Panel
              title="Tiers"
              note="A member's tier comes from their eligible spend. Tier-based programs multiply points by the tier's multiplier."
              action={
                manage && current.tiers.length < 8 ? (
                  <button type="button" className="text-btn" onClick={() => set("tiers", [...current.tiers, { key: lineKey(), id: null, name: "", spend: "", multiplier: "1", memberCount: 0 }])}>
                    Add tier
                  </button>
                ) : null
              }
            >
              <div className="table-wrap">
                <table className="record-table">
                  <thead>
                    <tr>
                      <th>Tier</th>
                      <th>From spend ($)</th>
                      <th>Points multiplier</th>
                      <th aria-label="Action" />
                    </tr>
                  </thead>
                  <tbody>
                    {current.tiers.map((tier) => (
                      <tr key={tier.key}>
                        <td>
                          <CellInput label="Tier name" value={tier.name} onChange={(name) => setTier(tier.key, { name })} />
                        </td>
                        <td>
                          <CellInput label={`Spend for ${tier.name}`} value={tier.spend} onChange={(spend) => setTier(tier.key, { spend })} />
                        </td>
                        <td>
                          <CellInput label={`Multiplier for ${tier.name}`} value={tier.multiplier} onChange={(multiplier) => setTier(tier.key, { multiplier })} />
                        </td>
                        <td>
                          {manage && tier.memberCount === 0 ? (
                            <button type="button" className="text-btn" onClick={() => set("tiers", current.tiers.filter((item) => item.key !== tier.key))}>
                              Remove
                            </button>
                          ) : (
                            <span className="cell-sub">{tier.memberCount > 0 ? `${tier.memberCount} start here` : ""}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
            <Panel title="Customer experience">
              <p className="calc-line">Find or enrol the customer at the till or online. Paid sales update their points and store credit in the same records you see in Members.</p>
              <p className="calc-line">Each member has a printable card with a QR code of their member number. Phone wallet cards, welcome messages and reminders arrive when those services are connected.</p>
            </Panel>
          </>
        ) : null}
        {step === 4 ? (
          <>
            <Panel title="Review">
              <dl className="detail-list">
                <dt>Program</dt>
                <dd>{typeInfo?.label}</dd>
                <dt>Channels</dt>
                <dd>{data.channels.find((channel) => channel.value === current.channels)?.label}</dd>
                <dt>Stores</dt>
                <dd>{current.locationIds.length === 0 ? "Every store" : `${current.locationIds.length} chosen`}</dd>
                <dt>Minimum spend</dt>
                <dd>{Number(current.minimumSpend) > 0 ? moneyText(Number(current.minimumSpend)) : "None"}</dd>
                <dt>Redeeming</dt>
                <dd>{`${current.pointsPerDollarRedeemed} points = $1.00`}</dd>
                <dt>Saved rule</dt>
                <dd>{program.saved ? program.rule : "Not saved yet"}</dd>
              </dl>
              {program.problems.length > 0 && program.saved ? (
                <ul className="offer-problems">
                  {program.problems.map((problem) => (
                    <li key={problem}>{problem}</li>
                  ))}
                </ul>
              ) : null}
            </Panel>
            <LoyaltyTest data={data} form={current} />
          </>
        ) : null}
        <div className="list-tools">
          <div className="heading-actions">
            {step > 1 ? (
              <Button variant="secondary" onClick={() => setStep(step - 1)}>
                Back
              </Button>
            ) : null}
            {step < STEPS.length ? (
              <Button variant="secondary" onClick={() => setStep(step + 1)}>
                Continue
              </Button>
            ) : null}
          </div>
          {manage ? (
            <div className="heading-actions">
              {program.status === "active" ? (
                <Button variant="ghost" disabled={busy} onClick={() => setConfirm("pause")}>
                  Pause earning
                </Button>
              ) : null}
              <Button variant="secondary" loading={busy} onClick={() => run(saveLoyaltyProgram, "Loyalty program saved.")}>
                Save
              </Button>
              {program.status !== "active" ? (
                <Button variant="primary" loading={busy} onClick={() => setConfirm("activate")}>
                  Start earning
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
        {program.events.length > 0 ? <HistoryPanel events={program.events} /> : null}
      </div>
      <ConfirmDialog
        open={confirm === "activate"}
        title="Start earning"
        message="Members will earn with these rules on every paid sale. You can pause at any time."
        confirmLabel="Start earning"
        busy={busy}
        onConfirm={() => run(activateLoyaltyProgram, "Loyalty earning started.")}
        onClose={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={confirm === "pause"}
        title="Pause earning"
        message="Members stop earning until you start again. Points already earned stay."
        confirmLabel="Pause earning"
        busy={busy}
        onConfirm={async () => {
          setConfirm(null);
          setBusy(true);
          try {
            const result = await pauseLoyaltyProgram();
            setProgram(result);
            toast.success("Loyalty earning paused.");
          } catch (error) {
            toast.error(readApiError(error));
          } finally {
            setBusy(false);
          }
        }}
        onClose={() => setConfirm(null)}
      />
    </>
  );
}
