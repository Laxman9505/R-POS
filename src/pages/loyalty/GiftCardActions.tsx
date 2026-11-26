import { useEffect, useState } from "react";
import { Button, SelectField, TextAreaField, TextField } from "../../components/form-items";
import { Sheet, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import type { GiftCardFormData } from "../../services/formDataApi";
import {
  activateGiftCard,
  adjustGiftCard,
  cancelGiftCard,
  changeGiftCardPin,
  extendGiftCard,
  freezeGiftCard,
  reloadGiftCard,
  replaceGiftCard,
  unfreezeGiftCard,
  updateGiftCardRecipient,
  type GiftCard,
} from "../../services/giftCardApi";
import { isoFrom, moneyText } from "../inventory/model";
import { PaymentFields } from "./bits";
import { amountError, buildPayment, dayText, emptyPayment, needsApproval, paymentErrors, pinError, type PaymentForm } from "./model";

export type GiftCardAction = "activate" | "reload" | "adjust" | "freeze" | "unfreeze" | "replace" | "cancel" | "extend" | "pin" | "recipient";

const COPY: Record<GiftCardAction, { title: string; description: string; save: string; done: string }> = {
  activate: { title: "Activate card", description: "Sell a registered card from the back office, for example a corporate order.", save: "Activate", done: "activated" },
  reload: { title: "Reload card", description: "Add value to this card. The expiry date stays the same.", save: "Reload", done: "reloaded" },
  adjust: { title: "Adjust balance", description: "Correct the balance. The reason is kept in the history.", save: "Adjust", done: "adjusted" },
  freeze: { title: "Freeze card", description: "The card cannot be used until it is unfrozen.", save: "Freeze", done: "frozen" },
  unfreeze: { title: "Unfreeze card", description: "The card can be used again.", save: "Unfreeze", done: "unfrozen" },
  replace: { title: "Replace lost card", description: "Moves the whole balance to a new card and cancels this one. The expiry and PIN carry over.", save: "Replace", done: "replaced" },
  cancel: { title: "Cancel card", description: "The remaining balance is voided and kept on record. This cannot be undone.", save: "Cancel card", done: "cancelled" },
  extend: { title: "Extend expiry", description: "Expiry can only move later.", save: "Extend", done: "extended" },
  pin: { title: "Change PIN", description: "Sets a new four-digit online PIN and clears any lock.", save: "Change PIN", done: "given a new PIN" },
  recipient: { title: "Edit recipient", description: "Change who the card is for and the message.", save: "Save", done: "updated" },
};

type Props = {
  card: GiftCard;
  data: GiftCardFormData;
  action: GiftCardAction | null;
  onClose: () => void;
  onDone: (card: GiftCard) => void;
};

type Fields = Record<string, string>;

function startFields(card: GiftCard): Fields {
  return {
    reason: "",
    note: "",
    direction: "up",
    amount: "",
    number: "",
    pin: "",
    expiresOn: card.expiresOn ?? "",
    recipientName: card.recipientName ?? "",
    recipientEmail: card.recipientEmail ?? "",
    recipientPhone: card.recipientPhone ?? "",
    senderName: card.senderName ?? "",
    message: card.message ?? "",
    sendDate: card.sendAt ? card.sendAt.slice(0, 10) : "",
    sendTime: card.sendAt ? new Date(card.sendAt).toTimeString().slice(0, 5) : "09:00",
  };
}

export function GiftCardActionSheet({ card, data, action, onClose, onDone }: Props) {
  const toast = useToast();
  const [fields, setFields] = useState<Fields>(() => startFields(card));
  const [payment, setPayment] = useState<PaymentForm>(emptyPayment());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (action) {
      setFields(startFields(card));
      setPayment(emptyPayment());
      setErrors({});
    }
  }, [action, card]);

  if (!action) {
    return null;
  }

  const current = action;
  const copy = COPY[current];
  const set = (key: string, value: string) => setFields({ ...fields, [key]: value });
  const amount = current === "adjust" ? Number(fields.amount) || 0 : Number(payment.amount) || 0;

  function validate() {
    const found: Record<string, string> = {};
    if (current === "activate" || current === "reload") {
      Object.assign(found, paymentErrors(payment, data.settings, current === "reload" ? card.balance : 0));
    }
    if (current === "activate" && fields.pin && pinError(fields.pin)) {
      found.pin = pinError(fields.pin);
    }
    if (current === "pin" && pinError(fields.pin)) {
      found.pin = pinError(fields.pin);
    }
    if ((current === "adjust" || current === "freeze" || current === "replace" || current === "cancel") && !fields.reason.trim()) {
      found.reason = "Enter a reason.";
    }
    if (current === "adjust") {
      if (!(Number(fields.amount) > 0)) {
        found.amount = "Enter the amount to adjust by.";
      } else if (fields.direction === "down" && Number(fields.amount) > card.balance) {
        found.amount = `The card only has ${moneyText(card.balance)}.`;
      } else if (fields.direction === "up" && amountError(fields.amount, { ...data.settings, minValue: 0.01 }, card.balance)) {
        found.amount = amountError(fields.amount, { ...data.settings, minValue: 0.01 }, card.balance);
      }
    }
    if (current === "extend" && (!fields.expiresOn || (card.expiresOn != null && fields.expiresOn <= card.expiresOn))) {
      found.expiresOn = card.expiresOn ? `Choose a date after ${dayText(card.expiresOn)}.` : "Choose a date.";
    }
    if (current === "recipient" && card.kind === "digital") {
      if (!fields.recipientName.trim()) {
        found.recipientName = "Enter the recipient's name.";
      }
      if (!fields.recipientEmail.trim()) {
        found.recipientEmail = "Enter the recipient's email.";
      }
      if (!fields.senderName.trim()) {
        found.senderName = "Enter who the card is from.";
      }
    }
    return found;
  }

  function send(): Promise<GiftCard> {
    const reason = fields.reason.trim();
    switch (current) {
      case "activate":
        return activateGiftCard(card.id, { ...buildPayment(payment), pin: fields.pin || null, recipientName: fields.recipientName.trim() || null, customerId: card.customerId });
      case "reload":
        return reloadGiftCard(card.id, buildPayment(payment));
      case "adjust":
        return adjustGiftCard(card.id, { direction: fields.direction, amount: Number(fields.amount), reason, note: fields.note.trim() || null });
      case "freeze":
        return freezeGiftCard(card.id, reason);
      case "unfreeze":
        return unfreezeGiftCard(card.id, reason || null);
      case "replace":
        return replaceGiftCard(card.id, { reason, number: fields.number.trim() || null });
      case "cancel":
        return cancelGiftCard(card.id, reason);
      case "extend":
        return extendGiftCard(card.id, { expiresOn: fields.expiresOn, reason: reason || null });
      case "pin":
        return changeGiftCardPin(card.id, fields.pin);
      case "recipient":
        return updateGiftCardRecipient(card.id, {
          recipientName: fields.recipientName.trim() || null,
          recipientEmail: fields.recipientEmail.trim() || null,
          recipientPhone: fields.recipientPhone.trim() || null,
          senderName: fields.senderName.trim() || null,
          message: fields.message.trim() || null,
          sendAt: card.status === "scheduled" ? isoFrom(fields.sendDate, fields.sendTime) : null,
          customerId: card.customerId,
        });
    }
  }

  async function save() {
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) {
      return;
    }
    setBusy(true);
    try {
      const result = await send();
      toast.success(current === "replace" ? `Balance moved to ${result.number}.` : `${result.number} ${copy.done}.`);
      onDone(result);
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setBusy(false);
    }
  }

  const approval = (current === "activate" || current === "reload" || (current === "adjust" && fields.direction === "up")) && needsApproval(amount, data.settings, data.canApprove);

  return (
    <Sheet
      open
      title={copy.title}
      description={`${card.number} · balance ${moneyText(card.balance)}. ${copy.description}`}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button variant="primary" loading={busy} onClick={save}>
            {copy.save}
          </Button>
        </>
      }
    >
      <div className="form">
        {current === "activate" || current === "reload" ? <PaymentFields data={data} form={payment} errors={errors} onChange={setPayment} /> : null}
        {current === "activate" ? (
          <div className="form-row">
            <TextField label="Recipient name" value={fields.recipientName} maxLength={120} hint="Optional." onChange={(value) => set("recipientName", value)} />
            <TextField
              label="Online PIN"
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={fields.pin}
              error={errors.pin}
              hint="Optional. Needed to use the card online."
              onChange={(value) => set("pin", value.replace(/\D/g, ""))}
            />
          </div>
        ) : null}
        {current === "adjust" ? (
          <div className="form-row">
            <SelectField
              label="Change"
              value={fields.direction}
              options={[
                { value: "up", label: "Increase balance" },
                { value: "down", label: "Reduce balance" },
              ]}
              onChange={(value) => set("direction", value)}
            />
            <TextField label="Amount" type="number" inputMode="decimal" value={fields.amount} error={errors.amount} onChange={(value) => set("amount", value)} />
          </div>
        ) : null}
        {current === "replace" ? (
          <TextField
            label="Replacement card number"
            value={fields.number}
            hint={card.kind === "physical" ? "Optional. Scan a registered blank card to hand over, or leave empty to create a new number." : "Leave empty to create a new e-gift card; it is emailed to the recipient."}
            onChange={(value) => set("number", value)}
          />
        ) : null}
        {current === "extend" ? <TextField label="New expiry date" type="date" value={fields.expiresOn} error={errors.expiresOn} onChange={(value) => set("expiresOn", value)} /> : null}
        {current === "pin" ? (
          <TextField
            label="New PIN"
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={fields.pin}
            error={errors.pin}
            onChange={(value) => set("pin", value.replace(/\D/g, ""))}
          />
        ) : null}
        {current === "recipient" ? (
          <>
            <div className="form-row">
              <TextField label="Recipient name" value={fields.recipientName} maxLength={120} error={errors.recipientName} onChange={(value) => set("recipientName", value)} />
              <TextField label="Recipient email" type="email" value={fields.recipientEmail} maxLength={200} error={errors.recipientEmail} onChange={(value) => set("recipientEmail", value)} />
            </div>
            <div className="form-row">
              <TextField label="Recipient mobile" type="tel" value={fields.recipientPhone} maxLength={30} onChange={(value) => set("recipientPhone", value)} />
              <TextField label="From" value={fields.senderName} maxLength={120} error={errors.senderName} onChange={(value) => set("senderName", value)} />
            </div>
            <TextAreaField label="Personal message" rows={3} value={fields.message} maxLength={500} onChange={(value) => set("message", value)} />
            {card.status === "scheduled" ? (
              <div className="form-row">
                <TextField label="Send date" type="date" value={fields.sendDate} onChange={(value) => set("sendDate", value)} />
                <TextField label="Send time" type="time" value={fields.sendTime} onChange={(value) => set("sendTime", value)} />
              </div>
            ) : null}
          </>
        ) : null}
        {current === "adjust" || current === "freeze" || current === "unfreeze" || current === "replace" || current === "cancel" || current === "extend" ? (
          <TextField
            label="Reason"
            value={fields.reason}
            maxLength={200}
            hint={current === "unfreeze" || current === "extend" ? "Optional." : undefined}
            error={errors.reason}
            onChange={(value) => set("reason", value)}
          />
        ) : null}
        {current === "adjust" ? <TextAreaField label="Note" rows={2} value={fields.note} maxLength={500} hint="Optional." onChange={(value) => set("note", value)} /> : null}
        {approval ? <p className="notice-row">{`Amounts over ${moneyText(data.settings.approvalThreshold ?? 0)} need someone who can approve gift cards.`}</p> : null}
      </div>
    </Sheet>
  );
}
