import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ListToolbar } from "../../components/catalogue/ListToolbar";
import { Pagination } from "../../components/catalogue/Pagination";
import { SelectField } from "../../components/form-items";
import { TableLoader } from "../../components/ui";
import { usePagedList } from "../../hooks/usePagedList";
import type { LocationOption } from "../../services/formDataApi";
import { listLabelJobs } from "../../services/labelApi";
import type { ListFilter } from "../../services/listApi";
import { LABELS } from "./model";
import { readWorkingLocation } from "../../helpers/workingLocation";

export function LabelHistory({ locations }: { locations: LocationOption[] }) {
  const navigate = useNavigate();
  const [locationId, setLocationId] = useState(readWorkingLocation);
  const load = useCallback((filter: ListFilter) => listLabelJobs({ ...filter, locationId }), [locationId]);
  const list = usePagedList(load);

  return (
    <>
      <ListToolbar value={list.search} placeholder="Search job number, document or SKU" onChange={list.setSearch} />
      <div className="filter-row">
        <SelectField
          label="Store"
          value={locationId}
          options={[{ value: "", label: "All stores" }, ...locations.map((location) => ({ value: location.id, label: location.name }))]}
          onChange={(value) => {
            setLocationId(value);
            list.setPage(1);
          }}
        />
      </div>
      <div className="list-sheet">
        <div className={list.loading ? "table-wrap is-loading" : "table-wrap"}>
          <TableLoader loading={list.loading} />
          <table className="record-table">
            <thead>
              <tr>
                <th>Job</th>
                <th>Template</th>
                <th>Items / labels</th>
                <th>Store and printer</th>
                <th>From</th>
                <th aria-label="Action" />
              </tr>
            </thead>
            <tbody>
              {list.result.data.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={6}>
                    {!list.ready ? "Loading print history" : list.search || locationId ? "No label jobs match." : "No labels printed yet."}
                  </td>
                </tr>
              ) : (
                list.result.data.map((job) => (
                  <tr key={job.id}>
                    <td>
                      <span className="cell-strong">{job.number}</span>
                      <span className="cell-sub">{`${new Date(job.createdAt).toLocaleString()}${job.createdByName ? ` · ${job.createdByName}` : ""}`}</span>
                    </td>
                    <td>
                      {job.templateLabel}
                      <span className="cell-sub">{job.sizeLabel}</span>
                    </td>
                    <td>{`${job.itemCount} items · ${job.labelCount} labels`}</td>
                    <td>
                      {job.locationName}
                      <span className="cell-sub">{job.printerName || "Print dialog"}</span>
                    </td>
                    <td>
                      {job.sourceLabel}
                      {job.sourceNumber ? <span className="cell-sub">{job.sourceNumber}</span> : null}
                    </td>
                    <td>
                      <button type="button" className="text-btn" onClick={() => navigate(`${LABELS}?reprint=${job.id}`)}>
                        Reprint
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
    </>
  );
}
