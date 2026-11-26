import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "../../components/form-items";
import { MetricCard, PageLoader, Panel, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import type { LoyaltyFormData } from "../../services/formDataApi";
import { getLoyaltyOverview, type LoyaltyOverview as Overview } from "../../services/loyaltyApi";
import { moneyText } from "../inventory/model";
import { GIFT_CARDS, MEMBERS, pointsText, PROGRAM_PILL, STORE_CREDIT, TAB_PATH } from "./model";

export function LoyaltyOverview({ data }: { data: LoyaltyFormData }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [overview, setOverview] = useState<Overview | null>(null);

  useEffect(() => {
    let live = true;
    getLoyaltyOverview()
      .then((result) => {
        if (live) {
          setOverview(result);
        }
      })
      .catch((error) => toast.error(readApiError(error)));
    return () => {
      live = false;
    };
  }, [toast]);

  if (!overview) {
    return <PageLoader label="Loading overview" />;
  }

  return (
    <>
      <div className="list-metrics">
        <section className="metric-grid">
          <MetricCard label="Loyalty members" value={overview.members.toLocaleString()} detail={`${overview.joinedThisMonth} joined this month`} />
          <MetricCard label="Points outstanding" value={pointsText(overview.pointsOutstanding)} detail={`Worth ${moneyText(overview.pointsValue)} when redeemed`} />
          <MetricCard label="Store credit owed" value={moneyText(overview.storeCreditAvailable)} detail="Available to customers" />
          <MetricCard label="Gift card balances" value={moneyText(overview.giftCardOutstanding)} detail="Owed to card holders" />
        </section>
      </div>
      <div className="doc-case">
        <Panel
          title="Loyalty program"
          action={<span className={PROGRAM_PILL[overview.programStatus] ?? "pill"}>{overview.programStatusLabel}</span>}
          note={overview.programStatus === "active" ? "Members earn on paid sales once the till is connected." : "Build the program and start earning when you are ready."}
        >
          <dl className="detail-list">
            <dt>Program</dt>
            <dd>{overview.programName}</dd>
            <dt>Rule</dt>
            <dd>{overview.programRule}</dd>
            <dt>Active in the last 90 days</dt>
            <dd>{`${overview.activeLast90Days} of ${overview.members} members`}</dd>
          </dl>
          {data.canManageProgram ? (
            <div className="chip-row">
              <Button variant="secondary" onClick={() => navigate(TAB_PATH.program)}>
                Open the program
              </Button>
            </div>
          ) : null}
        </Panel>
        <Panel title="Tiers" note="A member's tier comes from their eligible spend, or the starting tier they were given.">
          <div className="table-wrap">
            <table className="record-table">
              <thead>
                <tr>
                  <th>Tier</th>
                  <th>From spend</th>
                  <th>Points multiplier</th>
                  <th>Members starting here</th>
                </tr>
              </thead>
              <tbody>
                {overview.tiers.length === 0 ? (
                  <tr>
                    <td className="empty-cell" colSpan={4}>
                      No tiers yet.
                    </td>
                  </tr>
                ) : (
                  overview.tiers.map((tier) => (
                    <tr key={tier.id ?? tier.name}>
                      <td className="cell-strong">{tier.name}</td>
                      <td>{moneyText(tier.spend)}</td>
                      <td>{`× ${tier.multiplier}`}</td>
                      <td>{tier.memberCount}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Shortcuts">
          <div className="chip-row">
            <Button variant="secondary" onClick={() => navigate(MEMBERS)}>
              Members
            </Button>
            {data.canViewCredit ? (
              <Button variant="secondary" onClick={() => navigate(STORE_CREDIT)}>
                Store credit
              </Button>
            ) : null}
            <Button variant="secondary" onClick={() => navigate(GIFT_CARDS)}>
              Gift cards
            </Button>
          </div>
          <p className="calc-line">Repeat-customer rates, rewards redeemed and member spend appear here once sales come through the till.</p>
        </Panel>
      </div>
    </>
  );
}
