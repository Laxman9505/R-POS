import { useEffect, useState, type FormEvent } from "react";
import { Button, SelectField, TextField } from "../../components/form-items";
import type { ProductFormData } from "../../services/formDataApi";
import type { ProductBulkAction, ProductBulkRequest, ProductBulkResult } from "../../services/productApi";

export type BulkValues = Pick<ProductBulkRequest, "status" | "categoryId" | "brandId" | "taxClassId" | "tag" | "value">;

export const BULK_ACTIONS: { id: ProductBulkAction; label: string; title: string; danger?: boolean; divided?: boolean }[] = [
  { id: "status", label: "Change status", title: "Change status" },
  { id: "category", label: "Move to a category", title: "Move to a category" },
  { id: "brand", label: "Change brand", title: "Change brand" },
  { id: "tax_class", label: "Change tax class", title: "Change tax class" },
  { id: "add_tag", label: "Add a tag", title: "Add a tag", divided: true },
  { id: "remove_tag", label: "Remove a tag", title: "Remove a tag" },
  { id: "sell_online", label: "Sell online on or off", title: "Sell online", divided: true },
  { id: "sell_in_store", label: "Sell in store on or off", title: "Sell in store" },
  { id: "sku_active", label: "Activate or deactivate SKUs", title: "SKUs active" },
  { id: "delete", label: "Delete products", title: "Delete products", danger: true, divided: true },
];

const ON_OFF = [
  { value: "true", label: "On" },
  { value: "false", label: "Off" },
];

type ProductBulkDialogProps = {
  action: ProductBulkAction | null;
  count: number;
  data: ProductFormData;
  busy: boolean;
  result: ProductBulkResult | null;
  onConfirm: (values: BulkValues) => void;
  onClose: () => void;
};

export function ProductBulkDialog({ action, count, data, busy, result, onConfirm, onClose }: ProductBulkDialogProps) {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setValue(action === "sell_online" || action === "sell_in_store" || action === "sku_active" ? "true" : "");
    setError("");
  }, [action]);

  useEffect(() => {
    if (!action) {
      return;
    }

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !busy) {
        onClose();
      }
    }

    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [action, busy, onClose]);

  if (!action) {
    return null;
  }

  const meta = BULK_ACTIONS.find((item) => item.id === action)!;
  const products = `${count.toLocaleString()} ${count === 1 ? "product" : "products"}`;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (result || !action) {
      onClose();
      return;
    }

    const missing: Partial<Record<ProductBulkAction, string>> = {
      status: "Choose a status.",
      category: "Choose a category.",
      tax_class: "Choose a tax class.",
      add_tag: "Enter a tag.",
      remove_tag: "Choose a tag.",
    };
    if (missing[action] && !value.trim()) {
      setError(missing[action]!);
      return;
    }

    switch (action) {
      case "status":
        onConfirm({ status: value });
        break;
      case "category":
        onConfirm({ categoryId: value });
        break;
      case "brand":
        onConfirm({ brandId: value || null });
        break;
      case "tax_class":
        onConfirm({ taxClassId: value });
        break;
      case "add_tag":
      case "remove_tag":
        onConfirm({ tag: value.trim() });
        break;
      case "sell_online":
      case "sell_in_store":
      case "sku_active":
        onConfirm({ value: value === "true" });
        break;
      default:
        onConfirm({});
    }
  }

  function field() {
    switch (action) {
      case "status":
        return <SelectField label="New status" value={value} error={error} options={[{ value: "", label: "Choose a status" }, ...data.options.statuses]} onChange={setValue} />;
      case "category":
        return (
          <SelectField
            label="New category"
            value={value}
            error={error}
            options={[
              { value: "", label: "Choose a category" },
              ...data.categories.map((item) => ({ value: item.id, label: item.parentName ? `${item.parentName} / ${item.name}` : item.name })),
            ]}
            onChange={setValue}
          />
        );
      case "brand":
        return <SelectField label="New brand" value={value} options={[{ value: "", label: "No brand" }, ...data.brands.map((item) => ({ value: item.id, label: item.name }))]} onChange={setValue} />;
      case "tax_class":
        return (
          <SelectField
            label="New tax class"
            value={value}
            error={error}
            hint="Every SKU of each product changes. Selling prices stay as they are."
            options={[{ value: "", label: "Choose a tax class" }, ...data.taxClasses.map((item) => ({ value: item.id, label: item.name }))]}
            onChange={setValue}
          />
        );
      case "add_tag":
        return <TextField label="Tag" value={value} error={error} maxLength={100} placeholder="For example Summer range" hint="A new tag is created if it does not exist yet." onChange={setValue} />;
      case "remove_tag":
        return <SelectField label="Tag" value={value} error={error} options={[{ value: "", label: "Choose a tag" }, ...data.tags.map((item) => ({ value: item.name, label: item.name }))]} onChange={setValue} />;
      case "sell_online":
      case "sell_in_store":
      case "sku_active":
        return <SelectField label={meta.title} value={value} options={ON_OFF} hint="Applies to every SKU of each product." onChange={setValue} />;
      default:
        return null;
    }
  }

  return (
    <div className="dialog-root">
      <button className="dialog-shade" type="button" aria-label="Close" onClick={busy ? undefined : onClose} />
      <form className="dialog dialog-wide" role="dialog" aria-modal="true" aria-labelledby="bulk-dialog-title" onSubmit={submit}>
        <h2 id="bulk-dialog-title">{meta.title}</h2>
        {result ? (
          <>
            <p>{result.message}</p>
            {result.problems.length > 0 ? (
              <ul className="bulk-problems">
                {result.problems.map((problem) => (
                  <li key={problem.productId}>
                    <strong>{problem.name}</strong>
                    <span>{problem.message}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </>
        ) : (
          <>
            <p>
              {action === "delete"
                ? `Delete ${products}? Any that cannot be deleted, for example ones with stock history or more than one SKU, are kept and listed with the reason.`
                : `This changes ${products}.`}
            </p>
            <div className="form dialog-form">{field()}</div>
          </>
        )}
        <div className="dialog-actions">
          {result ? (
            <Button variant="primary" type="submit">
              Done
            </Button>
          ) : (
            <>
              <Button variant="secondary" disabled={busy} onClick={onClose}>
                Cancel
              </Button>
              <Button variant="primary" type="submit" loading={busy}>
                {action === "delete" ? "Delete" : "Apply"}
              </Button>
            </>
          )}
        </div>
      </form>
    </div>
  );
}
