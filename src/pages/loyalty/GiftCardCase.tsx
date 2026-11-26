import { Fragment, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button } from "../../components/form-items";
import { PageHeading, Panel, ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { getGiftCardFormData, type GiftCardFormData } from "../../services/formDataApi";
import { getGiftCard, resendGiftCard, type GiftCard } from "../../services/giftCardApi";
import { moneyText } from "../inventory/model";
import { ActivityPanel, GiftCardFace, GiftCardPrint } from "./bits";
import { GiftCardActionSheet, type GiftCardAction } from "./GiftCardActions";
import { dayText, GIFT_CARDS, STATUS_PILL, stampText, themeOf } from "./model";

function actionsFor(card: GiftCard, data: GiftCardFormData) {
  const actions: { id: GiftCardAction; label: string }[] = [];
  const add = (allowed: boolean, id: GiftCardAction, label: string) => allowed && actions.push({ id, label });
  const usable = card.status === "active" || card.status === "redeemed";
  const live = card.storedStatus === "active" || card.storedStatus === "frozen";
  if (data.canManage) {
    add(card.status === "inactive", "activate", "Activate");
    add(usable && data.settings.allowReloads, "reload", "Reload");
    add(card.storedStatus === "active", "freeze", "Freeze");
    add(card.status === "frozen", "unfreeze", "Unfreeze");
    add(live && card.balance > 0, "replace", "Replace lost card");
    add(card.storedStatus !== "cancelled" && card.storedStatus !== "inactive" && card.expiresOn != null, "extend", "Extend expiry");
    add(card.storedStatus !== "cancelled", "pin", card.hasPin ? "Change PIN" : "Set PIN");
    add(card.storedStatus !== "cancelled", "recipient", "Edit recipient");
  }
  if (data.canAdjust) {
    add(live, "adjust", "Adjust balance");
  }
  if (data.canManage) {
    add(live || card.status === "scheduled", "cancel", "Cancel card");
  }
  return actions;
}

export default function GiftCardCase() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [data, setData] = useState<GiftCardFormData | null>(null);
  const [card, setCard] = useState<GiftCard | null>(null);
  const [action, setAction] = useState<GiftCardAction | null>(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!id) {
      return;
    }
    let live = true;
    Promise.all([getGiftCardFormData(), getGiftCard(id)])
      .then(([lookups, record]) => {
        if (live) {
          setData(lookups);
          setCard(record);
        }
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
  }, [id, navigate, toast]);

  if (!data || !card) {
    return <ScreenLoader label="Loading gift card" />;
  }

  const record = card;
  const theme = themeOf(data.themes, record.designTheme);
  const actions = actionsFor(record, data);
  const canSend = data.canManage && record.kind === "digital" && record.recipientEmail != null && (record.storedStatus === "active" || record.storedStatus === "scheduled");

  async function send() {
    setSending(true);
    try {
      const result = await resendGiftCard(record.id);
      setCard(result);
      toast.success(`Gift card emailed to ${result.recipientEmail}.`);
    } catch (error) {
      toast.error(readApiError(error));
      setCard(await getGiftCard(record.id));
    } finally {
      setSending(false);
    }
  }

  function done(result: GiftCard) {
    setAction(null);
    if (result.id !== record.id) {
      navigate(`${GIFT_CARDS}/${result.id}`);
    }
    setCard(result);
  }

  const details: [string, string | null][] = [
    ["Type", record.kindLabel],
    ["Issued value", record.issuedValue > 0 ? moneyText(record.issuedValue) : null],
    ["Redeemed", record.redeemed > 0 ? moneyText(record.redeemed) : null],
    ["Expires", record.status === "inactive" ? null : dayText(record.expiresOn)],
    ["Issued", record.issuedAt ? `${stampText(record.issuedAt)}${record.issuedByName ? ` by ${record.issuedByName}` : ""}` : null],
    ["Sold at", record.issuedLocationName],
    ["Recipient", [record.recipientName, record.recipientEmail, record.recipientPhone].filter(Boolean).join(" · ") || null],
    ["Customer", record.customerName],
    ["From", record.senderName],
    ["Online PIN", record.hasPin ? (record.pinLocked ? "Set · locked after wrong PINs" : "Set") : "Not set"],
    ["Email", record.kind === "digital" ? `${record.deliveryStatusLabel}${record.sentAt ? ` · ${stampText(record.sentAt)}` : record.sendAt && record.status === "scheduled" ? ` · ${stampText(record.sendAt)}` : ""}` : null],
  ];

  return (
    <>
      <PageHeading
        backTo={GIFT_CARDS}
        backLabel="Gift cards"
        title={`Gift card ${record.number}`}
        context={[record.designName, record.recipientName].filter(Boolean).join(" · ") || record.kindLabel}
        action={
          <>
            {record.storedStatus !== "inactive" && record.storedStatus !== "cancelled" ? (
              <Button icon="print" variant="secondary" onClick={() => window.print()}>
                Print card
              </Button>
            ) : null}
            {canSend ? (
              <Button variant="secondary" loading={sending} onClick={send}>
                {record.status === "scheduled" ? "Send now" : "Resend email"}
              </Button>
            ) : null}
          </>
        }
      />
      <div className="doc-case">
        <div className="gift-case">
          <GiftCardFace
            businessName={data.business.name}
            designName={record.designName}
            theme={theme}
            imageUrl={record.designImageUrl}
            number={record.number}
            balance={record.balance}
            expiresOn={record.expiresOn}
          />
          <Panel title="Card" action={<span className={STATUS_PILL[record.status]}>{record.statusLabel}</span>}>
            <dl className="detail-list">
              {details
                .filter((row) => row[1])
                .map(([label, value]) => (
                  <Fragment key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </Fragment>
                ))}
              {record.replacesId ? (
                <>
                  <dt>Replaces</dt>
                  <dd>
                    <Link to={`${GIFT_CARDS}/${record.replacesId}`}>{record.replacesNumber}</Link>
                  </dd>
                </>
              ) : null}
              {record.replacedById ? (
                <>
                  <dt>Replaced by</dt>
                  <dd>
                    <Link to={`${GIFT_CARDS}/${record.replacedById}`}>{record.replacedByNumber}</Link>
                  </dd>
                </>
              ) : null}
            </dl>
            {record.message ? <p className="calc-line">{`“${record.message}”`}</p> : null}
            {record.deliveryStatus === "failed" && record.deliveryError ? <p className="notice-row is-bad">{`The email failed: ${record.deliveryError}`}</p> : null}
            {actions.length > 0 ? (
              <div className="chip-row">
                {actions.map((item) => (
                  <Button key={item.id} variant={item.id === "cancel" ? "ghost" : "secondary"} onClick={() => setAction(item.id)}>
                    {item.label}
                  </Button>
                ))}
              </div>
            ) : null}
          </Panel>
        </div>
        <ActivityPanel activities={record.activities} />
      </div>
      <GiftCardActionSheet card={record} data={data} action={action} onClose={() => setAction(null)} onDone={done} />
      <GiftCardPrint
        businessName={data.business.name}
        designName={record.designName}
        theme={theme}
        imageUrl={record.designImageUrl}
        number={record.number}
        balance={record.balance}
        expiresOn={record.expiresOn}
        recipientName={record.recipientName}
        message={record.message}
      />
    </>
  );
}
