import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { EditorScreen } from "../../components/catalogue/EditorScreen";
import { SelectField, TextAreaField, TextField } from "../../components/form-items";
import { ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { getGiftCardFormData, type GiftCardFormData } from "../../services/formDataApi";
import { issueGiftCard } from "../../services/giftCardApi";
import { isoFrom, moneyText } from "../inventory/model";
import { GiftCardFace, PaymentFields } from "./bits";
import { buildPayment, emptyPayment, GIFT_CARDS, needsApproval, paymentErrors, pinError, PRESET_AMOUNTS, themeOf, type PaymentForm } from "./model";

type RecipientForm = {
  designId: string;
  recipientName: string;
  recipientEmail: string;
  recipientPhone: string;
  senderName: string;
  message: string;
  pin: string;
  delivery: "now" | "schedule";
  sendDate: string;
  sendTime: string;
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function GiftCardEditor() {
  const navigate = useNavigate();
  const toast = useToast();
  const [params] = useSearchParams();
  const [data, setData] = useState<GiftCardFormData | null>(null);
  const [payment, setPayment] = useState<PaymentForm>(emptyPayment());
  const [form, setForm] = useState<RecipientForm>({
    designId: params.get("designId") ?? "",
    recipientName: "",
    recipientEmail: "",
    recipientPhone: "",
    senderName: "",
    message: "",
    pin: "",
    delivery: "now",
    sendDate: "",
    sendTime: "09:00",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let live = true;
    getGiftCardFormData()
      .then((lookups) => {
        if (!live) {
          return;
        }
        if (!lookups.canManage) {
          toast.error("You do not have permission to do this.");
          navigate(GIFT_CARDS);
          return;
        }
        setData(lookups);
        const design = lookups.designs.find((item) => item.id === params.get("designId") && item.isActive) ?? lookups.designs.find((item) => item.isActive);
        setForm((current) => ({ ...current, designId: design?.id ?? "", senderName: lookups.business.name }));
        setPayment(emptyPayment(design?.amounts[0] ? String(design.amounts[0]) : ""));
      })
      .catch((error) => {
        if (live) {
          toast.error(readApiError(error));
          navigate(GIFT_CARDS);
        }
      });
    return () => {
      live = false;
    };
  }, [navigate, params, toast]);

  if (!data) {
    return <ScreenLoader label="Loading gift card" />;
  }

  const lookups = data;
  const designs = lookups.designs.filter((item) => item.isActive);
  const design = designs.find((item) => item.id === form.designId) ?? null;
  const presets = design ? design.amounts : PRESET_AMOUNTS;
  const amount = Number(payment.amount) || 0;
  const set = (key: keyof RecipientForm, value: string) => setForm({ ...form, [key]: value });

  function validate() {
    const found = paymentErrors(payment, lookups.settings);
    if (!form.recipientName.trim()) {
      found.recipientName = "Enter the recipient's name.";
    }
    if (!EMAIL.test(form.recipientEmail.trim())) {
      found.recipientEmail = "Enter the recipient's email so the card can be sent.";
    }
    if (!form.senderName.trim()) {
      found.senderName = "Enter who the card is from.";
    }
    const pin = pinError(form.pin);
    if (pin) {
      found.pin = pin;
    }
    if (form.delivery === "schedule") {
      const at = isoFrom(form.sendDate, form.sendTime);
      if (!at || new Date(at) <= new Date()) {
        found.sendDate = "Choose a time in the future, or send now.";
      }
    }
    if (design && !design.allowCustom && !design.amounts.includes(amount)) {
      found.amount = `This design comes in ${design.amounts.map(moneyText).join(", ")}.`;
    }
    return found;
  }

  async function submit() {
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) {
      return;
    }
    setSaving(true);
    try {
      const card = await issueGiftCard({
        ...buildPayment(payment),
        designId: form.designId || null,
        pin: form.pin,
        recipientName: form.recipientName.trim(),
        recipientEmail: form.recipientEmail.trim(),
        recipientPhone: form.recipientPhone.trim() || null,
        senderName: form.senderName.trim(),
        message: form.message.trim() || null,
        sendAt: form.delivery === "schedule" ? isoFrom(form.sendDate, form.sendTime) : null,
        customerId: null,
      });
      toast.success(
        card.status === "scheduled"
          ? `Gift card ${card.number} saved. It will be emailed at the scheduled time.`
          : card.deliveryStatus === "failed"
            ? `Gift card ${card.number} is active, but the email failed: ${card.deliveryError}`
            : `Gift card ${card.number} sent to ${card.recipientEmail}.`,
      );
      navigate(`${GIFT_CARDS}/${card.id}`);
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <EditorScreen title="Send an e-gift card" backTo={GIFT_CARDS} backLabel="Gift cards" saving={saving} saveLabel={form.delivery === "now" ? "Create and send" : "Create and schedule"} onSubmit={submit}>
      <div className="form">
        <GiftCardFace
          businessName={lookups.business.name}
          designName={design?.name ?? null}
          theme={themeOf(lookups.themes, design?.theme ?? null)}
          imageUrl={design?.imageUrl}
          number="EGC-0000-0000"
          balance={amount}
          expiresOn={null}
        />
        <p className="form-section">Card</p>
        <SelectField
          label="Design"
          value={form.designId}
          options={[{ value: "", label: "Plain card" }, ...designs.map((item) => ({ value: item.id, label: item.name }))]}
          onChange={(value) => {
            set("designId", value);
            const next = designs.find((item) => item.id === value);
            if (next?.amounts[0] && !payment.amount) {
              setPayment({ ...payment, amount: String(next.amounts[0]) });
            }
          }}
        />
        <PaymentFields data={lookups} form={payment} errors={errors} presets={presets} onChange={setPayment} />
        {needsApproval(amount, lookups.settings, lookups.canApprove) ? (
          <p className="notice-row">{`Cards over ${moneyText(lookups.settings.approvalThreshold ?? 0)} need someone who can approve gift cards.`}</p>
        ) : null}
        <p className="form-section">Recipient</p>
        <div className="form-row">
          <TextField label="Recipient name" value={form.recipientName} maxLength={120} error={errors.recipientName} onChange={(value) => set("recipientName", value)} />
          <TextField label="Recipient email" type="email" value={form.recipientEmail} maxLength={200} error={errors.recipientEmail} onChange={(value) => set("recipientEmail", value)} />
        </div>
        <div className="form-row">
          <TextField label="Recipient mobile" type="tel" value={form.recipientPhone} maxLength={30} hint="Optional." onChange={(value) => set("recipientPhone", value)} />
          <TextField label="From" value={form.senderName} maxLength={120} error={errors.senderName} onChange={(value) => set("senderName", value)} />
        </div>
        <TextAreaField label="Personal message" rows={3} value={form.message} maxLength={500} hint="Optional. Shown on the email." onChange={(value) => set("message", value)} />
        <TextField
          label="Online PIN"
          type="password"
          value={form.pin}
          inputMode="numeric"
          maxLength={4}
          autoComplete="new-password"
          error={errors.pin}
          hint="Four digits. Give it to the recipient separately; it is not in the email."
          onChange={(value) => set("pin", value.replace(/\D/g, ""))}
        />
        <p className="form-section">Delivery</p>
        <SelectField
          label="Send"
          value={form.delivery}
          options={[
            { value: "now", label: "Now" },
            { value: "schedule", label: "At a date and time" },
          ]}
          onChange={(value) => set("delivery", value)}
        />
        {form.delivery === "schedule" ? (
          <div className="form-row">
            <TextField label="Date" type="date" value={form.sendDate} error={errors.sendDate} onChange={(value) => set("sendDate", value)} />
            <TextField label="Time" type="time" value={form.sendTime} onChange={(value) => set("sendTime", value)} />
          </div>
        ) : null}
        <p className="calc-line">
          {lookups.settings.expiryMonths > 0 ? `The card expires ${lookups.settings.expiryMonths} months after it is issued. The date is on the card and in the email.` : "The card does not expire."}
        </p>
      </div>
    </EditorScreen>
  );
}
