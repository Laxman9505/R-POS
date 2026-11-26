import { useCallback, useState } from "react";
import { Pagination } from "../../components/catalogue/Pagination";
import { RowActions } from "../../components/catalogue/RowActions";
import { Button, SelectField, TextAreaField, TextField } from "../../components/form-items";
import { ConfirmDialog, Sheet, TableLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { usePagedList } from "../../hooks/usePagedList";
import type { ProductFormData } from "../../services/formDataApi";
import { stopEnterSubmit } from "./bits";
import { createVariantBatch, deleteVariantBatch, listVariantBatches, updateVariantBatch, type VariantBatch, type VariantBatchSave } from "../../services/variantBatchApi";

type BatchListProps = {
  productId: string;
  variantId: string;
  data: ProductFormData;
};

type BatchDraft = {
  id?: string;
  lotCode: string;
  dateType: string;
  expiryDate: string;
  receivedOn: string;
  supplierId: string;
  notes: string;
};

const BLOCKING_DATE_TYPES = ["use_by", "expiry"];

function today() {
  return new Date().toISOString().slice(0, 10);
}

function emptyBatch(): BatchDraft {
  return { lotCode: "", dateType: "best_before", expiryDate: "", receivedOn: today(), supplierId: "", notes: "" };
}

function draftFromBatch(batch: VariantBatch): BatchDraft {
  return {
    id: batch.id,
    lotCode: batch.lotCode,
    dateType: batch.dateType,
    expiryDate: batch.expiryDate ? batch.expiryDate.slice(0, 10) : "",
    receivedOn: batch.receivedOn.slice(0, 10),
    supplierId: batch.supplierId || "",
    notes: batch.notes || "",
  };
}

function expiryText(batch: VariantBatch) {
  if (batch.daysToExpiry == null) {
    return "No date";
  }
  if (batch.daysToExpiry < 0) {
    return `Expired ${-batch.daysToExpiry} days ago`;
  }
  if (batch.daysToExpiry === 0) {
    return "Expires today";
  }
  return `${batch.daysToExpiry} days left`;
}

export function BatchList({ productId, variantId, data }: BatchListProps) {
  const toast = useToast();
  const [expired, setExpired] = useState("");
  const load = useCallback(
    (filter: Parameters<typeof listVariantBatches>[2]) => listVariantBatches(productId, variantId, { ...filter, isExpired: expired }),
    [expired, productId, variantId],
  );
  const list = usePagedList(load);
  const [draft, setDraft] = useState<BatchDraft | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState<VariantBatch | null>(null);
  const [deleting, setDeleting] = useState(false);
  const dateTypes = data.options.batchDateTypes;

  function set<K extends keyof BatchDraft>(key: K, value: BatchDraft[K]) {
    setDraft((current) => (current ? { ...current, [key]: value } : current));
  }

  async function save() {
    if (!draft) {
      return;
    }
    const next: Record<string, string> = {};
    const lotCode = draft.lotCode.trim();
    if (!lotCode) {
      next.lotCode = "Batch or lot number is required.";
    } else if (lotCode.length > 60) {
      next.lotCode = "Batch or lot number is too long.";
    }
    if (BLOCKING_DATE_TYPES.includes(draft.dateType) && !draft.expiryDate) {
      next.expiryDate = "Enter the date for a use-by or expiry batch.";
    }
    if (!draft.receivedOn) {
      next.receivedOn = "Enter the date this batch was received.";
    }
    if (draft.notes.trim().length > 500) {
      next.notes = "Batch notes are too long.";
    }
    setErrors(next);
    if (Object.keys(next).length > 0) {
      return;
    }

    const request: VariantBatchSave = {
      lotCode,
      dateType: draft.dateType,
      expiryDate: draft.expiryDate || null,
      receivedOn: draft.receivedOn,
      supplierId: draft.supplierId || null,
      notes: draft.notes.trim() || null,
    };
    setSaving(true);
    try {
      if (draft.id) {
        await updateVariantBatch(productId, variantId, draft.id, request);
        toast.success("Batch updated.");
      } else {
        await createVariantBatch(productId, variantId, request);
        toast.success("Batch saved.");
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
      await deleteVariantBatch(productId, variantId, removing.id);
      toast.success("Batch deleted.");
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
        <SelectField
          label="Show"
          value={expired}
          options={[
            { value: "", label: "All batches" },
            { value: "false", label: "In date" },
            { value: "true", label: "Expired" },
          ]}
          onChange={(value) => {
            setExpired(value);
            list.setPage(1);
          }}
        />
        <div className="line-action">
          <Button
            variant="secondary"
            onClick={() => {
              setErrors({});
              setDraft(emptyBatch());
            }}
          >
            Add batch
          </Button>
        </div>
      </div>
      <div className={list.loading ? "table-wrap is-loading" : "table-wrap"}>
        <TableLoader loading={list.loading} />
        <table className="record-table">
          <thead>
            <tr>
              <th>Batch</th>
              <th>Date type</th>
              <th>Expiry</th>
              <th>Received</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {list.result.data.length === 0 ? (
              <tr>
                <td className="empty-cell" colSpan={6}>
                  {list.ready ? "No batches yet." : "Loading batches."}
                </td>
              </tr>
            ) : (
              list.result.data.map((batch) => (
                <tr key={batch.id}>
                  <td>{batch.lotCode}</td>
                  <td>{dateTypes.find((item) => item.value === batch.dateType)?.label || batch.dateType}</td>
                  <td>
                    {batch.expiryDate ? batch.expiryDate.slice(0, 10) : "—"}
                    <span className="calc-line"> {expiryText(batch)}</span>
                  </td>
                  <td>{batch.receivedOn.slice(0, 10)}</td>
                  <td>
                    {batch.isRecalled ? (
                      <span className="pill pill-bad">Recalled</span>
                    ) : batch.blocksSale ? (
                      <span className="pill pill-bad">Blocked</span>
                    ) : (
                      <span className="pill">Sellable</span>
                    )}
                  </td>
                  <td>
                    <RowActions
                      onEdit={() => {
                        setErrors({});
                        setDraft(draftFromBatch(batch));
                      }}
                      onDelete={() => setRemoving(batch)}
                    />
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
        title={draft?.id ? "Edit batch" : "Add batch"}
        description="Use by and expiry batches stop selling once the date passes."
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
            <TextField
              label="Batch or lot number"
              placeholder="LOT-1042"
              value={draft.lotCode}
              maxLength={60}
              autoFocus
              error={errors.lotCode}
              onChange={(value) => set("lotCode", value)}
            />
            <div className="form-row">
              <SelectField label="Date type" value={draft.dateType} options={dateTypes} onChange={(value) => set("dateType", value)} />
              <TextField label="Date" type="date" value={draft.expiryDate} error={errors.expiryDate} onChange={(value) => set("expiryDate", value)} />
            </div>
            <div className="form-row">
              <TextField label="Received on" type="date" value={draft.receivedOn} error={errors.receivedOn} onChange={(value) => set("receivedOn", value)} />
              <SelectField
                label="Supplier"
                value={draft.supplierId}
                options={[{ value: "", label: "Not set" }, ...data.suppliers.map((item) => ({ value: item.id, label: item.name }))]}
                onChange={(value) => set("supplierId", value)}
              />
            </div>
            <p className="calc-line">A batch is marked Recalled while an active recall in Inventory › Recalls covers it.</p>
            <TextAreaField label="Notes" placeholder="Batch notes" value={draft.notes} maxLength={500} error={errors.notes} onChange={(value) => set("notes", value)} />
          </div>
        ) : null}
      </Sheet>
      <ConfirmDialog
        open={Boolean(removing)}
        title="Delete batch"
        message={removing ? `Delete batch ${removing.lotCode}? This stays blocked while serial numbers belong to it.` : ""}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={remove}
        onClose={() => setRemoving(null)}
      />
    </div>
  );
}
