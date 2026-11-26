import { useState } from "react";
import { SelectField, Switch } from "../../components/form-items";
import { MetricCard } from "../../components/ui";
import type { DistributionCounts } from "../../services/distributionApi";
import type { DistributionContext } from "./DistributionTab";
import { DATA_TYPES, lastSentText, locationSave, OWNER_KINDS, ownerShort, plural, receivesKey, sentTotal, SYNC_STATE } from "./distribution";

const OWNER_FILTER = [{ value: "", label: "All owners" }, ...OWNER_KINDS.map((kind) => ({ value: kind.id, label: kind.label }))];

export function Progress({ counts }: { counts: DistributionCounts }) {
  const total = sentTotal(counts);
  const share = total === 0 ? 0 : Math.round((counts.synced / total) * 100);
  return (
    <span className="dist-cell">
      <span>
        {counts.synced} of {total}
      </span>
      <span className="dist-bar">
        <i style={{ width: `${share}%` }} />
      </span>
    </span>
  );
}

export function DistributionLocations({ context }: { context: DistributionContext }) {
  const [owner, setOwner] = useState("");
  const { overview } = context;
  const rows = overview.locations.filter((location) => !owner || location.ownerKind === owner);
  const enabled = context.settings.isEnabled;

  return (
    <div className="dist-rules">
      <section className="metric-grid">
        <MetricCard label="Locations up to date" value={`${overview.locationsUpToDate} of ${overview.locations.length}`} detail="Have everything head office sent them" />
        <MetricCard
          label="Changes to send"
          value={String(overview.totals.pending)}
          detail={overview.totals.pending ? (enabled ? "Press Send changes" : "Distribution is paused") : "Nothing waiting"}
        />
        <MetricCard
          label="Head office items"
          value={String(overview.itemCounts.reduce((sum, entry) => sum + entry.count, 0))}
          detail={DATA_TYPES.map((type) => {
            const count = overview.itemCounts.find((entry) => entry.dataType === type.id)?.count ?? 0;
            return plural(count, type.single, type.label.toLowerCase());
          }).join(" · ")}
        />
      </section>
      <div className="matrix-tools">
        <SelectField label="Owner" value={owner} options={OWNER_FILTER} onChange={setOwner} />
      </div>
      <div className="table-wrap">
        <table className="record-table dist-grid">
          <thead>
            <tr>
              <th>Location</th>
              <th>Receives updates</th>
              {DATA_TYPES.map((type) => (
                <th key={type.id}>{type.label}</th>
              ))}
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td className="empty-cell" colSpan={DATA_TYPES.length + 4}>
                  {overview.locations.length === 0 ? "No active locations yet." : "No locations match that filter."}
                </td>
              </tr>
            ) : (
              rows.map((location) => {
                const status = SYNC_STATE[location.status];
                const current = locationSave(location);
                return (
                  <tr key={location.locationId}>
                    <td>
                      <span className="cell-strong">{location.name}</span>
                      <span className="cell-sub">
                        {ownerShort(location.ownerKind)}
                        {location.companyName ? ` · ${location.companyName}` : ""}
                      </span>
                      <span className="cell-sub">{lastSentText(location)}</span>
                    </td>
                    <td>
                      <Switch
                        compact
                        label={`${location.name} receives updates`}
                        checked={!location.isPaused}
                        disabled={context.busy}
                        onChange={(on) =>
                          context.saveLocation(location.locationId, {
                            ...current,
                            isPaused: !on,
                          })
                        }
                      />
                    </td>
                    {DATA_TYPES.map((type) => {
                      const entry = location.types.find((item) => item.dataType === type.id);
                      const allowed = entry?.allowed ?? false;
                      const receives = entry?.receives ?? true;
                      return (
                        <td key={type.id}>
                          <span className="dist-cell">
                            <Switch
                              compact
                              label={`${location.name} receives ${type.label.toLowerCase()}`}
                              checked={allowed && receives}
                              disabled={!allowed || context.busy}
                              onChange={(on) =>
                                context.saveLocation(location.locationId, {
                                  ...current,
                                  [receivesKey(type.id)]: on,
                                })
                              }
                            />
                            {!allowed ? (
                              <span className="cell-sub">Off in Rules</span>
                            ) : !receives ? (
                              <span className="cell-sub">Off here</span>
                            ) : entry && entry.status !== "off" ? (
                              <Progress counts={entry.counts} />
                            ) : (
                              <span className="cell-sub">Nothing to send</span>
                            )}
                          </span>
                        </td>
                      );
                    })}
                    <td>
                      <span className={status.className}>{status.label}</span>
                    </td>
                    <td>
                      {location.status === "pending" ? (
                        <button
                          type="button"
                          className="text-btn"
                          disabled={!enabled || location.isPaused || context.busy}
                          onClick={() => context.send({ locationIds: [location.locationId] })}
                        >
                          Send changes
                        </button>
                      ) : null}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <p className="calc-line">
        Sending updates a location's catalogue straight away; its tills read it from there. A switch here can only turn data off for one location. What a kind of owner may receive
        at all is set in Rules. A paused location keeps what it has. When you turn it back on it catches up: straight away in automatic delivery, at the next Send in manual
        delivery.
      </p>
    </div>
  );
}
