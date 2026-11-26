import { useEffect, useState, type FormEvent } from "react";
import { Button, TextAreaField, TextField } from "../../components/form-items";
import { useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { usePermissions } from "../../hooks/usePermissions";
import type { ProductFormData } from "../../services/formDataApi";
import { suggestProduct } from "../../services/productApi";
import { AI_PROMPT_MAX, aiPromptErrors, quickFromSuggestion, type QuickAddAi } from "./model";

const BRAND_CODES = ["brand.manage"];

type AddWithAiDialogProps = {
  open: boolean;
  data: ProductFormData;
  onClose: () => void;
  onFilled: (ai: QuickAddAi) => void;
};

export function AddWithAiDialog({ open, data, onClose, onFilled }: AddWithAiDialogProps) {
  const toast = useToast();
  const permissions = usePermissions();
  const [prompt, setPrompt] = useState("");
  const [barcode, setBarcode] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) {
      setPrompt("");
      setBarcode("");
      setErrors({});
      return;
    }

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !busy) {
        onClose();
      }
    }

    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, busy, onClose]);

  if (!open) {
    return null;
  }

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    const found = aiPromptErrors(prompt, barcode);
    setErrors(found);
    const first = Object.values(found)[0];
    if (first) {
      toast.error(first);
      return;
    }
    setBusy(true);
    try {
      const suggestion = await suggestProduct({ name: prompt.trim(), barcode: barcode.trim() || null });
      onFilled(quickFromSuggestion(prompt, barcode, suggestion, data, permissions.canAny(BRAND_CODES)));
    } catch (error) {
      const message = readApiError(error);
      setErrors({ prompt: message });
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="dialog-root">
      <button className="dialog-shade" type="button" aria-label="Close" onClick={busy ? undefined : onClose} />
      <form className="dialog dialog-wide" role="dialog" aria-modal="true" aria-labelledby="ai-dialog-title" onSubmit={submit}>
        <h2 id="ai-dialog-title">Add with AI</h2>
        <p>Type the product as it reads on the pack. We fill the category, brand, tax, unit and pack size from your own lists. You add the price.</p>
        <div className="form dialog-form">
          <TextAreaField
            label="Product"
            rows={3}
            maxLength={AI_PROMPT_MAX}
            placeholder="For example Penfolds Bin 389 Cabernet Shiraz 750ml"
            value={prompt}
            error={errors.prompt}
            onChange={setPrompt}
          />
          <TextField label="Barcode" maxLength={100} placeholder="Optional. Scan or type" value={barcode} error={errors.barcode} onChange={setBarcode} />
        </div>
        <div className="dialog-actions">
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button icon="ai" variant="primary" type="submit" loading={busy}>
            {busy ? "Filling…" : "Fill with AI"}
          </Button>
        </div>
      </form>
    </div>
  );
}
