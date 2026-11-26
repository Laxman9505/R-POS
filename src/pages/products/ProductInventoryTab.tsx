import { CheckboxField, SelectField, TextAreaField, TextField } from "../../components/form-items";
import { FEATURE_MAP } from "../../constants/featureMap";
import { useFeatureAccess } from "../../hooks/useFeatureAccess";
import type { ProductFormData } from "../../services/formDataApi";
import { SectionError } from "./bits";
import { IndustryFields } from "./IndustryFields";
import type { ComplianceDraft, FoodDraft, ProductForm, ScaleDraft } from "./model";

type ProductInventoryTabProps = {
  tab: string;
  form: ProductForm;
  errors: Record<string, string>;
  data: ProductFormData;
  onChange: (form: ProductForm) => void;
};

const HEALTH_STARS = ["0.5", "1", "1.5", "2", "2.5", "3", "3.5", "4", "4.5", "5"];

export function ProductInventoryTab({ tab, form, errors, data, onChange }: ProductInventoryTabProps) {
  const options = data.options;
  const access = useFeatureAccess();
  const sections = FEATURE_MAP.products.sections;
  const fields = FEATURE_MAP.products.fields;
  const showFoodLabelling = access.can(fields.foodLabelling);
  const showStorage = access.can(fields.storage);

  function set<K extends keyof ProductForm>(key: K, value: ProductForm[K]) {
    onChange({ ...form, [key]: value });
  }

  function setFood<K extends keyof FoodDraft>(key: K, value: FoodDraft[K]) {
    onChange({ ...form, food: { ...form.food, [key]: value } });
  }

  function setScale<K extends keyof ScaleDraft>(key: K, value: ScaleDraft[K]) {
    onChange({ ...form, scale: { ...form.scale, [key]: value } });
  }

  function setCompliance<K extends keyof ComplianceDraft>(key: K, value: ComplianceDraft[K]) {
    onChange({ ...form, compliance: { ...form.compliance, [key]: value } });
  }

  if (tab === "industry") {
    return (
      <section className="tab-block">
        <p className="form-section">Product industry details</p>
        <p className="calc-line">Details shared by every version of this product, for your business industry.</p>
        <IndustryFields
          fields={data.industryFields}
          industryName={data.industry?.name}
          level="product"
          values={form.industry}
          error={errors.industry}
          emptyText="No product-level industry fields are set up."
          onChange={(industry) => set("industry", industry)}
        />
      </section>
    );
  }

  if (tab === "traceability") {
    return (
      <>
        <section className="tab-block">
          <p className="form-section">Batches, origin and recalls</p>
          <div className="check-grid">
            {access.can(fields.trackBatches) ? (
              <CheckboxField label="Track batches" tip="Every stock change for this product must name a batch or lot number. Batches are kept per SKU, on the SKU's Batch & traceability tab, and can also be created while adding stock." checked={form.trackBatches} onChange={(value) => set("trackBatches", value)} />
            ) : null}
          </div>
          <p className="calc-line">To stop a product or batch being sold, start a recall in Inventory › Recalls. It blocks sale and quarantines the stock at every location.</p>
          <SelectField
            label="Country of origin"
            value={form.countryOfOriginId}
            options={[{ value: "", label: "Not set" }, ...data.countries.map((item) => ({ value: item.id, label: item.name }))]}
            error={errors.countryOfOriginId}
            onChange={(value) => set("countryOfOriginId", value)}
          />
        </section>
        {access.can(sections["food-info"]) ? (
          <section className="tab-block">
            <p className="form-section">{showFoodLabelling ? "Food information" : "Storage and handling"}</p>
            <SectionError message={errors.food} />
            <CheckboxField
              label={showFoodLabelling ? "This product has food information" : "This product has storage requirements"}
              tip={showFoodLabelling ? "Allergens, ingredients and labelling for food and grocery items." : "How this product must be stored."}
              checked={form.food.enabled}
              onChange={(value) => setFood("enabled", value)}
            />
            {form.food.enabled ? (
              <div className="form">
                {showFoodLabelling ? (
                  <>
                    <TextAreaField label="Allergens" placeholder="Contains milk and soy" value={form.food.allergens} maxLength={500} onChange={(value) => setFood("allergens", value)} />
                    <TextAreaField label="Ingredients" placeholder="Ingredient list" value={form.food.ingredients} maxLength={4000} onChange={(value) => setFood("ingredients", value)} />
                    <div className="form-row">
                      <TextField label="Nutrition panel reference" placeholder="Reference" value={form.food.nutritionReference} maxLength={500} onChange={(value) => setFood("nutritionReference", value)} />
                      <TextField label="Minimum receiving shelf life (days)" placeholder="0" type="number" tip="Deliveries with less life left are rejected." value={form.food.minReceivingShelfLifeDays} onChange={(value) => setFood("minReceivingShelfLifeDays", value)} />
                    </div>
                    <div className="form-row">
                      <SelectField label="Origin labelling statement" value={form.food.originStatement} options={[{ value: "", label: "Not set" }, ...options.originStatements]} onChange={(value) => setFood("originStatement", value)} />
                      {form.food.originStatement === "made_in_australia_pct" ? (
                        <TextField label="Australian ingredients %" placeholder="0" type="number" value={form.food.australianContentPercent} onChange={(value) => setFood("australianContentPercent", value)} />
                      ) : (
                        <SelectField label="Health Star Rating" value={form.food.healthStarRating} options={[{ value: "", label: "Not rated" }, ...HEALTH_STARS.map((value) => ({ value, label: `${value} stars` }))]} onChange={(value) => setFood("healthStarRating", value)} />
                      )}
                    </div>
                    {form.food.originStatement === "made_in_australia_pct" ? (
                      <SelectField label="Health Star Rating" value={form.food.healthStarRating} options={[{ value: "", label: "Not rated" }, ...HEALTH_STARS.map((value) => ({ value, label: `${value} stars` }))]} onChange={(value) => setFood("healthStarRating", value)} />
                  ) : null}
                  <p className="form-subhead">Dietary attributes</p>
                  <div className="check-grid">
                    {options.dietaryFlags.map((flag) => (
                      <CheckboxField
                        key={flag.value}
                        label={flag.label}
                        checked={form.food.dietary.includes(flag.value)}
                        onChange={(checked) => setFood("dietary", checked ? [...form.food.dietary, flag.value] : form.food.dietary.filter((item) => item !== flag.value))}
                      />
                    ))}
                  </div>
                </>
                ) : null}
                {showStorage ? (
                  <div className="form-row">
                    <SelectField label="Storage condition" value={form.food.storageCondition} options={[{ value: "", label: "Not set" }, ...options.storageConditions]} onChange={(value) => setFood("storageCondition", value)} />
                    <TextField label="Storage temperature (°C)" placeholder="0–4" value={form.food.storageTemperature} maxLength={20} onChange={(value) => setFood("storageTemperature", value)} />
                  </div>
                ) : null}
              </div>
            ) : null}
          </section>
        ) : null}
        <section className="tab-block">
          <p className="form-section">Compliance</p>
          <SectionError message={errors.compliance} />
          <CheckboxField label="This product has compliance details" tip="Dangerous goods, container deposit and medicine schedule." checked={form.compliance.enabled} onChange={(value) => setCompliance("enabled", value)} />
          {form.compliance.enabled ? (
            <div className="form">
              <CheckboxField label="Dangerous goods" tip="Dangerous goods cannot be sent by parcel." checked={form.compliance.isDangerousGoods} onChange={(value) => setCompliance("isDangerousGoods", value)} />
              <div className="form-row">
                <TextField label="UN number" placeholder="UN1263" value={form.compliance.unNumber} maxLength={10} onChange={(value) => setCompliance("unNumber", value)} />
                <SelectField label="Dangerous goods class" value={form.compliance.dangerousGoodsClass} options={[{ value: "", label: "Not set" }, ...options.dangerousGoodsClasses]} onChange={(value) => setCompliance("dangerousGoodsClass", value)} />
              </div>
              <TextField label="Safety data sheet link" placeholder="https://" value={form.compliance.sdsUrl} maxLength={500} onChange={(value) => setCompliance("sdsUrl", value)} />
              {access.can(fields.containerDeposit) ? (
                <CheckboxField label="Container deposit scheme item" tip="Adds the refundable container deposit at the till." checked={form.compliance.containerDepositEligible} onChange={(value) => setCompliance("containerDepositEligible", value)} />
              ) : null}
              {access.can(fields.containerDeposit) && form.compliance.containerDepositEligible ? (
                <TextField label="Container deposit value" placeholder="0.10" type="number" value={form.compliance.containerDepositValue} onChange={(value) => setCompliance("containerDepositValue", value)} />
              ) : null}
              {access.can(fields.poisonSchedule) ? (
                <SelectField label="Poison schedule" tip="S3, S4 and S8 medicines need a pharmacist at the till." value={form.compliance.poisonSchedule} options={[{ value: "", label: "Not set" }, ...options.poisonSchedules]} onChange={(value) => setCompliance("poisonSchedule", value)} />
              ) : null}
            </div>
          ) : null}
        </section>
      </>
    );
  }

  if (tab === "scale") {
    return (
      <div className="form">
        <p className="calc-line">Settings for weighing this item at the counter and printing prepack labels.</p>
        <SectionError message={errors.scale} />
        <CheckboxField label="Use scale and prepack settings" checked={form.scale.enabled} onChange={(value) => setScale("enabled", value)} />
        {form.scale.enabled ? (
          <>
            <div className="form-row">
              <TextField label="Packaging tare (kg)" placeholder="0.015" type="number" tip="Tray, pad and film weight taken off on the scale." value={form.scale.tareKg} onChange={(value) => setScale("tareKg", value)} />
              <TextField label="Use-by after packing (days)" placeholder="3" type="number" value={form.scale.useByAfterPackingDays} onChange={(value) => setScale("useByAfterPackingDays", value)} />
            </div>
            <div className="form-row">
              <SelectField label="Label barcode" value={form.scale.labelBarcode} options={options.scaleLabelBarcodes} onChange={(value) => setScale("labelBarcode", value)} />
              <SelectField label="Prepack label size" value={form.scale.labelSize} options={options.scaleLabelSizes} onChange={(value) => setScale("labelSize", value)} />
            </div>
            <TextField label="Grade or claim on label" placeholder="Grass fed" value={form.scale.gradeClaim} maxLength={120} onChange={(value) => setScale("gradeClaim", value)} />
            <CheckboxField label="Allow AI scale identification" tip="The AI vision scale may suggest this item at the till." checked={form.scale.allowAiScaleLookup} onChange={(value) => setScale("allowAiScaleLookup", value)} />
          </>
        ) : null}
      </div>
    );
  }

  if (tab === "online") {
    return (
      <>
        <section className="tab-block">
          <p className="form-section">Online listing</p>
          <TextField label="SEO title" placeholder="Page title" value={form.seoTitle} maxLength={70} error={errors.seoTitle} onChange={(value) => set("seoTitle", value)} />
          <TextAreaField label="SEO description" placeholder="Page description" value={form.seoDescription} maxLength={320} error={errors.seoDescription} onChange={(value) => set("seoDescription", value)} />
          <TextField label="Search terms" placeholder="Synonyms and misspellings" tip="Extra words that find this product in search." value={form.searchTerms} maxLength={1000} error={errors.searchTerms} onChange={(value) => set("searchTerms", value)} />
        </section>
        <section className="tab-block">
          <p className="form-section">Online stock and limits</p>
          <div className="form-row">
            <SelectField label="Online stock rule" value={form.onlineStockRule} options={options.onlineStockRules} onChange={(value) => set("onlineStockRule", value)} />
            <SelectField label="When unavailable" value={form.oversellRule} options={options.oversellRules} onChange={(value) => set("oversellRule", value)} />
          </div>
          <div className="form-row">
            <TextField label="Minimum online quantity" placeholder="0" type="number" value={form.onlineMinimumQuantity} error={errors.onlineMinimumQuantity} onChange={(value) => set("onlineMinimumQuantity", value)} />
            <TextField label="Purchase limit per order" placeholder="0" type="number" tip="Applies at the till and online." value={form.purchaseLimit} error={errors.purchaseLimit} onChange={(value) => set("purchaseLimit", value)} />
          </div>
        </section>
        <section className="tab-block">
          <p className="form-section">Channels and fulfilment</p>
          <div className="check-grid">
            <CheckboxField label="Publish to marketplaces" checked={form.publishToMarketplaces} onChange={(value) => set("publishToMarketplaces", value)} />
            <CheckboxField label="Include in Shopify sync" checked={form.shopifySync} onChange={(value) => set("shopifySync", value)} />
            <CheckboxField label="Click & collect" checked={form.clickAndCollect} onChange={(value) => set("clickAndCollect", value)} />
            <CheckboxField label="Local delivery" checked={form.localDelivery} onChange={(value) => set("localDelivery", value)} />
            <CheckboxField label="Parcel shipping" checked={form.parcelShipping} onChange={(value) => set("parcelShipping", value)} />
            {access.can(fields.allowSubstitutions) ? (
              <CheckboxField label="Allow substitutions" tip="Customers may approve a substitute when this item is out of stock." checked={form.allowSubstitutions} onChange={(value) => set("allowSubstitutions", value)} />
            ) : null}
          </div>
        </section>
        {access.can(sections.customs) ? (
          <section className="tab-block">
            <p className="form-section">Customs and export</p>
            <div className="form-row">
              <TextField label="HS code" placeholder="6109.10" value={form.hsCode} maxLength={20} error={errors.hsCode} onChange={(value) => set("hsCode", value)} />
              <TextField label="Customs description" placeholder="Cotton T-shirt" value={form.customsDescription} maxLength={200} error={errors.customsDescription} onChange={(value) => set("customsDescription", value)} />
            </div>
            <CheckboxField label="Export restricted" checked={form.exportRestricted} onChange={(value) => set("exportRestricted", value)} />
          </section>
        ) : null}
      </>
    );
  }

  if (tab === "governance") {
    return (
      <>
        <section className="tab-block">
          <p className="form-section">Ownership and approval</p>
          <div className="form-row">
            <SelectField label="Inventory ownership" value={form.ownership} options={options.ownerships} onChange={(value) => set("ownership", value)} />
            <SelectField label="Change approval" value={form.changeApproval} options={options.changeApprovals} onChange={(value) => set("changeApproval", value)} />
          </div>
          <CheckboxField label="Require a reason for sensitive changes" checked={form.requireChangeReason} onChange={(value) => set("requireChangeReason", value)} />
        </section>
        <section className="tab-block">
          <p className="form-section">Pricing policy</p>
          <div className="form-row">
            <SelectField label="Markdown policy" value={form.markdownPolicy} options={[{ value: "", label: "Not set" }, ...options.markdownPolicies]} onChange={(value) => set("markdownPolicy", value)} />
          </div>
        </section>
        <section className="tab-block">
          <p className="form-section">Sale rules</p>
          <div className="form-row">
            <SelectField label="Return policy" value={form.returnPolicy} options={options.returnPolicies} onChange={(value) => set("returnPolicy", value)} />
            {access.can(fields.warrantyMonths) ? (
              <TextField label="Warranty (months)" placeholder="0" type="number" value={form.warrantyMonths} error={errors.warrantyMonths} onChange={(value) => set("warrantyMonths", value)} />
            ) : null}
          </div>
          <div className="form-row">
            <TextField label="Sellable from" type="date" value={form.effectiveFrom} onChange={(value) => set("effectiveFrom", value)} />
            <TextField label="Sellable until" type="date" value={form.effectiveTo} error={errors.effectiveTo} onChange={(value) => set("effectiveTo", value)} />
          </div>
          <CheckboxField label="Age restricted" tip="The till asks for ID before this item is sold." checked={form.ageRestricted} onChange={(value) => set("ageRestricted", value)} />
          {form.ageRestricted ? (
            <SelectField
              label="Minimum age"
              value={form.minimumAge}
              options={options.minimumAges.map((age) => ({ value: String(age), label: `${age}+` }))}
              error={errors.minimumAge}
              onChange={(value) => set("minimumAge", value)}
            />
          ) : null}
        </section>
        <section className="tab-block">
          <p className="form-section">Accounting</p>
          <div className="form-row">
            <TextField label="Sales account" placeholder="Sales account" value={form.salesAccountCode} maxLength={50} error={errors.salesAccountCode} onChange={(value) => set("salesAccountCode", value)} />
            <TextField label="Purchase account" placeholder="Purchase account" value={form.purchaseAccountCode} maxLength={50} error={errors.purchaseAccountCode} onChange={(value) => set("purchaseAccountCode", value)} />
          </div>
          <div className="form-row">
            <TextField label="Cost centre" placeholder="Cost centre" value={form.costCentre} maxLength={40} error={errors.costCentre} onChange={(value) => set("costCentre", value)} />
          </div>
        </section>
      </>
    );
  }

  return null;
}
