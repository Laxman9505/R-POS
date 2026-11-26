import type { CSSProperties } from "react";
import { createPortal } from "react-dom";
import { Barcode } from "../../components/catalogue/Barcode";
import { SelectField, TextField } from "../../components/form-items";
import { Panel } from "../../components/ui";
import type { GiftCardFormData, GiftCardThemeOption } from "../../services/formDataApi";
import type { GiftCardActivity } from "../../services/giftCardApi";
import { moneyText } from "../inventory/model";
import { dayText, stampText, type PaymentForm } from "./model";

type GiftCardFaceProps = {
  businessName: string;
  designName: string | null;
  theme: GiftCardThemeOption;
  imageUrl?: string | null;
  number: string;
  balance: number;
  expiresOn: string | null;
  small?: boolean;
};

export function GiftCardFace({ businessName, designName, theme, imageUrl, number, balance, expiresOn, small }: GiftCardFaceProps) {
  const style = { "--gift-colour": theme.colour, "--gift-ink": theme.ink } as CSSProperties;
  return (
    <div className={small ? "gift-face gift-face-small" : "gift-face"} style={style}>
      {imageUrl ? <img className="gift-face-image" src={imageUrl} alt="" /> : null}
      <div className="gift-face-top">
        <b>{businessName}</b>
        <span>{designName || "Gift card"}</span>
      </div>
      <strong className="gift-face-amount">{moneyText(balance)}</strong>
      <div className="gift-face-bottom">
        <span>
          <small>Card number</small>
          <code>{number}</code>
        </span>
        <span>
          <small>Valid until</small>
          {dayText(expiresOn)}
        </span>
      </div>
    </div>
  );
}

export function GiftCardPrint(props: GiftCardFaceProps & { recipientName: string | null; message: string | null }) {
  return createPortal(
    <section className="print-doc gift-print" aria-hidden="true">
      <GiftCardFace {...props} />
      <div className="gift-print-code">
        <Barcode format="code128" value={props.number} text={props.number} height={48} />
      </div>
      {props.recipientName ? <p>For {props.recipientName}</p> : null}
      {props.message ? <p className="gift-print-message">{props.message}</p> : null}
      <p>Show this card at the counter, or enter the number online. Expiry: {dayText(props.expiresOn)}.</p>
    </section>,
    document.body,
  );
}

export function ActivityPanel({ activities }: { activities: GiftCardActivity[] }) {
  return (
    <Panel title="History" note="Every change to this card, newest first.">
      <div className="table-wrap">
        <table className="record-table">
          <thead>
            <tr>
              <th>When</th>
              <th>What</th>
              <th>Amount</th>
              <th>Balance</th>
              <th>By</th>
            </tr>
          </thead>
          <tbody>
            {activities.map((activity) => (
              <tr key={activity.id}>
                <td>{stampText(activity.at)}</td>
                <td>
                  <span className="cell-strong">{activity.typeLabel}</span>
                  <span className="cell-sub">{activityDetail(activity)}</span>
                </td>
                <td>{activity.amount === 0 ? "—" : `${activity.amount > 0 ? "+" : ""}${moneyText(activity.amount)}`}</td>
                <td>{moneyText(activity.balanceAfter)}</td>
                <td>
                  {activity.userName || "—"}
                  <span className="cell-sub">{[activity.channelLabel, activity.locationName].filter(Boolean).join(" · ")}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function activityDetail(activity: GiftCardActivity) {
  return [
    activity.paidViaLabel,
    activity.paymentReference ? `Ref ${activity.paymentReference}` : null,
    activity.relatedCardNumber ? `Card ${activity.relatedCardNumber}` : null,
    activity.reference ? `Sale ${activity.reference}` : null,
    activity.reason,
    activity.note,
  ]
    .filter(Boolean)
    .join(" · ");
}

type PaymentFieldsProps = {
  data: GiftCardFormData;
  form: PaymentForm;
  errors: Record<string, string>;
  presets?: number[];
  onChange: (form: PaymentForm) => void;
};

export function PaymentFields({ data, form, errors, presets, onChange }: PaymentFieldsProps) {
  const set = (key: keyof PaymentForm, value: string) => onChange({ ...form, [key]: value });
  return (
    <>
      {presets && presets.length > 0 ? (
        <div className="chip-row">
          {presets.map((amount) => (
            <button key={amount} type="button" className={Number(form.amount) === amount ? "chip" : "chip-button"} onClick={() => set("amount", String(amount))}>
              {moneyText(amount)}
            </button>
          ))}
        </div>
      ) : null}
      <div className="form-row">
        <TextField
          label="Amount"
          type="number"
          inputMode="decimal"
          value={form.amount}
          hint={`${moneyText(data.settings.minValue)} to ${moneyText(data.settings.maxValue)}`}
          error={errors.amount}
          onChange={(value) => set("amount", value)}
        />
        <SelectField
          label="How was it paid for?"
          value={form.paidVia}
          placeholder="Choose…"
          options={data.paidVias}
          error={errors.paidVia}
          tip="A gift card is money. Every card records where its value came from."
          onChange={(value) => set("paidVia", value)}
        />
      </div>
      <div className="form-row">
        <TextField label="Payment reference" value={form.paymentReference} maxLength={100} hint="Optional. For example the invoice number." onChange={(value) => set("paymentReference", value)} />
        <SelectField
          label="Store"
          value={form.locationId}
          options={[{ value: "", label: "Head office" }, ...data.locations.map((location) => ({ value: location.id, label: location.name }))]}
          onChange={(value) => set("locationId", value)}
        />
      </div>
    </>
  );
}
