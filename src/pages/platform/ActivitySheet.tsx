import { useEffect, useState } from "react";
import { Button } from "../../components/form-items";
import { PageLoader, Sheet, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { getPlatformActivity, type PlatformActivity } from "../../services/platformApi";
import { resultPill, whenText } from "./model";

export function ActivitySheet({ id, onClose }: { id: string | null; onClose: () => void }) {
  const toast = useToast();
  const [activity, setActivity] = useState<PlatformActivity | null>(null);

  useEffect(() => {
    if (!id) {
      setActivity(null);
      return;
    }
    let live = true;
    setActivity(null);
    getPlatformActivity(id)
      .then((result) => live && setActivity(result))
      .catch((error) => {
        if (live) {
          toast.error(readApiError(error));
          onClose();
        }
      });
    return () => {
      live = false;
    };
  }, [id, onClose, toast]);

  if (!id) {
    return null;
  }

  return (
    <Sheet
      open
      wide
      title={activity?.action ?? "Activity"}
      onClose={onClose}
      footer={
        <Button variant="primary" onClick={onClose}>
          Close
        </Button>
      }
    >
      {!activity ? <PageLoader /> : <ActivityDetail activity={activity} />}
    </Sheet>
  );
}

function ActivityDetail({ activity }: { activity: PlatformActivity }) {
  return (
    <div className="form activity-detail">
      <dl className="detail-list">
        <dt>When</dt>
        <dd>{whenText(activity.createdAt)}</dd>
        <dt>Who</dt>
        <dd>
          {activity.userName ?? activity.userEmail ?? "Not signed in"}
          {activity.isSuperAdmin ? <span className="pill pill-zone">Superadmin</span> : null}
          {activity.userName && activity.userEmail ? <span className="cell-sub">{activity.userEmail}</span> : null}
        </dd>
        <dt>Business</dt>
        <dd>{activity.businessName ?? "—"}</dd>
        <dt>Result</dt>
        <dd>
          <span className={resultPill(activity.result)}>{activity.resultLabel}</span>
          {activity.message ? <span className="cell-sub">{activity.message}</span> : null}
        </dd>
        <dt>Request</dt>
        <dd>
          {`${activity.method} ${activity.path}`}
          <span className="cell-sub">{`${activity.statusCode} · ${activity.durationMs} ms`}</span>
        </dd>
        <dt>From</dt>
        <dd>{[activity.device, activity.ipAddress].filter(Boolean).join(" · ") || "—"}</dd>
      </dl>
      {activity.changes.length === 0 ? <p className="calc-line">Nothing was saved.</p> : null}
      {activity.changes.map((change, index) => (
        <section key={`${change.table}-${change.recordId}-${index}`} className="activity-change">
          <h3>
            {`${change.operationLabel} ${change.tableLabel.toLowerCase()}`}
            {change.recordLabel ? <span>{change.recordLabel}</span> : null}
          </h3>
          {change.fields.length > 0 ? (
            <table className="record-table">
              <thead>
                <tr>
                  <th>Field</th>
                  <th>Before</th>
                  <th>After</th>
                </tr>
              </thead>
              <tbody>
                {change.fields.map((field) => (
                  <tr key={field.field}>
                    <td>{field.label}</td>
                    <td className="activity-value">{field.before ?? "—"}</td>
                    <td className="activity-value">{field.after ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
        </section>
      ))}
      {activity.skippedChanges > 0 ? <p className="calc-line">{`${activity.skippedChanges.toLocaleString()} more records changed in this request and are not listed.`}</p> : null}
      {activity.payload ? (
        <section className="activity-change">
          <h3>What was sent</h3>
          <pre className="activity-payload">{prettyJson(activity.payload)}</pre>
        </section>
      ) : null}
    </div>
  );
}

function prettyJson(text: string) {
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text;
  }
}
