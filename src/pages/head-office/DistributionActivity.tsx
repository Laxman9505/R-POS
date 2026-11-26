import { useCallback, useEffect, useState } from "react";
import { Pagination } from "../../components/catalogue/Pagination";
import { SelectField } from "../../components/form-items";
import { TableLoader } from "../../components/ui";
import { usePagedList } from "../../hooks/usePagedList";
import { listDistributionRuns, type DistributionRun } from "../../services/distributionApi";
import type { ListFilter } from "../../services/listApi";
import type { DistributionContext } from "./DistributionTab";
import { timeAgo } from "./distribution";

export function DistributionActivity({ context }: { context: DistributionContext }) {
  const [trigger, setTrigger] = useState("");
  const load = useCallback((filter: ListFilter) => listDistributionRuns({ ...filter, trigger }), [trigger]);
  const list = usePagedList<DistributionRun>(load, 20);
  const { reload } = list;
  const label = (options: { value: string; label: string }[], value: string) => options.find((option) => option.value === value)?.label || value;

  useEffect(() => {
    if (context.version > 0) {
      reload();
    }
  }, [context.version, reload]);

  return (
    <div className="dist-rules">
      <div className="matrix-tools">
        <SelectField
          label="How"
          value={trigger}
          options={[{ value: "", label: "All sends" }, ...context.formData.triggers]}
          onChange={(value) => {
            setTrigger(value);
            list.setPage(1);
          }}
        />
      </div>
      <div className={list.loading ? "table-wrap is-loading" : "table-wrap"}>
        <TableLoader loading={list.loading} />
        <table className="record-table">
          <thead>
            <tr>
              <th>When</th>
              <th>How</th>
              <th>What was sent</th>
              <th>Changes</th>
            </tr>
          </thead>
          <tbody>
            {list.result.data.length === 0 ? (
              <tr>
                <td className="empty-cell" colSpan={4}>
                  {trigger ? "No activity matches that filter." : "No activity yet. Every send to the locations shows here."}
                </td>
              </tr>
            ) : (
              list.result.data.map((run) => (
                <tr key={run.id}>
                  <td>
                    {timeAgo(run.startedAt)}
                    <span className="cell-sub">{new Date(run.startedAt).toLocaleString()}</span>
                  </td>
                  <td>
                    {label(context.formData.triggers, run.trigger)}
                    <span className="cell-sub">{run.startedByName ? `by ${run.startedByName}` : ""}</span>
                  </td>
                  <td>{run.summary}</td>
                  <td>
                    {run.updateCount}
                    <span className="cell-sub">{run.locationName || `${run.locationCount} ${run.locationCount === 1 ? "location" : "locations"}`}</span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <Pagination list={list} />
    </div>
  );
}
