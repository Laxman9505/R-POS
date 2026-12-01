import { useState } from "react";
import { Button, TextAreaField } from "../../components/form-items";
import { ConfirmDialog, Sheet, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { reactivatePlatformBusiness, suspendPlatformBusiness, type PlatformBusiness } from "../../services/platformApi";

const REASON_MAX = 500;

type StatusTarget = { id: string; name: string };

export function SuspendSheet({ business, onClose, onDone }: { business: StatusTarget | null; onClose: () => void; onDone: (business: PlatformBusiness) => void }) {
  const toast = useToast();
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!business) {
    return null;
  }

  const target = business;

  function close() {
    setReason("");
    setError("");
    onClose();
  }

  async function suspend() {
    if (reason.trim().length > REASON_MAX) {
      setError("Reason is too long.");
      return;
    }
    setBusy(true);
    try {
      const result = await suspendPlatformBusiness(target.id, reason.trim() || null);
      toast.success(`${target.name} is suspended.`);
      setReason("");
      setError("");
      onDone(result);
    } catch (failure) {
      toast.error(readApiError(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet
      open
      title={`Suspend ${target.name}`}
      description="Its staff are signed out and cannot sign in until it is reactivated. Nothing is deleted."
      onClose={close}
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Close
          </Button>
          <Button variant="primary" loading={busy} onClick={suspend}>
            Suspend
          </Button>
        </>
      }
    >
      <div className="form">
        <TextAreaField label="Reason" hint="Optional." value={reason} error={error} onChange={setReason} />
      </div>
    </Sheet>
  );
}

export function ReactivateDialog({ business, onClose, onDone }: { business: StatusTarget | null; onClose: () => void; onDone: (business: PlatformBusiness) => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function reactivate() {
    if (!business) {
      return;
    }
    setBusy(true);
    try {
      const result = await reactivatePlatformBusiness(business.id);
      toast.success(`${business.name} is active again.`);
      onDone(result);
    } catch (failure) {
      toast.error(readApiError(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ConfirmDialog
      open={Boolean(business)}
      title={business ? `Reactivate ${business.name}` : ""}
      message="Its staff can sign in again straight away."
      confirmLabel="Reactivate"
      busy={busy}
      onConfirm={reactivate}
      onClose={onClose}
    />
  );
}
