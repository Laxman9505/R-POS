import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Barcode } from "../../components/catalogue/Barcode";
import { Button, SelectField, TextAreaField, TextField } from "../../components/form-items";
import { ConfirmDialog, MetricCard, PageHeading, Panel, ScreenLoader, Sheet, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { getLoyaltyFormData, type LoyaltyFormData } from "../../services/formDataApi";
import { adjustLoyaltyPoints, getLoyaltyMember, leaveLoyaltyProgram, rejoinLoyaltyProgram, updateLoyaltyMember, type LoyaltyMember } from "../../services/loyaltyApi";
import { moneyText } from "../inventory/model";
import { IssueCreditSheet } from "./StoreCreditList";
import { dayText, GIFT_CARDS, MEMBERS, pointsText, stampText, STORE_CREDIT } from "./model";

type Sheetname = "adjust" | "edit" | "credit" | null;

function MemberCard({ member, businessName }: { member: LoyaltyMember; businessName: string }) {
  return (
    <div className="member-card">
      <div className="member-card-text">
        <small>{businessName}</small>
        <b>{member.customerName}</b>
        <span>{member.currentTierName ? `${member.currentTierName} member` : "Loyalty member"}</span>
        <code>{member.memberNumber}</code>
      </div>
      <div className="member-card-code">
        <Barcode format="qr" value={member.qrValue} />
      </div>
    </div>
  );
}

export default function MemberCase() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [data, setData] = useState<LoyaltyFormData | null>(null);
  const [member, setMember] = useState<LoyaltyMember | null>(null);
  const [sheet, setSheet] = useState<Sheetname>(null);
  const [leaving, setLeaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [adjust, setAdjust] = useState({ direction: "up", points: "", reason: "", note: "" });
  const [edit, setEdit] = useState({ tierId: "", locationId: "" });

  useEffect(() => {
    if (!id) {
      return;
    }
    let live = true;
    Promise.all([getLoyaltyFormData(), getLoyaltyMember(id)])
      .then(([lookups, record]) => {
        if (live) {
          setData(lookups);
          setMember(record);
        }
      })
      .catch((error) => {
        if (live) {
          toast.error(readApiError(error));
          navigate(MEMBERS);
        }
      });
    return () => {
      live = false;
    };
  }, [id, navigate, toast]);

  if (!data || !member) {
    return <ScreenLoader label="Loading member" />;
  }

  const record = member;
  const lookups = data;
  const active = record.status === "active";

  async function run(work: () => Promise<LoyaltyMember>, message: string) {
    setBusy(true);
    try {
      setMember(await work());
      setSheet(null);
      setLeaving(false);
      toast.success(message);
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setBusy(false);
    }
  }

  async function saveAdjust() {
    if (!(Number(adjust.points) > 0)) {
      toast.error("Enter the number of points to adjust by.");
      return;
    }
    if (!adjust.reason.trim()) {
      toast.error("Enter a reason.");
      return;
    }
    await run(
      () => adjustLoyaltyPoints(record.id, { direction: adjust.direction, points: Number(adjust.points), reason: adjust.reason.trim(), note: adjust.note.trim() || null }),
      "Points updated.",
    );
  }

  const nextTier = record.nextTierName && record.nextTierSpend != null ? `${moneyText(record.nextTierSpend)} more spend to ${record.nextTierName}` : "Top tier reached";

  return (
    <>
      <PageHeading
        backTo={MEMBERS}
        backLabel="Members"
        title={record.customerName}
        context={`${record.memberNumber}${active ? "" : " · left the program"}`}
        action={
          <>
            <Button icon="print" variant="secondary" onClick={() => window.print()}>
              Print member card
            </Button>
            {lookups.canAdjust && active ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setAdjust({ direction: "up", points: "", reason: "", note: "" });
                  setSheet("adjust");
                }}
              >
                Adjust points
              </Button>
            ) : null}
            {lookups.canIssueCredit ? (
              <Button variant="secondary" onClick={() => setSheet("credit")}>
                Issue store credit
              </Button>
            ) : null}
          </>
        }
      />
      <div className="list-metrics">
        <section className="metric-grid">
          <MetricCard label="Available points" value={pointsText(record.points)} detail={`Worth ${moneyText(record.pointsValue)}`} />
          <MetricCard label="Lifetime earned" value={pointsText(record.lifetimeEarned)} detail={`${pointsText(record.lifetimeRedeemed)} redeemed`} />
          <MetricCard label="Tier" value={record.currentTierName ?? "—"} detail={nextTier} />
          <MetricCard label="Store credit" value={moneyText(record.storeCreditAvailable)} detail="Available to spend" />
        </section>
      </div>
      <div className="doc-case">
        <div className="gift-case">
          <MemberCard member={record} businessName={lookups.business.name} />
          <Panel title="Member">
            <dl className="detail-list">
              <dt>Contact</dt>
              <dd>
                <Link to={`/customers/${record.customerId}`}>{[record.email, record.phone].filter(Boolean).join(" · ") || "Open customer"}</Link>
              </dd>
              <dt>Marketing</dt>
              <dd>{[record.marketingEmail ? "Email" : null, record.marketingSms ? "SMS" : null].filter(Boolean).join(" and ") || "No consent"}</dd>
              {record.birthday ? (
                <>
                  <dt>Birthday</dt>
                  <dd>{record.birthday}</dd>
                </>
              ) : null}
              <dt>Starting tier</dt>
              <dd>{record.tierName ?? "From their spend"}</dd>
              <dt>Eligible spend</dt>
              <dd>{moneyText(record.lifetimeSpend)}</dd>
              <dt>Preferred store</dt>
              <dd>{record.preferredLocationName ?? "All stores"}</dd>
              <dt>Joined</dt>
              <dd>{stampText(record.joinedAt)}</dd>
              <dt>Last activity</dt>
              <dd>{record.lastActivityAt ? stampText(record.lastActivityAt) : "—"}</dd>
            </dl>
            {lookups.canManage ? (
              <div className="chip-row">
                <Button
                  variant="secondary"
                  onClick={() => {
                    setEdit({ tierId: record.tierId ?? "", locationId: record.preferredLocationId ?? "" });
                    setSheet("edit");
                  }}
                >
                  Edit
                </Button>
                {active ? (
                  <Button variant="ghost" onClick={() => setLeaving(true)}>
                    Leave the program
                  </Button>
                ) : (
                  <Button variant="secondary" loading={busy} onClick={() => run(() => rejoinLoyaltyProgram(record.id), `${record.memberNumber} rejoined.`)}>
                    Rejoin
                  </Button>
                )}
              </div>
            ) : null}
          </Panel>
        </div>
        {record.giftCards.length > 0 ? (
          <Panel title="Gift cards">
            <ul className="target-list">
              {record.giftCards.map((card) => (
                <li key={card.id} className="line-card">
                  <div className="line-card-head">
                    <Link to={`${GIFT_CARDS}/${card.id}`}>{card.number}</Link>
                    <span>{`${moneyText(card.balance)} · ${card.expiresOn ? `valid until ${dayText(card.expiresOn)}` : "no expiry"}`}</span>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        ) : null}
        <Panel title="Activity" note="Points, rewards and membership changes, newest first.">
          <div className="table-wrap">
            <table className="record-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>What</th>
                  <th>Points</th>
                  <th>Balance</th>
                  <th>By</th>
                </tr>
              </thead>
              <tbody>
                {record.activities.map((activity) => (
                  <tr key={activity.id}>
                    <td>{stampText(activity.at)}</td>
                    <td>
                      <span className="cell-strong">{activity.typeLabel}</span>
                      <span className="cell-sub">
                        {[activity.reference ? `Sale ${activity.reference}` : null, activity.storeCreditNumber, activity.reason, activity.note].filter(Boolean).join(" · ")}
                      </span>
                    </td>
                    <td>{activity.points === 0 ? "—" : `${activity.points > 0 ? "+" : ""}${pointsText(activity.points)}`}</td>
                    <td>{pointsText(activity.balanceAfter)}</td>
                    <td>
                      {activity.userName ?? "Automatic"}
                      {activity.locationName ? <span className="cell-sub">{activity.locationName}</span> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
      <Sheet
        open={sheet === "adjust"}
        title="Adjust points"
        description={`${record.memberNumber} has ${pointsText(record.points)}. The reason is kept in the activity.`}
        onClose={() => setSheet(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setSheet(null)}>
              Close
            </Button>
            <Button variant="primary" loading={busy} onClick={saveAdjust}>
              Adjust
            </Button>
          </>
        }
      >
        <div className="form">
          <div className="form-row">
            <SelectField
              label="Change"
              value={adjust.direction}
              options={[
                { value: "up", label: "Add points" },
                { value: "down", label: "Remove points" },
              ]}
              onChange={(direction) => setAdjust({ ...adjust, direction })}
            />
            <TextField label="Points" type="number" inputMode="numeric" value={adjust.points} onChange={(points) => setAdjust({ ...adjust, points })} />
          </div>
          <TextField label="Reason" value={adjust.reason} maxLength={200} onChange={(reason) => setAdjust({ ...adjust, reason })} />
          <TextAreaField label="Note" rows={2} value={adjust.note} maxLength={500} hint="Optional." onChange={(note) => setAdjust({ ...adjust, note })} />
          {lookups.settings.adjustmentApproval !== "none" && !lookups.canApprove ? (
            <p className="notice-row">
              {lookups.settings.adjustmentApproval === "every"
                ? "Every adjustment needs someone who can approve loyalty adjustments."
                : `Adjustments over ${pointsText(lookups.settings.adjustmentThreshold)} need someone who can approve loyalty adjustments.`}
            </p>
          ) : null}
        </div>
      </Sheet>
      <Sheet
        open={sheet === "edit"}
        title="Edit member"
        onClose={() => setSheet(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setSheet(null)}>
              Close
            </Button>
            <Button
              variant="primary"
              loading={busy}
              onClick={() => run(() => updateLoyaltyMember(record.id, { tierId: edit.tierId || null, preferredLocationId: edit.locationId || null }), "Member updated.")}
            >
              Save
            </Button>
          </>
        }
      >
        <div className="form">
          <SelectField
            label="Starting tier"
            value={edit.tierId}
            options={[{ value: "", label: "From their spend" }, ...lookups.tiers.map((tier) => ({ value: tier.id ?? "", label: tier.name }))]}
            onChange={(tierId) => setEdit({ ...edit, tierId })}
          />
          <SelectField
            label="Preferred store"
            value={edit.locationId}
            options={[{ value: "", label: "All stores" }, ...lookups.locations.map((location) => ({ value: location.id, label: location.name }))]}
            onChange={(locationId) => setEdit({ ...edit, locationId })}
          />
        </div>
      </Sheet>
      {lookups.canIssueCredit ? (
        <IssueCreditSheet
          data={lookups}
          open={sheet === "credit"}
          customer={{ id: record.customerId, name: record.customerName }}
          onClose={() => setSheet(null)}
          onDone={(credit) => navigate(`${STORE_CREDIT}/${credit.id}`)}
        />
      ) : null}
      <ConfirmDialog
        open={leaving}
        title="Leave the program"
        message={`${record.customerName} stops earning. Their ${pointsText(record.points)} are kept if they rejoin.`}
        confirmLabel="Leave the program"
        busy={busy}
        onConfirm={() => run(() => leaveLoyaltyProgram(record.id, null), `${record.memberNumber} left the program.`)}
        onClose={() => setLeaving(false)}
      />
      {createPortal(
        <section className="print-doc member-print" aria-hidden="true">
          <MemberCard member={record} businessName={lookups.business.name} />
          <p>Show this card at the counter to earn and use your points.</p>
        </section>,
        document.body,
      )}
    </>
  );
}
