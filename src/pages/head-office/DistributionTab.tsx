import { useCallback, useEffect, useMemo, useState } from "react";
import { Button, Switch } from "../../components/form-items";
import { PageLoader, Tabs, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import {
  getDistributionOverview,
  getDistributionSettings,
  saveDistributionLocation,
  saveDistributionSettings,
  sendDistribution,
  type DistributionLocationSave,
  type DistributionOverview,
  type DistributionSend,
  type DistributionSettings,
  type DistributionSettingsSave,
} from "../../services/distributionApi";
import { getDistributionFormData, type DistributionFormData } from "../../services/formDataApi";
import { DistributionActivity } from "./DistributionActivity";
import { DistributionItems } from "./DistributionItems";
import { DistributionLocations } from "./DistributionLocations";
import { DistributionRulesPane } from "./DistributionRules";
import { DISTRIBUTION_TABS, plural } from "./distribution";

export type DistributionContext = {
  formData: DistributionFormData;
  settings: DistributionSettings;
  overview: DistributionOverview;
  version: number;
  busy: boolean;
  saveSettings: (request: DistributionSettingsSave) => Promise<boolean>;
  saveLocation: (locationId: string, request: DistributionLocationSave) => Promise<void>;
  send: (request: DistributionSend) => Promise<void>;
};

export function DistributionTab() {
  const toast = useToast();
  const [tab, setTab] = useState("locations");
  const [formData, setFormData] = useState<DistributionFormData | null>(null);
  const [settings, setSettings] = useState<DistributionSettings | null>(null);
  const [overview, setOverview] = useState<DistributionOverview | null>(null);
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    Promise.all([getDistributionFormData(), getDistributionSettings(), getDistributionOverview()])
      .then(([lookups, rules, status]) => {
        if (live) {
          setFormData(lookups);
          setSettings(rules);
          setOverview(status);
        }
      })
      .catch((error) => {
        if (live) {
          toast.error(readApiError(error));
        }
      });
    return () => {
      live = false;
    };
  }, [toast]);

  const changed = useCallback(async () => {
    setOverview(await getDistributionOverview());
    setVersion((value) => value + 1);
  }, []);

  const saveSettings = useCallback(
    async (request: DistributionSettingsSave) => {
      setBusy(true);
      try {
        setSettings(await saveDistributionSettings(request));
        await changed();
        toast.success("Distribution rules saved.");
        return true;
      } catch (error) {
        toast.error(readApiError(error));
        return false;
      } finally {
        setBusy(false);
      }
    },
    [changed, toast],
  );

  const saveLocation = useCallback(
    async (locationId: string, request: DistributionLocationSave) => {
      setBusy(true);
      try {
        setOverview(await saveDistributionLocation(locationId, request));
        setVersion((value) => value + 1);
      } catch (error) {
        toast.error(readApiError(error));
      } finally {
        setBusy(false);
      }
    },
    [toast],
  );

  const send = useCallback(
    async (request: DistributionSend) => {
      setBusy(true);
      try {
        const run = await sendDistribution(request);
        await changed();
        toast.success(run.summary);
      } catch (error) {
        toast.error(readApiError(error));
      } finally {
        setBusy(false);
      }
    },
    [changed, toast],
  );

  const context = useMemo<DistributionContext | null>(
    () =>
      formData && settings && overview
        ? {
            formData,
            settings,
            overview,
            version,
            busy,
            saveSettings,
            saveLocation,
            send,
          }
        : null,
    [busy, formData, overview, saveLocation, saveSettings, send, settings, version],
  );

  if (!context || !settings) {
    return <PageLoader label="Loading distribution" />;
  }

  const waiting = context.overview.totals.pending;
  const hint = !settings.isEnabled
    ? "Nothing is sent to any location until you turn it back on. Locations keep what they already have."
    : settings.mode === "automatic"
      ? "Automatic: every head office save to products, categories, brands and suppliers goes to the locations straight away."
      : "Manual: head office changes wait until you press Send changes.";

  return (
    <div className="dist">
      <div className={settings.isEnabled ? "dist-master" : "dist-master is-off"}>
        <Switch
          label={settings.isEnabled ? "Distribution is on" : "Distribution is paused"}
          hint={hint}
          checked={settings.isEnabled}
          disabled={busy}
          onChange={(isEnabled) => saveSettings({ ...settings, isEnabled })}
        />
        <div className="dist-master-actions">
          <span className="cell-sub">{waiting === 0 ? "Every location is up to date." : plural(waiting, "change to send", "changes to send")}</span>
          <Button variant="primary" disabled={!settings.isEnabled || busy || waiting === 0} onClick={() => send({})}>
            Send changes
          </Button>
        </div>
      </div>
      <Tabs tabs={DISTRIBUTION_TABS} value={tab} onChange={setTab} />
      {tab === "items" ? <DistributionItems context={context} /> : null}
      {tab === "locations" ? <DistributionLocations context={context} /> : null}
      {tab === "rules" ? <DistributionRulesPane context={context} /> : null}
      {tab === "activity" ? <DistributionActivity context={context} /> : null}
    </div>
  );
}
