import { useEffect, useRef, useState } from "react";
import { AreaSelect } from "../../components/catalogue/AreaSelect";
import { Button, CheckboxField, SelectField, TextField } from "../../components/form-items";
import { Sheet, useToast } from "../../components/ui";
import { FEATURE_MAP } from "../../constants/featureMap";
import { readApiError } from "../../helpers/apiError";
import { useFeatureAccess } from "../../hooks/useFeatureAccess";
import { usePermissions } from "../../hooks/usePermissions";
import type { ProductFormData } from "../../services/formDataApi";
import { quickAddProduct, type ProductQuickAddResult } from "../../services/productApi";
import { stopEnterSubmit, TaxedPriceField } from "./bits";
import { IndustryFields } from "./IndustryFields";
import {
  buildQuickAdd,
  requiredIndustryFields,
  emptyQuickAdd,
  moneyText,
  NEW_BRAND,
  PACK,
  quickAddField,
  quickAiHint,
  quickAiSummary,
  quickMargin,
  unitById,
  unitChoices,
  WEIGHT,
  type QuickAddAi,
  type QuickAddExtras,
  type QuickAddForm,
} from "./model";

const STOCK_CODES = ["inventory.manage"];
const BRAND_CODES = ["brand.manage"];

type QuickAddSheetProps = {
  open: boolean;
  data: ProductFormData;
  ai?: QuickAddAi | null;
  onClose: () => void;
  onSaved: (result: ProductQuickAddResult, newBrand: boolean) => void;
  onContinue: (form: QuickAddForm, extras: QuickAddExtras | null) => void;
};

