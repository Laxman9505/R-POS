import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Pagination } from "../../components/catalogue/Pagination";
import { Button, CheckboxField, SelectField, TextField } from "../../components/form-items";
import { Sheet, TableLoader, Tabs, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { usePagedList } from "../../hooks/usePagedList";
import {
  getDistributionItem,
  listDistributionItems,
  saveDistributionAudience,
  type DataType,
  type DistributionItem,
  type DistributionItemDetail,
} from "../../services/distributionApi";
import type { ListFilter } from "../../services/listApi";
import { stopEnterSubmit } from "../products/bits";
import { Progress } from "./DistributionLocations";
import type { DistributionContext } from "./DistributionTab";
import { DATA_TYPES, ownerShort, plural, SYNC_STATE, timeAgo, typeLabel } from "./distribution";

const PAGE_SIZE = 25;

const STATE_FILTER = [
  { value: "", label: "All items" },
  { value: "pending", label: "Changes to send" },
  { value: "synced", label: "Up to date everywhere" },
  { value: "off", label: "Not sent anywhere" },
];

type AudienceDraft = {
  mode: string;
  locationIds: string[];
  locationGroupIds: string[];
};

function audienceText(item: DistributionItem) {
  if (item.dataType === "products") {
    return "From its Locations tab";
  }
  if (item.mode === "off") {
    return "Not sent";
  }
  if (item.mode === "all") {
    return "All locations";
  }
  const names = item.targets.map((target) => (target.isGroup ? `${target.name} (group)` : target.name));
  return `${item.mode === "only" ? "Only" : "All except"} ${names.length ? names.join(", ") : "no locations"}`;
}

export function DistributionItems({ context }: { context: DistributionContext }) {
  const toast = useToast();
  const [type, setType] = useState<DataType>("products");
  const [state, setState] = useState("");
  const [selected, setSelected] = useState<DistributionItem[]>([]);
  const [managing, setManaging] = useState<DistributionItemDetail | null>(null);
  const [choosingFor, setChoosingFor] = useState<DistributionItem[] | null>(null);
  const [draft, setDraft] = useState<AudienceDraft>({
    mode: "all",
    locationIds: [],
    locationGroupIds: [],
  });
  const [saving, setSaving] = useState(false);

  const load = useCallback((filter: ListFilter) => listDistributionItems({ ...filter, dataType: type, state }), [type, state]);
  const list = usePagedList<DistributionItem>(load, PAGE_SIZE);
  const { reload } = list;
  const label = typeLabel(type);
  const isProducts = type === "products";
  const enabled = context.settings.isEnabled;
  const rule = context.settings.types.find((entry) => entry.dataType === type);
  const shown = list.result.data;

  const openItem = useCallback(
    async (item: { dataType: DataType; id: string }) => {
      try {
        setManaging(await getDistributionItem(item.dataType, item.id));
      } catch (error) {
        toast.error(readApiError(error));
      }
    },
    [toast],
  );

  useEffect(() => {
    if (context.version > 0) {
      reload();
    }
  }, [context.version, reload]);

  const managingRef = useRef(managing);
  managingRef.current = managing;
  useEffect(() => {
    if (managingRef.current && context.version > 0) {
      openItem(managingRef.current);
    }
  }, [context.version, openItem]);

  function openAudience(items: DistributionItem[]) {
    const one = items.length === 1 ? items[0] : null;
    setDraft(
      one
        ? {
            mode: one.mode,
            locationIds: one.targets.filter((target) => !target.isGroup).map((target) => target.id),
            locationGroupIds: one.targets.filter((target) => target.isGroup).map((target) => target.id),
          }
        : { mode: "all", locationIds: [], locationGroupIds: [] },
    );
    setChoosingFor(items);
  }

  async function saveAudience(items: DistributionItem[], next: AudienceDraft) {
    if ((next.mode === "only" || next.mode === "all_except") && next.locationIds.length + next.locationGroupIds.length === 0) {
      toast.error("Choose at least one location or store group.");
      return;
    }
    setSaving(true);
    try {
      await saveDistributionAudience({
        dataType: type,
        ids: items.map((item) => item.id),
        ...next,
      });
      toast.success(`${plural(items.length, label.single, label.label.toLowerCase())} updated.`);
      setChoosingFor(null);
      setSelected([]);
      reload();
      if (managing && items.some((item) => item.id === managing.id)) {
        openItem(managing);
      }
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setSaving(false);
    }
  }

  function toggle(item: DistributionItem, checked: boolean) {
    setSelected((current) => (checked ? [...current, item] : current.filter((entry) => entry.id !== item.id)));
  }

  const allShownSelected = shown.length > 0 && shown.every((row) => selected.some((item) => item.id === row.id));

  return (
    <div className="dist-rules" onKeyDown={stopEnterSubmit}>
      <Tabs
        tabs={DATA_TYPES.map((entry) => ({
          id: entry.id,
          label: `${entry.label} (${context.overview.itemCounts.find((count) => count.dataType === entry.id)?.count ?? 0})`,
        }))}
        value={type}
        onChange={(value) => {
          setType(value as DataType);
          list.setPage(1);
          setSelected([]);
        }}
      />
      {rule && !rule.isEnabled ? <p className="calc-line">Head office has turned off {label.label.toLowerCase()}, so none are sent. Turn them on in Rules.</p> : null}
      <div className="matrix-tools">
        <TextField label="Search" placeholder={`Find a ${label.single}`} value={list.search} onChange={list.setSearch} />
        <SelectField
          label="Show"
          value={state}
          options={STATE_FILTER}
          onChange={(value) => {
            setState(value);
            list.setPage(1);
          }}
        />
      </div>
      {selected.length > 0 ? (
        <div className="dist-bulk">
          <strong>{plural(selected.length, `${label.single} selected`, `${label.label.toLowerCase()} selected`)}</strong>
          <Button
            variant="secondary"
            disabled={!enabled || context.busy}
            onClick={() =>
              context.send({
                dataType: type,
                itemIds: selected.map((item) => item.id),
              })
            }
          >
            Send changes
          </Button>
          {isProducts ? null : (
            <>
              <Button
                variant="secondary"
                disabled={saving}
                onClick={() =>
                  saveAudience(selected, {
                    mode: "all",
                    locationIds: [],
                    locationGroupIds: [],
                  })
                }
              >
                Send to all locations
              </Button>
              <Button variant="secondary" onClick={() => openAudience(selected)}>
                Choose locations…
              </Button>
              <Button
                variant="secondary"
                disabled={saving}
                onClick={() =>
                  saveAudience(selected, {
                    mode: "off",
                    locationIds: [],
                    locationGroupIds: [],
                  })
                }
              >
                Stop sending
              </Button>
            </>
          )}
          <Button variant="ghost" onClick={() => setSelected([])}>
            Clear
          </Button>
        </div>
      ) : null}
      <div className={list.loading ? "table-wrap is-loading" : "table-wrap"}>
        <TableLoader loading={list.loading} />
        <table className="record-table">
          <thead>
            <tr>
              <th>
                <input
                  type="checkbox"
                  className="dist-check"
                  aria-label="Select all on this page"
                  checked={allShownSelected}
                  onChange={(event) =>
                    setSelected((current) =>
                      event.target.checked
                        ? [...current, ...shown.filter((row) => !current.some((item) => item.id === row.id))]
                        : current.filter((item) => !shown.some((row) => row.id === item.id)),
                    )
                  }
                />
              </th>
              <th>{label.single.charAt(0).toUpperCase() + label.single.slice(1)}</th>
              <th>Sent to</th>
              <th>Locations up to date</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 ? (
              <tr>
                <td className="empty-cell" colSpan={6}>
                  {list.search || state ? `No ${label.label.toLowerCase()} match that search.` : `No ${label.label.toLowerCase()} yet.`}
                </td>
              </tr>
            ) : (
              shown.map((item) => (
                <tr key={item.id}>
                  <td>
                    <input
                      type="checkbox"
                      className="dist-check"
                      aria-label={`Select ${item.name}`}
                      checked={selected.some((entry) => entry.id === item.id)}
                      onChange={(event) => toggle(item, event.target.checked)}
                    />
                  </td>
                  <td>
                    <span className="cell-strong">{item.name}</span>
                    <span className="cell-sub">{[item.detail, `v${item.version}`].filter(Boolean).join(" · ")}</span>
                  </td>
                  <td>{audienceText(item)}</td>
                  <td>{item.status === "off" ? "—" : <Progress counts={item.counts} />}</td>
                  <td>
                    <span className={SYNC_STATE[item.status].className}>{SYNC_STATE[item.status].label}</span>
                  </td>
                  <td>
                    <button type="button" className="text-btn" onClick={() => openItem(item)}>
                      Manage
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <Pagination list={list} />

      <Sheet
        open={Boolean(managing)}
        wide
        title={managing ? managing.name : ""}
        description={managing ? `Where head office sends this ${typeLabel(managing.dataType).single} (now v${managing.version}), and which version each location has.` : ""}
        onClose={() => setManaging(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setManaging(null)}>
              Close
            </Button>
            {managing ? (
              <Button
                variant="primary"
                disabled={!enabled || context.busy || managing.counts.pending === 0}
                onClick={() =>
                  context.send({
                    dataType: managing.dataType,
                    itemIds: [managing.id],
                  })
                }
              >
                Send changes
              </Button>
            ) : null}
          </>
        }
      >
        {managing ? (
          <div className="form">
            {managing.dataType === "products" ? (
              <p className="calc-line">
                Which locations sell a product is set on its <Link to={`/products/${managing.id}`}>Locations tab</Link>; distribution follows it.
              </p>
            ) : (
              <div className="line-card-head">
                <p className="calc-line">
                  Sent to: <strong>{audienceText(managing)}</strong>
                </p>
                <Button variant="secondary" onClick={() => openAudience([managing])}>
                  Change
                </Button>
              </div>
            )}
            <div className="table-wrap">
              <table className="record-table">
                <thead>
                  <tr>
                    <th>Location</th>
                    <th>Status</th>
                    <th>Has</th>
                    <th>Sent</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {managing.locations.map((cell) => (
                    <tr key={cell.locationId}>
                      <td>
                        <span className="cell-strong">{cell.locationName}</span>
                        <span className="cell-sub">{cell.companyName || ownerShort(cell.ownerKind)}</span>
                      </td>
                      <td>
                        <span className={SYNC_STATE[cell.state].className}>{SYNC_STATE[cell.state].label}</span>
                        <span className="cell-sub">{cell.note}</span>
                      </td>
                      <td>{cell.sentVersion ? `v${cell.sentVersion}` : "—"}</td>
                      <td>{cell.sentAt ? timeAgo(cell.sentAt) : "—"}</td>
                      <td>
                        {cell.state === "pending" ? (
                          <button
                            type="button"
                            className="text-btn"
                            disabled={!enabled || context.busy}
                            onClick={() =>
                              context.send({
                                dataType: managing.dataType,
                                itemIds: [managing.id],
                                locationIds: [cell.locationId],
                              })
                            }
                          >
                            Send
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </Sheet>

      <Sheet
        open={Boolean(choosingFor)}
        title={choosingFor && choosingFor.length === 1 ? `Send ${choosingFor[0].name} to` : `Send ${choosingFor?.length ?? 0} ${label.label.toLowerCase()} to`}
        description="Locations that do not receive this kind of data, or whose owner is turned off in Rules, never get it, whatever you choose here."
        onClose={() => setChoosingFor(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setChoosingFor(null)}>
              Cancel
            </Button>
            <Button variant="primary" loading={saving} onClick={() => choosingFor && saveAudience(choosingFor, draft)}>
              Apply
            </Button>
          </>
        }
      >
        <div className="form">
          <SelectField label="Send to" value={draft.mode} options={context.formData.audiences} onChange={(mode) => setDraft({ ...draft, mode })} />
          {draft.mode === "only" || draft.mode === "all_except" ? (
            <>
              <p className="form-subhead">Locations</p>
              <div className="check-grid">
                {context.formData.locations.map((location) => (
                  <CheckboxField
                    key={location.id}
                    label={location.name}
                    checked={draft.locationIds.includes(location.id)}
                    onChange={(checked) =>
                      setDraft({
                        ...draft,
                        locationIds: checked ? [...draft.locationIds, location.id] : draft.locationIds.filter((id) => id !== location.id),
                      })
                    }
                  />
                ))}
              </div>
              {context.formData.locationGroups.length > 0 ? (
                <>
                  <p className="form-subhead">Store groups</p>
                  <div className="check-grid">
                    {context.formData.locationGroups.map((group) => (
                      <CheckboxField
                        key={group.id}
                        label={`${group.name} (${plural(group.locationCount, "location", "locations")})`}
                        checked={draft.locationGroupIds.includes(group.id)}
                        onChange={(checked) =>
                          setDraft({
                            ...draft,
                            locationGroupIds: checked ? [...draft.locationGroupIds, group.id] : draft.locationGroupIds.filter((id) => id !== group.id),
                          })
                        }
                      />
                    ))}
                  </div>
                </>
              ) : null}
            </>
          ) : null}
        </div>
      </Sheet>
    </div>
  );
}
