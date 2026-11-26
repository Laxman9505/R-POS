import { useEffect, useState } from "react";
import { CustomerSearch } from "../../components/catalogue/CustomerSearch";
import { Button, SelectField, TextField } from "../../components/form-items";
import type { PromotionFormData } from "../../services/formDataApi";
import type { PromotionTargetKind, PromotionTargetRole } from "../../services/promotionApi";
import { lineKey } from "../inventory/model";
import { SkuSearch } from "../products/bits";
import type { TargetDraft, TierDraft } from "./model";

const KIND_OPTIONS: { value: PromotionTargetKind; label: string }[] = [
  { value: "variant", label: "One SKU" },
  { value: "product", label: "A product (all its SKUs)" },
  { value: "category", label: "A category" },
  { value: "brand", label: "A brand" },
];

export function TargetPicker({
  title,
  role,
  targets,
  data,
  withQuantity = false,
  onChange,
}: {
  title: string;
  role: PromotionTargetRole;
  targets: TargetDraft[];
  data: PromotionFormData;
  withQuantity?: boolean;
  onChange: (targets: TargetDraft[]) => void;
}) {
  const [kind, setKind] = useState<PromotionTargetKind>("variant");
  const mine = targets.filter((target) => target.role === role);

  function add(targetId: string, name: string, detail: string) {
    if (!targetId || mine.some((target) => target.kind === kind && target.targetId === targetId)) {
      return;
    }
    onChange([...targets, { key: lineKey(), role, kind, targetId, name, detail, quantity: "1" }]);
  }

  function patch(key: string, values: Partial<TargetDraft>) {
    onChange(targets.map((target) => (target.key === key ? { ...target, ...values } : target)));
  }

  const lookup =
    kind === "category"
      ? data.categories.map((item) => ({ value: item.id, label: item.parentName ? `${item.parentName} › ${item.name}` : item.name }))
      : data.brands.map((item) => ({ value: item.id, label: item.name }));

  return (
    <div className="form">
      <p className="form-subhead">{title}</p>
      {mine.length > 0 ? (
        <ul className="target-list">
          {mine.map((target) => (
            <li key={target.key} className="line-card">
              <div className="line-card-head">
                <p>
                  <span className="cell-strong">{target.name}</span>
                  <span className="cell-sub">{target.detail}</span>
                </p>
                <button type="button" className="text-btn" onClick={() => onChange(targets.filter((entry) => entry.key !== target.key))}>
                  Remove
                </button>
              </div>
              {withQuantity ? (
                <TextField label="Quantity in each bundle" type="number" placeholder="1" value={target.quantity} onChange={(quantity) => patch(target.key, { quantity })} />
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      <div className="form-row align-end">
        <SelectField label="Add" value={kind} options={KIND_OPTIONS} onChange={(value) => setKind(value as PromotionTargetKind)} />
        {kind === "variant" || kind === "product" ? (
          <SkuSearch
            label={kind === "variant" ? "Find a SKU" : "Find a product"}
            onPick={(hit) => (kind === "variant" ? add(hit.id, hit.name, hit.sku) : add(hit.productId, hit.name, "Every SKU of this product"))}
          />
        ) : (
          <SelectField
            label={kind === "category" ? "Category" : "Brand"}
            value=""
            placeholder={kind === "category" ? "Choose a category" : "Choose a brand"}
            options={lookup}
            onChange={(id) => add(id, lookup.find((item) => item.value === id)?.label || "", kind === "category" ? "Category" : "Brand")}
          />
        )}
      </div>
    </div>
  );
}

export function CustomerPicker({ customers, error, onChange }: { customers: { id: string; name: string }[]; error?: string; onChange: (customers: { id: string; name: string }[]) => void }) {
  return (
    <div className="form">
      {customers.length > 0 ? (
        <ul className="target-list">
          {customers.map((customer) => (
            <li key={customer.id} className="line-card">
              <div className="line-card-head">
                <span className="cell-strong">{customer.name}</span>
                <button type="button" className="text-btn" onClick={() => onChange(customers.filter((entry) => entry.id !== customer.id))}>
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      <CustomerSearch
        error={error}
        onPick={(hit) => {
          if (!customers.some((customer) => customer.id === hit.id)) {
            onChange([...customers, { id: hit.id, name: hit.displayName }]);
          }
        }}
      />
    </div>
  );
}

export function TierEditor({ tiers, spend, error, onChange }: { tiers: TierDraft[]; spend: boolean; error?: string; onChange: (tiers: TierDraft[]) => void }) {
  return (
    <div className="form">
      <p className="form-subhead">{spend ? "Spend tiers" : "Quantity tiers"}</p>
      <p className="calc-line">Only the highest tier reached applies.</p>
      {error ? <p className="field-error">{error}</p> : null}
      {tiers.map((tier) => (
        <div className="form-row align-end" key={tier.key}>
          <TextField
            label={spend ? "Spend at least" : "Buy at least"}
            type="number"
            placeholder={spend ? "100" : "3"}
            value={tier.threshold}
            onChange={(threshold) => onChange(tiers.map((entry) => (entry.key === tier.key ? { ...entry, threshold } : entry)))}
          />
          <TextField
            label="Discount (%)"
            type="number"
            placeholder="10"
            value={tier.percent}
            onChange={(percent) => onChange(tiers.map((entry) => (entry.key === tier.key ? { ...entry, percent } : entry)))}
          />
          <div className="line-action">
            <button type="button" className="text-btn" onClick={() => onChange(tiers.filter((entry) => entry.key !== tier.key))}>
              Remove
            </button>
          </div>
        </div>
      ))}
      <Button variant="secondary" onClick={() => onChange([...tiers, { key: lineKey(), threshold: "", percent: "" }])}>
        Add tier
      </Button>
    </div>
  );
}
