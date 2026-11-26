import { useCallback, useState } from "react";
import { Pagination } from "../../components/catalogue/Pagination";
import { RowActions } from "../../components/catalogue/RowActions";
import { Button, SelectField, TextField } from "../../components/form-items";
import { ConfirmDialog, Sheet, TableLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { usePagedList } from "../../hooks/usePagedList";
import type { ProductFormData } from "../../services/formDataApi";
import { listVariantBatches, type VariantBatch } from "../../services/variantBatchApi";
import { createVariantSerial, deleteVariantSerial, listVariantSerials, updateVariantSerial, type VariantSerial, type VariantSerialSave } from "../../services/variantSerialApi";
import { stopEnterSubmit } from "./bits";
import { IndustryFields } from "./IndustryFields";
import { buildIndustryData, industryDraftFromRecord, type IndustryDraft } from "./model";
import { readWorkingLocation } from "../../helpers/workingLocation";

type SerialListProps = {
  productId: string;
  variantId: string;
  data: ProductFormData;
};

type SerialDraft = {
  id?: string;
  serialNumber: string;
  status: string;
  locationId: string;
  binCode: string;
  batchId: string;
  rfidEpc: string;
  costExTax: string;
  receivedAt: string;
  soldAt: string;
  industry: IndustryDraft;
};

const LOCKED_STATUSES = ["sold", "rented"];

function emptySerial(): SerialDraft {
  return {
    serialNumber: "",
    status: "in_stock",
    locationId: "",
    binCode: "",
    batchId: "",
    rfidEpc: "",
    costExTax: "",
    receivedAt: new Date().toISOString().slice(0, 10),
    soldAt: "",
    industry: {},
  };
}

function draftFromSerial(serial: VariantSerial): SerialDraft {
  return {
    id: serial.id,
    serialNumber: serial.serialNumber,
    status: serial.status,
    locationId: serial.locationId || "",
    binCode: serial.binCode || "",
    batchId: serial.batchId || "",
    rfidEpc: serial.rfidEpc || "",
    costExTax: serial.costExTax == null ? "" : String(serial.costExTax),
    receivedAt: serial.receivedAt ? serial.receivedAt.slice(0, 10) : "",
    soldAt: serial.soldAt ? serial.soldAt.slice(0, 10) : "",
    industry: industryDraftFromRecord(serial.industryData),
  };
}

export function SerialList({ productId, variantId, data }: SerialListProps) {
  const toast = useToast();
  const [status, setStatus] = useState("");
  const [locationId, setLocationId] = useState(readWorkingLocation);
  const load = useCallback(
    (filter: Parameters<typeof listVariantSerials>[2]) => listVariantSerials(productId, variantId, { ...filter, status, locationId }),
    [locationId, productId, status, variantId],
  );
  const list = usePagedList(load);
  const [draft, setDraft] = useState<SerialDraft | null>(null);
  const [batches, setBatches] = useState<VariantBatch[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState<VariantSerial | null>(null);
  const [deleting, setDeleting] = useState(false);
  const statuses = data.options.serialStatuses;

  function open(next: SerialDraft) {
    setErrors({});
    setDraft(next);
    listVariantBatches(productId, variantId, { page: 1, pageSize: 100, searchKeywords: "", sort: "" })
      .then((result) => setBatches(result.data))
      .catch(() => setBatches([]));
  }

  function set<K extends keyof SerialDraft>(key: K, value: SerialDraft[K]) {
    setDraft((current) => (current ? { ...current, [key]: value } : current));
  }

  async function save() {
    if (!draft) {
      return;
    }
    const next: Record<string, string> = {};
    const serialNumber = draft.serialNumber.trim();
    if (!serialNumber) {
      next.serialNumber = "Serial number is required.";
    } else if (serialNumber.length > 100) {
      next.serialNumber = "Serial number is too long.";
    }
    if (draft.rfidEpc.trim().length > 64) {
      next.rfidEpc = "The RFID tag is too long.";
    }
    const cost = draft.costExTax.trim() ? Number(draft.costExTax) : null;
    if (cost != null && (Number.isNaN(cost) || cost < 0)) {
      next.costExTax = "Serial cost cannot be negative.";
    }
    if (draft.receivedAt && draft.soldAt && draft.soldAt < draft.receivedAt) {
      next.soldAt = "The sold date is before the received date.";
    }
    const industryData = buildIndustryData(draft.industry, data.industryFields, "serial", next, "industry");
    setErrors(next);
    if (Object.keys(next).length > 0) {
      return;
    }

    const request: VariantSerialSave = {
      serialNumber,
      status: draft.status,
      locationId: draft.locationId || null,
      binCode: draft.binCode.trim() || null,
      batchId: draft.batchId || null,
      rfidEpc: draft.rfidEpc.trim() || null,
      costExTax: cost,
      receivedAt: draft.receivedAt || null,
      soldAt: draft.soldAt || null,
      industryData,
    };
    setSaving(true);
    try {
      if (draft.id) {
        await updateVariantSerial(productId, variantId, draft.id, request);
        toast.success("Serial number updated.");
      } else {
        await createVariantSerial(productId, variantId, request);
        toast.success("Serial number saved.");
      }
      setDraft(null);
      list.reload();
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!removing) {
      return;
    }
    setDeleting(true);
    try {
      await deleteVariantSerial(productId, variantId, removing.id);
      toast.success("Serial number deleted.");
      setRemoving(null);
      if (list.result.data.length === 1 && list.page > 1) {
        list.setPage(list.page - 1);
      } else {
        list.reload();
      }
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="form" onKeyDown={stopEnterSubmit}>
      <div className="filter-row">
        <TextField label="Search" placeholder="Serial number or RFID" value={list.search} onChange={list.setSearch} />
        <SelectField
          label="Status"
          value={status}
          options={[{ value: "", label: "All statuses" }, ...statuses]}
          onChange={(value) => {
            setStatus(value);
            list.setPage(1);
          }}
        />
        <SelectField
          label="Location"
          value={locationId}
          options={[{ value: "", label: "All locations" }, ...data.locations.map((item) => ({ value: item.id, label: item.name }))]}
          onChange={(value) => {
            setLocationId(value);
            list.setPage(1);
          }}
        />
        <div className="line-action">
          <Button variant="secondary" onClick={() => open(emptySerial())}>
            Add serial number
          </Button>
        </div>
      </div>
      <div className={list.loading ? "table-wrap is-loading" : "table-wrap"}>
        <TableLoader loading={list.loading} />
        <table className="record-table">
          <thead>
            <tr>
              <th>Serial number</th>
              <th>Status</th>
              <th>Location</th>
              <th>Batch</th>
              <th>RFID</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {list.result.data.length === 0 ? (
              <tr>
                <td className="empty-cell" colSpan={6}>
                  {list.search ? "No serial numbers match that search." : list.ready ? "No serial numbers yet." : "Loading serial numbers."}
                </td>
              </tr>
            ) : (
              list.result.data.map((serial) => (
                <tr key={serial.id}>
                  <td>{serial.serialNumber}</td>
                  <td>
                    <span className={LOCKED_STATUSES.includes(serial.status) ? "pill pill-warn" : "pill"}>
                      {statuses.find((item) => item.value === serial.status)?.label || serial.status}
                    </span>
                  </td>
                  <td>{serial.locationName || "—"}</td>
                  <td>{serial.lotCode || "—"}</td>
                  <td className="clip">{serial.rfidEpc || "—"}</td>
                  <td>
                    <RowActions onEdit={() => open(draftFromSerial(serial))} onDelete={LOCKED_STATUSES.includes(serial.status) ? undefined : () => setRemoving(serial)} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <Pagination list={list} />
      <Sheet
        open={Boolean(draft)}
        wide
        title={draft?.id ? "Edit serial number" : "Add serial number"}
        description="One physical piece, with its own location, batch and details."
        onClose={() => setDraft(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDraft(null)} disabled={saving}>
              Cancel
            </Button>
            <Button variant="primary" onClick={save} loading={saving}>
              Save
            </Button>
          </>
        }
      >
        {draft ? (
          <div className="form" onKeyDown={stopEnterSubmit}>
            <div className="form-row">
              <TextField
                label="Serial number or IMEI"
                placeholder="SN-0001"
                value={draft.serialNumber}
                maxLength={100}
                autoFocus
                error={errors.serialNumber}
                onChange={(value) => set("serialNumber", value)}
              />
              <SelectField label="Status" value={draft.status} options={statuses} onChange={(value) => set("status", value)} />
            </div>
            <div className="form-row">
              <SelectField
                label="Location"
                value={draft.locationId}
                options={[{ value: "", label: "Not set" }, ...data.locations.map((item) => ({ value: item.id, label: item.name }))]}
                onChange={(value) => set("locationId", value)}
              />
              <TextField label="Bin" placeholder="A-01" value={draft.binCode} maxLength={40} onChange={(value) => set("binCode", value)} />
            </div>
            <div className="form-row">
              <SelectField
                label="Batch"
                value={draft.batchId}
                options={[{ value: "", label: "No batch" }, ...batches.map((item) => ({ value: item.id, label: item.lotCode }))]}
                onChange={(value) => set("batchId", value)}
              />
              <TextField label="RFID tag (EPC)" placeholder="E280…" value={draft.rfidEpc} maxLength={64} error={errors.rfidEpc} onChange={(value) => set("rfidEpc", value)} />
            </div>
            <div className="form-row">
              <TextField
                label="Cost excluding tax"
                placeholder="0.00"
                type="number"
                tip="The actual cost of this piece."
                value={draft.costExTax}
                error={errors.costExTax}
                onChange={(value) => set("costExTax", value)}
              />
              <TextField label="Received" type="date" value={draft.receivedAt} onChange={(value) => set("receivedAt", value)} />
            </div>
            <TextField label="Sold" type="date" value={draft.soldAt} error={errors.soldAt} onChange={(value) => set("soldAt", value)} />
            <p className="form-section">Piece details</p>
            <IndustryFields
              fields={data.industryFields}
              industryName={data.industry?.name}
              level="serial"
              values={draft.industry}
              error={errors.industry}
              emptyText="No piece-level industry fields are set up."
              onChange={(industry) => set("industry", industry)}
            />
          </div>
        ) : null}
      </Sheet>
      <ConfirmDialog
        open={Boolean(removing)}
        title="Delete serial number"
        message={removing ? `Delete serial number ${removing.serialNumber}?` : ""}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={remove}
        onClose={() => setRemoving(null)}
      />
    </div>
  );
}
