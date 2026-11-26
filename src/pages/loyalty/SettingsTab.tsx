import { useState } from "react";
import { Button, SelectField, Switch, TextField } from "../../components/form-items";
import { Panel, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import type { GiftCardFormData, LoyaltyFormData } from "../../services/formDataApi";
import { saveLoyaltySettings, type LoyaltySettings } from "../../services/loyaltyApi";
import { GiftCardSettingsTab } from "./GiftCardSettingsTab";
import { stampText } from "./model";

type Props = {
  giftData: GiftCardFormData | null;
  loyaltyData: LoyaltyFormData | null;
  onGiftSaved: () => void;
  onLoyaltySaved: () => void;
};

export function SettingsTab({ giftData, loyaltyData, onGiftSaved, onLoyaltySaved }: Props) {
  return (
    <>
      {loyaltyData ? <LoyaltySettingsPanel data={loyaltyData} onSaved={onLoyaltySaved} /> : null}
      {giftData ? <GiftCardSettingsTab data={giftData} onSaved={onGiftSaved} /> : null}
    </>
  );
}

type Numbers = { inactiveMonths: string; adjustmentThreshold: string; joiningPoints: string; storeCreditMax: string };

function LoyaltySettingsPanel({ data, onSaved }: { data: LoyaltyFormData; onSaved: () => void }) {
  const toast = useToast();
  const settings = data.settings;
  const [form, setForm] = useState<LoyaltySettings>(settings);
  const [numbers, setNumbers] = useState<Numbers>({
    inactiveMonths: String(settings.inactiveMonths),
    adjustmentThreshold: String(settings.adjustmentThreshold),
    joiningPoints: String(settings.joiningPoints),
    storeCreditMax: String(settings.storeCreditMax),
  });
  const [busy, setBusy] = useState(false);
  const manage = data.canManageProgram;
  const flag = (key: keyof LoyaltySettings) => (checked: boolean) => setForm({ ...form, [key]: checked });
  const number = (key: keyof Numbers) => (value: string) => setNumbers({ ...numbers, [key]: value });

  async function save() {
    const inactiveMonths = Number(numbers.inactiveMonths);
    if (!Number.isInteger(inactiveMonths) || inactiveMonths < 1 || inactiveMonths > 120) {
      toast.error("Points can expire after 1 to 120 months without activity.");
      return;
    }
    if (!(Number(numbers.adjustmentThreshold) >= 0) || !(Number(numbers.joiningPoints) >= 0)) {
      toast.error("Points must be zero or more.");
      return;
    }
    if (!(Number(numbers.storeCreditMax) > 0)) {
      toast.error("The largest store credit must be more than $0.00.");
      return;
    }
    setBusy(true);
    try {
      await saveLoyaltySettings({
        ...form,
        inactiveMonths,
        adjustmentThreshold: Number(numbers.adjustmentThreshold),
        joiningPoints: Number(numbers.joiningPoints),
        storeCreditMax: Number(numbers.storeCreditMax),
      });
      toast.success("Loyalty and store credit settings saved.");
      onSaved();
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="doc-case">
      <Panel
        title="Loyalty controls"
        note={settings.updatedAt ? `Last changed ${stampText(settings.updatedAt)}${settings.updatedByName ? ` by ${settings.updatedByName}` : ""}.` : "Defaults apply until you save."}
        action={
          manage ? (
            <Button variant="primary" loading={busy} onClick={save}>
              Save settings
            </Button>
          ) : null
        }
      >
        <div className="form">
          <Switch label="Expire inactive points" hint="Points go when a member has not earned or redeemed for the months below." checked={form.expireInactivePoints} disabled={!manage} onChange={flag("expireInactivePoints")} />
          <Switch label="Allow reward stacking" hint="Members may use compatible rewards in one sale." checked={form.allowRewardStacking} disabled={!manage} onChange={flag("allowRewardStacking")} />
          <Switch label="Allow negative points" hint="Otherwise balances stop at zero after returns or adjustments." checked={form.allowNegativePoints} disabled={!manage} onChange={flag("allowNegativePoints")} />
          <Switch label="Reverse points on refunds" hint="Take back the matching share of points, credit and progress." checked={form.reverseOnRefund} disabled={!manage} onChange={flag("reverseOnRefund")} />
          <div className="form-row">
            <TextField label="Inactive months before expiry" type="number" inputMode="numeric" value={numbers.inactiveMonths} readOnly={!manage} onChange={number("inactiveMonths")} />
            <TextField label="Joining points" type="number" inputMode="numeric" value={numbers.joiningPoints} hint="Given when a member is added" readOnly={!manage} onChange={number("joiningPoints")} />
          </div>
          <div className="form-row">
            <SelectField
              label="Manual adjustment approval"
              value={form.adjustmentApproval}
              options={data.adjustmentApprovals}
              onChange={(value) => manage && setForm({ ...form, adjustmentApproval: value })}
            />
            {form.adjustmentApproval === "above" ? (
              <TextField label="Approval above (points)" type="number" inputMode="numeric" value={numbers.adjustmentThreshold} readOnly={!manage} onChange={number("adjustmentThreshold")} />
            ) : null}
          </div>
          <p className="form-section">Store credit controls</p>
          <div className="form-row">
            <SelectField
              label="Default expiry"
              value={String(form.storeCreditExpiryMonths)}
              options={data.storeCreditExpiries}
              onChange={(value) => manage && setForm({ ...form, storeCreditExpiryMonths: Number(value) })}
            />
            <TextField label="Largest credit" type="number" inputMode="decimal" value={numbers.storeCreditMax} readOnly={!manage} onChange={number("storeCreditMax")} />
          </div>
          <p className="calc-line">Who can issue store credit is set by the Issue store credit permission in Staff › Roles.</p>
        </div>
      </Panel>
    </div>
  );
}
