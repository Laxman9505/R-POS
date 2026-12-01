import { useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { MetricCard, PageHeading, Tabs, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { useAppSelector } from "../../Redux/hooks";
import { getPlatformSummary, type PlatformSummary } from "../../services/platformApi";
import { ActivityList } from "./ActivityList";
import { AuditList } from "./AuditList";
import { BusinessList } from "./BusinessList";
import { MODULE_TABS, TAB_PATH, tabFromPath } from "./model";

export default function Platform() {
  const navigate = useNavigate();
  const toast = useToast();
  const { pathname } = useLocation();
  const tab = tabFromPath(pathname);
  const superAdmin = useAppSelector((state) => state.authenticationReducer.account?.isSuperAdmin);
  const [summary, setSummary] = useState<PlatformSummary | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!superAdmin) {
      return;
    }
    let live = true;
    getPlatformSummary()
      .then((result) => live && setSummary(result))
      .catch((error) => live && toast.error(readApiError(error)));
    return () => {
      live = false;
    };
  }, [superAdmin, toast, version]);

  if (!superAdmin) {
    return <Navigate to="/" replace />;
  }

  return (
    <>
      <div className="module-bar">
        <PageHeading title="Platform" />
        <Tabs tabs={MODULE_TABS} value={tab} onChange={(id) => navigate(TAB_PATH[id as keyof typeof TAB_PATH])} />
      </div>
      {tab === "businesses" && summary ? (
        <div className="list-metrics">
          <section className="metric-grid">
            <MetricCard label="Businesses" value={summary.businesses.toLocaleString()} detail="On POSApt Retail" />
            <MetricCard label="Active" value={summary.active.toLocaleString()} detail="Can sign in and trade" />
            <MetricCard label="Suspended" value={summary.suspended.toLocaleString()} detail="Staff cannot sign in" />
            <MetricCard label="New" value={summary.newLast30Days.toLocaleString()} detail="Joined in the last 30 days" />
          </section>
        </div>
      ) : null}
      {tab === "businesses" ? <BusinessList summary={summary} onChanged={() => setVersion((value) => value + 1)} /> : null}
      {tab === "activity" ? <ActivityList summary={summary} /> : null}
      {tab === "audit" ? <AuditList summary={summary} /> : null}
    </>
  );
}
