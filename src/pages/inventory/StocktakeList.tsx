import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DocumentFilterRow, hasFilters, NO_FILTERS, readyFilters, startingFilters } from "../../components/catalogue/DocumentFilterRow";
import { ListToolbar } from "../../components/catalogue/ListToolbar";
import { Pagination } from "../../components/catalogue/Pagination";
import { Button, Switch, TextField } from "../../components/form-items";
import { MetricCard, Sheet, TableLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { usePagedList } from "../../hooks/usePagedList";
import { getStocktakeFormData, type StocktakeFormData } from "../../services/formDataApi";
import type { DocumentFilters, ListFilter } from "../../services/listApi";
import { exportStocktakes, getStocktakeSummary, listStocktakes, saveStocktakeSettings, type StocktakeListItem, type StocktakeSummary } from "../../services/stocktakeApi";
import { minutesText, signedMoney, STOCKTAKE_FILTER, STOCKTAKE_STATUS, stocktakeAction, STOCKTAKES } from "./model";

type SettingsForm = { approvalThreshold: string; recountThreshold: string; blindCount: boolean; quickCountSize: string };

function stamp(value: string | null) {
  return value ? new Date(value).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : "";
}

function meta(row: StocktakeListItem) {
  if (row.status === "completed") {
    return `Completed ${stamp(row.completedAt)}${row.completedByName ? ` · ${row.completedByName}` : ""}`;
  }
  if (row.status === "in_progress") {
    return `In progress${row.startedByName ? ` · ${row.startedByName}` : ""}`;
  }
  if (row.status === "scheduled") {
    const who = row.assignedToName || (row.assignedToTeam ? "Store inventory team" : "Unassigned");
    return `Scheduled ${stamp(row.scheduledFor)} · ${who}`;
  }
  return "Cancelled";
}

function result(row: StocktakeListItem) {
  if (row.status === "completed") {
    return signedMoney(row.varianceValueExTax);
  }
  if (row.status === "in_progress") {
    return `${row.countedLines} counted`;
  }
  return row.status === "scheduled" ? minutesText(row.estimatedMinutes) : "—";
}

export function StocktakeList() {
  const navigate = useNavigate();
  const toast = useToast();
  const [data, setData] = useState<StocktakeFormData | null>(null);
  const [summary, setSummary] = useState<StocktakeSummary | null>(null);
  const [filters, setFilters] = useState<DocumentFilters>(startingFilters);
  const [exporting, setExporting] = useState(false);
  const [settings, setSettings] = useState<SettingsForm | null>(null);
  const [saving, setSaving] = useState(false);
  const load = useCallback((filter: ListFilter) => listStocktakes({ ...filter, ...readyFilters(filters) }), [filters]);
  const list = usePagedList(load);

  useEffect(() => {
    Promise.all([getStocktakeFormData(), getStocktakeSummary()])
      .then(([lookups, counts]) => {
        setData(lookups);
        setSummary(counts);
      })
      .catch((error) => toast.error(readApiError(error)));
  }, [toast]);

  async function runExport() {
    setExporting(true);
    try {
      await exportStocktakes({ page: 1, pageSize: 10, searchKeywords: list.search.trim(), sort: "", ...readyFilters(filters) });
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setExporting(false);
    }
  }

  function openSettings() {
    if (!data) {
      return;
    }
    setSettings({
      approvalThreshold: String(data.settings.approvalThreshold),
      recountThreshold: String(data.settings.recountThreshold),
      blindCount: data.settings.blindCount,
      quickCountSize: String(data.settings.quickCountSize),
    });
  }

  async function saveSettings() {
    if (!settings || !data) {
      return;
    }
    const blank = [settings.approvalThreshold, settings.recountThreshold, settings.quickCountSize].some((value) => !value.trim() || Number.isNaN(Number(value)) || Number(value) < 0);
    if (blank) {
      toast.error("Enter the approval threshold, recount threshold and quick count size as numbers of zero or more.");
      return;
    }
    setSaving(true);
    try {
      const saved = await saveStocktakeSettings({
        approvalThreshold: Number(settings.approvalThreshold) || 0,
        recountThreshold: Number(settings.recountThreshold) || 0,
        blindCount: settings.blindCount,
        quickCountSize: Number(settings.quickCountSize) || 0,
      });
      setData({ ...data, settings: saved });
      setSettings(null);
      toast.success("Stocktake settings saved.");
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="list-metrics">
        <section className="metric-grid">
          <MetricCard
            label="Last completed"
            value={summary?.lastCompletedAt ? new Date(summary.lastCompletedAt).toLocaleDateString() : "None yet"}
            detail={summary?.lastCompletedAt ? `${summary.lastCompletedLines} items` : "No posted counts"}
          />
          <MetricCard label="Variance" value={summary?.lastVarianceValueExTax != null ? signedMoney(summary.lastVarianceValueExTax) : "—"} detail="Last posted count" />
          <MetricCard label="Needs recount" value={String(summary?.lastNeedsRecount ?? 0)} detail="Material differences" />
          <MetricCard
            label="Next full count"
            value={summary?.nextScheduledFor ? new Date(summary.nextScheduledFor).toLocaleDateString() : "Not scheduled"}
            detail={summary?.inProgress ? `${summary.inProgress} in progress now` : "From your schedule"}
          />
        </section>
      </div>
      <ListToolbar
        value={list.search}
        placeholder="Search by stocktake, name or location"
        onChange={list.setSearch}
        action={
          <>
            <Button icon="export" variant="secondary" loading={exporting} onClick={runExport}>
              Export
            </Button>
            {data?.canChangeSettings ? (
              <Button icon="settings" variant="secondary" onClick={openSettings}>
                Stocktake settings
              </Button>
            ) : null}
            <Button icon="schedule" variant="secondary" onClick={() => navigate(`${STOCKTAKES}/new?mode=schedule`)}>
              Schedule stocktake
            </Button>
            <Button icon="add" variant="primary" onClick={() => navigate(`${STOCKTAKES}/new`)}>
              Start stocktake
            </Button>
          </>
        }
      />
      <p className="calc-line list-note">Counts, variances and audit history. The export is the stocktake variance report for completed counts.</p>
      <DocumentFilterRow
        value={filters}
        statuses={STOCKTAKE_FILTER}
        dateLabel="Date"
        locations={data?.locations || []}
        onChange={(next) => {
          setFilters(next);
          list.setPage(1);
        }}
      />
      <div className="list-sheet">
        <div className={list.loading ? "table-wrap is-loading" : "table-wrap"}>
          <TableLoader loading={list.loading} />
          <table className="record-table">
            <thead>
              <tr>
                <th>Stocktake</th>
                <th>Location</th>
                <th>Scope</th>
                <th>Result</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {list.result.data.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={6}>
                    {list.search || hasFilters(filters) ? "No stocktakes for this date and filter." : "No stocktakes yet."}
                  </td>
                </tr>
              ) : (
                list.result.data.map((row) => (
                  <tr key={row.id} className="row-link" onClick={() => navigate(`${STOCKTAKES}/${row.id}`)}>
                    <td>
                      <span className="cell-strong">{row.name}</span>
                      <span className="cell-sub">
                        {row.number} · {meta(row)}
                      </span>
                    </td>
                    <td>{row.locationName}</td>
                    <td>
                      {row.lineCount} items
                      <span className="cell-sub">
                        {row.kindLabel}
                        {row.areaLabel ? ` · ${row.areaLabel}` : ""}
                      </span>
                    </td>
                    <td className="cell-strong">{result(row)}</td>
                    <td>
                      <span className={STOCKTAKE_STATUS[row.status]}>{row.statusLabel}</span>
                    </td>
                    <td>
                      <button type="button" className="text-btn">
                        {stocktakeAction(row.status)}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination list={list} />
      </div>
      <Sheet
        open={Boolean(settings)}
        title="Stocktake settings"
        description="These rules apply to every stocktake in the business."
        onClose={() => setSettings(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setSettings(null)}>
              Cancel
            </Button>
            <Button variant="primary" loading={saving} onClick={saveSettings}>
              Save settings
            </Button>
          </>
        }
      >
        {settings ? (
          <div className="form">
            <Switch
              label="Blind count"
              hint="Counters do not see the expected quantity while counting. It shows in review."
              checked={settings.blindCount}
              onChange={(blindCount) => setSettings({ ...settings, blindCount })}
            />
            <TextField
              label="Approval threshold"
              type="number"
              hint="Counts that change stock by more than this value at cost need someone with stocktake approval to finalise."
              value={settings.approvalThreshold}
              onChange={(approvalThreshold) => setSettings({ ...settings, approvalThreshold })}
            />
            <TextField
              label="Recount threshold (units)"
              type="number"
              hint="Lines with a bigger difference need a recount or a reason before posting."
              value={settings.recountThreshold}
              onChange={(recountThreshold) => setSettings({ ...settings, recountThreshold })}
            />
            <TextField
              label="Quick stocktake size"
              type="number"
              hint="How many priority items a quick stocktake counts."
              value={settings.quickCountSize}
              onChange={(quickCountSize) => setSettings({ ...settings, quickCountSize })}
            />
          </div>
        ) : null}
      </Sheet>
    </>
  );
}
