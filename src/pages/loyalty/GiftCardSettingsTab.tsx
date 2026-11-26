import { useState } from "react";
import { Button, Switch, TextField } from "../../components/form-items";
import { Panel, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import type { GiftCardFormData } from "../../services/formDataApi";
import { saveGiftCardSettings, type GiftCardSettings } from "../../services/giftCardApi";
import { stampText } from "./model";

type Props = { data: GiftCardFormData; onSaved: () => void };

type NumberFields = { minValue: string; maxValue: string; expiryMonths: string; approvalThreshold: string };

export function GiftCardSettingsTab({ data, onSaved }: Props) {
  const toast = useToast();
  const settings = data.settings;
  const [flags, setFlags] = useState<GiftCardSettings>(settings);
  const [numbers, setNumbers] = useState<NumberFields>({
    minValue: String(settings.minValue),
    maxValue: String(settings.maxValue),
    expiryMonths: String(settings.expiryMonths),
    approvalThreshold: settings.approvalThreshold == null ? "" : String(settings.approvalThreshold),
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const manage = data.canManageSetup;
  const flag = (key: keyof GiftCardSettings) => (checked: boolean) => setFlags({ ...flags, [key]: checked });
  const number = (key: keyof NumberFields) => (value: string) => setNumbers({ ...numbers, [key]: value });

  async function save() {
    const minValue = Number(numbers.minValue);
    const maxValue = Number(numbers.maxValue);
    const expiryMonths = Number(numbers.expiryMonths);
    const approval = numbers.approvalThreshold.trim() ? Number(numbers.approvalThreshold) : null;
    const found: Record<string, string> = {};
    if (!(minValue > 0)) {
      found.minValue = "The smallest card value must be more than $0.00.";
    }
    if (!(maxValue >= minValue) || maxValue > 10000) {
      found.maxValue = "The largest card value must be between the smallest value and $10,000.00.";
    }
    if (!Number.isInteger(expiryMonths) || expiryMonths < 0 || expiryMonths > 120) {
      found.expiryMonths = "Expiry must be from 0 (no expiry) to 120 months.";
    } else if (settings.minimumExpiryMonths > 0 && expiryMonths !== 0 && expiryMonths < settings.minimumExpiryMonths) {
      found.expiryMonths = `In Australia gift cards must last at least ${settings.minimumExpiryMonths} months.`;
    }
    if (approval != null && !(approval > 0)) {
      found.approvalThreshold = "The approval amount must be more than $0.00, or left empty for no approval.";
    }
    setErrors(found);
    if (Object.keys(found).length > 0) {
      return;
    }
    setBusy(true);
    try {
      await saveGiftCardSettings({ ...flags, minValue, maxValue, expiryMonths, approvalThreshold: approval });
      toast.success("Gift card settings saved.");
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
        title="Gift card controls"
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
          <Switch label="Allow card reloads" hint="Customers can add value to an active card." checked={flags.allowReloads} disabled={!manage} onChange={flag("allowReloads")} />
          <Switch label="Return refunds to gift card" hint="The till offers the original card first." checked={flags.refundToCard} disabled={!manage} onChange={flag("refundToCard")} />
          <Switch label="Redeem at all locations" hint="One balance across every store and online." checked={flags.redeemAtAllLocations} disabled={!manage} onChange={flag("redeemAtAllLocations")} />
          <Switch label="Block cash redemption" hint="Card value is only spent on purchases, never paid out as cash." checked={flags.blockCashRedemption} disabled={!manage} onChange={flag("blockCashRedemption")} />
          <Switch label="PIN for online redemption" hint="Online use needs the card's four-digit PIN." checked={flags.requirePinOnline} disabled={!manage} onChange={flag("requirePinOnline")} />
          <p className="form-section">Amounts and expiry</p>
          <div className="form-row">
            <TextField label="Smallest amount" type="number" inputMode="decimal" value={numbers.minValue} error={errors.minValue} onChange={number("minValue")} readOnly={!manage} />
            <TextField label="Largest amount" type="number" inputMode="decimal" value={numbers.maxValue} error={errors.maxValue} onChange={number("maxValue")} readOnly={!manage} />
          </div>
          <div className="form-row">
            <TextField
              label="Expiry (months)"
              type="number"
              inputMode="numeric"
              value={numbers.expiryMonths}
              hint={settings.minimumExpiryMonths > 0 ? `At least ${settings.minimumExpiryMonths} months in Australia. 0 means no expiry.` : "0 means no expiry."}
              error={errors.expiryMonths}
              onChange={number("expiryMonths")}
              readOnly={!manage}
            />
            <TextField
              label="Approval above"
              type="number"
              inputMode="decimal"
              value={numbers.approvalThreshold}
              hint="Issues, reloads and adjustments above this amount need gift card approval. Leave empty for none."
              error={errors.approvalThreshold}
              onChange={number("approvalThreshold")}
              readOnly={!manage}
            />
          </div>
        </div>
      </Panel>
    </div>
  );
}
