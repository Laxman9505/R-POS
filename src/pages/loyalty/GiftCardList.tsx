import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ListToolbar } from "../../components/catalogue/ListToolbar";
import { Pagination } from "../../components/catalogue/Pagination";
import { Button, SelectField, TextAreaField, TextField } from "../../components/form-items";
import { MetricCard, Panel, Sheet, TableLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { usePagedList } from "../../hooks/usePagedList";
import type { GiftCardFormData } from "../../services/formDataApi";
import { exportGiftCards, getGiftCardSummary, listGiftCards, lookupGiftCard, registerGiftCards, type GiftCardFilter, type GiftCardLookup, type GiftCardSummary } from "../../services/giftCardApi";
import type { ListFilter } from "../../services/listApi";
import { moneyText } from "../inventory/model";
import { GiftCardFace } from "./bits";
import { dayText, GIFT_CARDS, STATUS_PILL, TAB_PATH, themeOf } from "./model";

type Props = { data: GiftCardFormData; onChanged: () => void };

export function GiftCardList({ data, onChanged }: Props) {
  const navigate = useNavigate();
  const toast = useToast();
  const [summary, setSummary] = useState<GiftCardSummary | null>(null);
  const [status, setStatus] = useState("");
  const [kind, setKind] = useState("");
  const [locationId, setLocationId] = useState("");
  const [exporting, setExporting] = useState(false);
  const [registering, setRegistering] = useState(false);
  const load = useCallback((filter: ListFilter) => listGiftCards({ ...filter, status, kind, locationId }), [status, kind, locationId]);
  const list = usePagedList(load);
  const filter: GiftCardFilter = { page: list.page, pageSize: list.pageSize, searchKeywords: list.search, sort: "", status, kind, locationId };
  const manage = data.canManage;
  const activeDesigns = data.designs.filter((design) => design.isActive);

  const refreshSummary = useCallback(() => {
    getGiftCardSummary()
      .then(setSummary)
      .catch((error) => toast.error(readApiError(error)));
  }, [toast]);

  useEffect(refreshSummary, [refreshSummary]);

  function choose(apply: () => void) {
    apply();
    list.setPage(1);
  }

  async function download() {
    setExporting(true);
    try {
      await exportGiftCards(filter);
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setExporting(false);
    }
  }

  return (
    <>
      <div className="list-metrics">
        <section className="metric-grid">
          <MetricCard label="Outstanding balance" value={moneyText(summary?.outstanding ?? 0)} detail="Owed to card holders" />
          <MetricCard label="Issued value" value={moneyText(summary?.issuedValue ?? 0)} detail={`${summary?.activeCards ?? 0} active cards`} />
          <MetricCard label="Redeemed this month" value={moneyText(summary?.redeemedThisMonth ?? 0)} detail="At the till and online" />
          <MetricCard
            label="Blank cards in stock"
            value={String(summary?.blankStock ?? 0)}
            detail={summary?.scheduled ? `${summary.scheduled} scheduled e-gift cards` : "Registered, not yet sold"}
          />
        </section>
      </div>
      <div className="doc-case">
        {activeDesigns.length > 0 ? (
          <Panel
            title="Send an e-gift card"
            note="Pick a design to start. The card is emailed now or at a time you choose."
            action={
              <button type="button" className="text-btn" onClick={() => navigate(TAB_PATH.designs)}>
                Manage designs
              </button>
            }
          >
            <div className="gift-designs">
              {activeDesigns.map((design) => (
                <button
                  key={design.id}
                  type="button"
                  className="gift-design"
                  disabled={!manage}
                  onClick={() => navigate(`${GIFT_CARDS}/new?designId=${design.id}`)}
                >
                  <GiftCardFace
                    small
                    businessName={data.business.name}
                    designName={design.name}
                    theme={themeOf(data.themes, design.theme)}
                    imageUrl={design.imageUrl}
                    number="EGC-0000-0000"
                    balance={design.amounts[0] ?? data.settings.minValue}
                    expiresOn={null}
                  />
                  <span className="cell-sub">{[...design.amounts.map(moneyText), design.allowCustom ? "Custom" : null].filter(Boolean).join(" · ")}</span>
                </button>
              ))}
            </div>
          </Panel>
        ) : null}
        <BalanceCheck onOpen={(id) => navigate(`${GIFT_CARDS}/${id}`)} />
      </div>
      <ListToolbar
        value={list.search}
        placeholder="Search card number, recipient or customer"
        onChange={list.setSearch}
        action={
          <>
            <Button icon="export" variant="secondary" loading={exporting} onClick={download}>
              Export
            </Button>
            {manage ? (
              <>
                <Button icon="card" variant="secondary" onClick={() => setRegistering(true)}>
                  Register physical cards
                </Button>
                <Button icon="send" variant="primary" onClick={() => navigate(`${GIFT_CARDS}/new`)}>
                  Send gift card
                </Button>
              </>
            ) : null}
          </>
        }
      />
      <div className="filter-row">
        <SelectField label="Status" value={status} options={[{ value: "", label: "All statuses" }, ...data.statuses]} onChange={(value) => choose(() => setStatus(value))} />
        <SelectField label="Type" value={kind} options={[{ value: "", label: "Physical and digital" }, ...data.kinds]} onChange={(value) => choose(() => setKind(value))} />
        <SelectField
          label="Sold at"
          value={locationId}
          options={[{ value: "", label: "Any store" }, ...data.locations.map((location) => ({ value: location.id, label: location.name }))]}
          onChange={(value) => choose(() => setLocationId(value))}
        />
      </div>
      <div className="list-sheet">
        <div className={list.loading ? "table-wrap is-loading" : "table-wrap"}>
          <TableLoader loading={list.loading} />
          <table className="record-table">
            <thead>
              <tr>
                <th>Card</th>
                <th>Recipient</th>
                <th>Issued</th>
                <th>Balance</th>
                <th>Expires</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {list.result.data.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={6}>
                    {!list.ready ? "Loading gift cards" : list.search || status || kind || locationId ? "No gift cards match. Change the filters." : "No gift cards yet."}
                  </td>
                </tr>
              ) : (
                list.result.data.map((card) => (
                  <tr key={card.id} className="row-link" onClick={() => navigate(`${GIFT_CARDS}/${card.id}`)}>
                    <td>
                      <span className="cell-strong">{card.number}</span>
                      <span className="cell-sub">{[card.kindLabel, card.designName].filter(Boolean).join(" · ")}</span>
                    </td>
                    <td>
                      {card.recipientName || card.customerName || "—"}
                      {card.recipientEmail ? <span className="cell-sub">{card.recipientEmail}</span> : null}
                    </td>
                    <td>{card.issuedValue > 0 ? moneyText(card.issuedValue) : "—"}</td>
                    <td className="cell-strong">{moneyText(card.balance)}</td>
                    <td>{card.status === "inactive" ? "—" : dayText(card.expiresOn)}</td>
                    <td>
                      <span className={STATUS_PILL[card.status]}>{card.statusLabel}</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination list={list} />
      </div>
      <RegisterSheet
        open={registering}
        onClose={() => setRegistering(false)}
        onDone={() => {
          setRegistering(false);
          list.reload();
          refreshSummary();
          onChanged();
        }}
      />
    </>
  );
}

function BalanceCheck({ onOpen }: { onOpen: (id: string) => void }) {
  const toast = useToast();
  const [number, setNumber] = useState("");
  const [found, setFound] = useState<GiftCardLookup | null>(null);
  const [busy, setBusy] = useState(false);

  async function check() {
    if (!number.trim()) {
      toast.error("Scan or enter the gift card number.");
      return;
    }
    setBusy(true);
    try {
      setFound(await lookupGiftCard(number.trim()));
    } catch (error) {
      setFound(null);
      toast.error(readApiError(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel title="Balance check" note="Scan the barcode or type the card number. Online use needs the card's PIN.">
      <form
        className="gift-balance"
        onSubmit={(event) => {
          event.preventDefault();
          void check();
        }}
      >
        <TextField label="Card number" value={number} placeholder="GC-1234-5678" onChange={setNumber} />
        <Button variant="secondary" type="submit" loading={busy}>
          Check
        </Button>
      </form>
      {found ? (
        <p className="calc-line">
          <button type="button" className="text-btn" onClick={() => onOpen(found.id)}>
            {found.number}
          </button>
          {` · ${moneyText(found.balance)} · ${found.statusLabel}${found.expiresOn ? ` · valid until ${dayText(found.expiresOn)}` : ""}${found.problem ? ` · ${found.problem}` : ""}`}
        </p>
      ) : null}
    </Panel>
  );
}

function RegisterSheet({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [count, setCount] = useState("");
  const [numbers, setNumbers] = useState("");
  const [busy, setBusy] = useState(false);

  async function save() {
    const pasted = numbers.split(/[\s,;]+/).filter(Boolean);
    if (pasted.length === 0 && !(Number(count) > 0)) {
      toast.error("Enter how many cards to create, or paste the card numbers.");
      return;
    }
    if (pasted.length > 0 && Number(count) > 0) {
      toast.error("Either enter how many cards to create, or paste the card numbers, not both.");
      return;
    }
    setBusy(true);
    try {
      const result = await registerGiftCards({ count: pasted.length > 0 ? null : Number(count), numbers: pasted });
      toast.success(
        `${result.added.length} ${result.added.length === 1 ? "card" : "cards"} registered.${result.skipped.length ? ` ${result.skipped.length} already existed and were skipped.` : ""}`,
      );
      setCount("");
      setNumbers("");
      onDone();
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet
      open={open}
      title="Register physical cards"
      description="Add the cards you bought so the till recognises them. They have no value until they are sold."
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button variant="primary" loading={busy} onClick={save}>
            Register cards
          </Button>
        </>
      }
    >
      <div className="form">
        <TextField label="How many cards" type="number" inputMode="numeric" value={count} hint="Up to 500. We create GC numbers to print on your cards." onChange={setCount} />
        <TextAreaField
          label="Or paste the numbers printed on your cards"
          rows={6}
          value={numbers}
          placeholder={"GC-1234-5678\nGC-1234-5679"}
          hint="One per line, or separated by spaces or commas."
          onChange={setNumbers}
        />
      </div>
    </Sheet>
  );
}