export function QuickAddSheet({ open, data, ai = null, onClose, onSaved, onContinue }: QuickAddSheetProps) {
  const toast = useToast();
  const access = useFeatureAccess();
  const permissions = usePermissions();
  const requiredFields = requiredIndustryFields(data.industryFields);
  const [form, setForm] = useState<QuickAddForm>(() => emptyQuickAdd(data));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [round, setRound] = useState(0);
  const [aiFill, setAiFill] = useState<QuickAddAi | null>(null);
  const filled = useRef(false);
  const canStock = permissions.canAny(STOCK_CODES);
  const canAddBrand = permissions.canAny(BRAND_CODES);
  const fields = FEATURE_MAP.products.fields;
  const sections = FEATURE_MAP.products.sections;
  const selling = unitById(data.units, form.sellingUnitId);
  const weighed = selling?.kind === WEIGHT;
  const showPlu = access.can(fields.plu) && weighed;
  const showNetContent = access.can(sections["unit-pricing"]) && !weighed;
  const showBatch = access.can(fields.trackBatches);
  const margin = quickMargin(form, data);
  const unitSymbol = selling?.symbol || "units";
  const aiSummary = aiFill ? quickAiSummary(aiFill) : null;
  const hint = (key: keyof QuickAddForm) => quickAiHint(aiFill, form, key);

  useEffect(() => {
    if (open && !filled.current && data.taxClasses.length > 0) {
      filled.current = true;
      setForm(ai ? ai.form : emptyQuickAdd(data));
      setAiFill(ai);
    }
    if (!open) {
      filled.current = false;
    }
  }, [ai, data, open]);

  function set<K extends keyof QuickAddForm>(key: K, value: QuickAddForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    if (errors[key]) {
      setErrors((current) => {
        const next = { ...current };
        delete next[key];
        return next;
      });
    }
  }

  function undoAi() {
    if (!aiFill) {
      return;
    }
    setForm({ ...emptyQuickAdd(data), name: aiFill.form.name, barcode: aiFill.form.barcode });
    setAiFill(null);
    setErrors({});
    setRound((value) => value + 1);
  }

  function close() {
    setErrors({});
    onClose();
  }

  async function save(another: boolean) {
    const built = buildQuickAdd(form, data.industryFields);
    setErrors(built.errors);
    const first = Object.values(built.errors)[0];
    if (first) {
      toast.error(first);
      return;
    }
    setSaving(true);
    try {
      const result = await quickAddProduct(built.request);
      toast.success(
        result.adjustmentNumber ? `${result.name} saved as ${result.sku}, with opening stock on ${result.adjustmentNumber}.` : `${result.name} saved as ${result.sku}.`,
      );
      onSaved(result, form.brandId === NEW_BRAND);
      setErrors({});
      if (another) {
        setForm((current) => emptyQuickAdd(data, current));
        setAiFill(null);
        setRound((value) => value + 1);
      } else {
        onClose();
      }
    } catch (error) {
      const message = readApiError(error);
      const field = quickAddField(message);
      if (field) {
        setErrors({ [field]: message });
      }
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet
      open={open}
      wide
      title="Quick add product"
      description="Only the essentials. Prices include tax. Everything else can be added later on the full product."
      onClose={close}
      footer={
        <>
          <Button variant="ghost" onClick={() => onContinue(form, aiFill ? aiFill.extras : null)} disabled={saving}>
            Continue to full product
          </Button>
          <div className="line-action">
            <Button variant="secondary" loading={saving} onClick={() => save(true)}>
              Save and add another
            </Button>
            <Button variant="primary" loading={saving} onClick={() => save(false)}>
              Save product
            </Button>
          </div>
        </>
      }
    >
      <div className="form" onKeyDown={stopEnterSubmit} key={round}>
        {aiFill && aiSummary ? (
          <div className="notice-row is-plain">
            <p className="calc-line">
              {aiFill.message ? `${aiFill.message} ` : ""}
              {aiSummary.filled}
              {aiSummary.extras ? ` ${aiSummary.extras}` : ""}
            </p>
            <button className="text-btn" type="button" onClick={undoAi}>
              Undo AI
            </button>
          </div>
        ) : null}
        <TextField label="Product name" autoFocus maxLength={200} placeholder="For example Penfolds Shiraz 750 mL" value={form.name} error={errors.name} onChange={(value) => set("name", value)} />
        <div className="form-row">
          <SelectField
            label="Category"
            value={form.categoryId}
            placeholder="Choose…"
            error={errors.categoryId}
            hint={hint("categoryId")}
            options={data.categories.map((item) => ({ value: item.id, label: item.parentName ? `${item.parentName} / ${item.name}` : item.name }))}
            onChange={(value) => set("categoryId", value)}
          />
          <SelectField
            label="Brand"
            value={form.brandId}
            hint={hint("brandId")}
            options={[
              { value: "", label: "No brand" },
              ...data.brands.map((item) => ({ value: item.id, label: item.name })),
              ...(canAddBrand ? [{ value: NEW_BRAND, label: "New brand…" }] : []),
            ]}
            onChange={(value) => set("brandId", value)}
          />
        </div>
        {form.brandId === NEW_BRAND ? (
          <TextField label="New brand name" maxLength={100} hint={hint("newBrandName") ?? "Saved to your brands with this product."} value={form.newBrandName} error={errors.newBrandName} onChange={(value) => set("newBrandName", value)} />
        ) : null}

        <p className="form-subhead">Price</p>
        <TaxedPriceField
          label={weighed ? `Till price per ${unitSymbol}` : "Till price"}
          value={form.sellPriceIncTax}
          rate={data.taxClasses.find((item) => item.id === form.taxClassId)?.rate ?? 0}
          taxName={data.tax.name}
          includeFirst={data.tax.pricesIncludeTax}
          error={errors.sellPriceIncTax}
          onChange={(value) => set("sellPriceIncTax", value)}
        />
        <div className="form-row">
          <SelectField
            label={data.tax.name}
            value={form.taxClassId}
            error={errors.taxClassId}
            hint={hint("taxClassId") ?? (data.tax.registered ? undefined : `You're not registered for ${data.tax.name}.`)}
            options={data.taxClasses.map((item) => ({ value: item.id, label: item.name }))}
            onChange={(value) => set("taxClassId", value)}
          />
          <TextField
            label={`Unit cost (ex ${data.tax.name})`}
            type="number"
            inputMode="decimal"
            placeholder="Optional"
            hint="What you pay for one. Used for margin and stock value."
            value={form.costExTax}
            error={errors.costExTax}
            onChange={(value) => set("costExTax", value)}
          />
        </div>
        <div className="form-row">
          <div className="line-action">
            <CheckboxField label="Use the till price online" checked={form.sameOnlinePrice} onChange={(value) => set("sameOnlinePrice", value)} />
          </div>
        </div>
        {margin ? (
          <p className="calc-line">
            {moneyText(margin.priceEx)} without tax · margin {margin.percent.toFixed(1)}%
          </p>
        ) : null}
        <div className="form-row">
          {!form.sameOnlinePrice ? (
            <TextField
              label="Online price"
              type="number"
              inputMode="decimal"
              placeholder="0.00"
              value={form.onlinePriceIncTax}
              error={errors.onlinePriceIncTax}
              onChange={(value) => set("onlinePriceIncTax", value)}
            />
          ) : null}
          {data.customerGroups.length > 0 ? (
            <TextField
              label="Member price"
              type="number"
              inputMode="decimal"
              placeholder="Optional"
              value={form.memberPriceIncTax}
              error={errors.memberPriceIncTax}
              onChange={(value) => set("memberPriceIncTax", value)}
            />
          ) : null}
        </div>
        {form.memberPriceIncTax.trim() && data.customerGroups.length > 1 ? (
          <SelectField
            label="Member price is for"
            value={form.memberGroupId}
            error={errors.memberGroupId}
            options={data.customerGroups.map((item) => ({ value: item.id, label: item.name }))}
            onChange={(value) => set("memberGroupId", value)}
          />
        ) : null}

        {requiredFields.length > 0 ? (
          <>
            <p className="form-subhead">Required details</p>
            <IndustryFields
              fields={requiredFields.filter((field) => field.appliesTo === "product")}
              level="product"
              values={form.industry}
              error={errors.industry}
              emptyText=""
              onChange={(industry) => set("industry", industry)}
            />
            {requiredFields.some((field) => field.appliesTo === "variant") ? (
              <IndustryFields
                fields={requiredFields.filter((field) => field.appliesTo === "variant")}
                level="variant"
                values={form.industry}
                emptyText=""
                onChange={(industry) => set("industry", industry)}
              />
            ) : null}
          </>
        ) : null}

        <p className="form-subhead">How it is sold and scanned</p>
        <div className="form-row">
          <SelectField
            label="Selling unit"
            value={form.sellingUnitId}
            hint={hint("sellingUnitId")}
            tip="Choose kg for items weighed at the counter."
            options={unitChoices(data.units, form.sellingUnitId, (unit) => unit.kind !== PACK)}
            onChange={(value) => set("sellingUnitId", value)}
          />
          <TextField label="SKU" maxLength={100} placeholder="Made for you" hint="Leave empty for the next number." value={form.sku} error={errors.sku} onChange={(value) => set("sku", value)} />
        </div>
        <div className="form-row">
          <TextField label="Barcode" maxLength={100} placeholder="Scan or type" value={form.barcode} error={errors.barcode} onChange={(value) => set("barcode", value)} />
          {showPlu ? (
            <TextField label="PLU" inputMode="numeric" maxLength={6} placeholder="4101" hint="The number staff key in at the scale." value={form.plu} error={errors.plu} onChange={(value) => set("plu", value)} />
          ) : null}
        </div>
        {showNetContent ? (
          <div className="form-row">
            <TextField
              label="Pack size"
              type="number"
              inputMode="decimal"
              placeholder="Optional, such as 500"
              hint={hint("netContent") ?? "For the unit price on shelf labels."}
              value={form.netContent}
              error={errors.netContent}
              onChange={(value) => set("netContent", value)}
            />
            <SelectField
              label="Pack size unit"
              value={form.netContentUnitId}
              error={errors.netContentUnitId}
              hint={hint("netContentUnitId")}
              options={[{ value: "", label: "Not set" }, ...unitChoices(data.units, form.netContentUnitId, (unit) => unit.kind !== PACK)]}
              onChange={(value) => set("netContentUnitId", value)}
            />
          </div>
        ) : null}

        {canStock ? (
          <>
            <p className="form-subhead">Opening stock</p>
            <div className="form-row">
              <TextField
                label={`Quantity on hand (${unitSymbol})`}
                type="number"
                inputMode="decimal"
                placeholder="Optional"
                value={form.openingQuantity}
                error={errors.openingQuantity}
                onChange={(value) => set("openingQuantity", value)}
              />
              <SelectField
                label="Store"
                value={form.locationId}
                error={errors.locationId}
                options={data.stockLocations.map((item) => ({ value: item.id, label: item.name }))}
                onChange={(value) => setForm((current) => ({ ...current, locationId: value, areaId: "" }))}
              />
            </div>
            <AreaSelect areas={data.areas} locationId={form.locationId} label="Stock area" value={form.areaId} onChange={(value) => set("areaId", value)} />
            {showBatch ? (
              <div className="form-row">
                <TextField label="Batch or lot number" maxLength={60} placeholder="Optional" value={form.lotCode} error={errors.lotCode} onChange={(value) => set("lotCode", value)} />
                {form.lotCode.trim() ? (
                  <>
                    <SelectField label="Date type" value={form.dateType} options={data.options.batchDateTypes} onChange={(value) => set("dateType", value)} />
                    <TextField label="Date" type="date" value={form.expiryDate} onChange={(value) => set("expiryDate", value)} />
                  </>
                ) : null}
              </div>
            ) : null}
          </>
        ) : null}
      </div>
    </Sheet>
  );
}
