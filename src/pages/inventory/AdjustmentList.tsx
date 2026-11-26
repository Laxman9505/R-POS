import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ListToolbar } from "../../components/catalogue/ListToolbar";
import { Pagination } from "../../components/catalogue/Pagination";
import { Button, SelectField } from "../../components/form-items";
import { TableLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { usePagedList } from "../../hooks/usePagedList";
import { getStockAdjustmentFormData, type StockAdjustmentFormData } from "../../services/formDataApi";
import type { ListFilter } from "../../services/listApi";
import { listStockAdjustments } from "../../services/stockApi";
import { quantityText, TYPE_LABEL } from "./model";
import { readWorkingLocation } from "../../helpers/workingLocation";

export function AdjustmentList() {
  const navigate = useNavigate();
  const toast = useToast();
  const [data, setData] = useState<StockAdjustmentFormData | null>(null);
  const [locationId, setLocationId] = useState(readWorkingLocation);
  const [type, setType] = useState("");
  const load = useCallback((filter: ListFilter) => listStockAdjustments({ ...filter, locationId, type }), [locationId, type]);
  const list = usePagedList(load);

  useEffect(() => {
    getStockAdjustmentFormData()
      .then(setData)
      .catch((error) => toast.error(readApiError(error)));
  }, [toast]);

  const filtered = Boolean(list.search || locationId || type);

  return (
    <>
      <ListToolbar
        value={list.search}
        placeholder="Search by number, SKU or product"
        onChange={list.setSearch}
        action={
          <Button icon="add" variant="primary" onClick={() => navigate("/inventory/adjustments/new")}>
            New adjustment
          </Button>
        }
      />
      <div className="filter-row">
        <SelectField
          label="Location"
          value={locationId}
          options={[
            { value: "", label: "All locations" },
            ...(data?.locations || []).map((location) => ({
              value: location.id,
              label: location.name,
            })),
          ]}
          onChange={(value) => {
            setLocationId(value);
            list.setPage(1);
          }}
        />
        <SelectField
          label="Type"
          value={type}
          options={[{ value: "", label: "All types" }, ...(data?.types || [])]}
          onChange={(value) => {
            setType(value);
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
                <th>Number</th>
                <th>Date</th>
                <th>Location</th>
                <th>Type</th>
                <th>Reason</th>
                <th>Items</th>
                <th>By</th>
              </tr>
            </thead>
            <tbody>
              {list.result.data.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={7}>
                    {!list.ready ? "Loading stock adjustments" : filtered ? "No stock adjustments match that search." : "No stock adjustments yet."}
                  </td>
                </tr>
              ) : (
                list.result.data.map((record) => (
                  <tr key={record.id} className="row-link" onClick={() => navigate(`/inventory/adjustments/${record.id}`)}>
                    <td>
                      <span className="cell-strong">{record.number}</span>
                      {record.reversedByNumber ? <span className="cell-sub">Reversed by {record.reversedByNumber}</span> : null}
                      {record.reversesNumber ? <span className="cell-sub">Reverses {record.reversesNumber}</span> : null}
                    </td>
                    <td>{new Date(record.createdAt).toLocaleString()}</td>
                    <td>{record.locationName}</td>
                    <td>{TYPE_LABEL[record.type]}</td>
                    <td>{record.reasonLabel}</td>
                    <td>
                      {record.lineCount}
                      <span className="cell-sub">
                        {quantityText(record.totalQuantity)} {record.totalQuantity === 1 ? "unit" : "units"}
                      </span>
                    </td>
                    <td>{record.createdByName || "—"}</td>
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
