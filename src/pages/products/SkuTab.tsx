import { Button, CheckboxField, SelectField, TextAreaField, TextField } from "../../components/form-items";
import { allowsKey, FEATURE_MAP } from "../../constants/featureMap";
import { isNewField } from "../../constants/newFields";
import { useFeatureAccess } from "../../hooks/useFeatureAccess";
import type { AttributeOption, ProductFormData, UnitPriceBasisOption } from "../../services/formDataApi";
import { BatchList } from "./BatchList";
import { Calc, SectionError, SkuSearch, TaxedPriceField } from "./bits";
import { IndustryFields } from "./IndustryFields";
import { PictureList } from "./PictureList";
import { SerialList } from "./SerialList";
import { StockOnHand } from "./StockOnHand";
import { StorePrices } from "./StorePrices";
import {
  basesForKind,
  emptyUnit,
  fixedQuantity,
  PACK,
  unitById,
  unitChoices,
  PRICE_MODES,
  SERIAL_MODES,
  SHOP_REPLENISH,
  lineKey,
  moneyText,
  priceExcludingTax,
  quantityText,
  type ShopDraft,
  type SkuForm,
} from "./model";

type SkuTabProps = {
  tab: string;
  form: SkuForm;
  errors: Record<string, string>;
  data: ProductFormData;
  attributes: AttributeOption[];
  selfId?: string;
  productId?: string;
  showKit: boolean;
  soldLocationIds?: string[] | null;
  onChange: (form: SkuForm) => void;
};

const GROUPS: Record<string, string[]> = {
  item: ["identity", "sku-pictures", "barcodes"],
  price: ["till-price", "unit-pricing", "tax", "store-prices", "prices"],
  cost: ["unit-cost", "suppliers", "units", "pallet", "pack-break"],
  stock: ["on-hand", "replenish", "shops"],
  industry: ["sku-industry"],
  traceability: ["serial", "batches", "serials"],
  online: ["size"],
  kit: ["kit-lines"],
};

const SECTION_LABEL: Record<string, string> = {
  identity: "This version",
  "sku-pictures": "Pictures of this version",
  barcodes: "Barcodes",
  "till-price": "Till price",
  "unit-pricing": "Unit pricing",
  tax: "Tax and discount",
  "store-prices": "Prices by location",
  prices: "Special prices",
  "unit-cost": "Cost",
  suppliers: "Suppliers",
  units: "Units of measure",
  pallet: "Pallet layout",
  "on-hand": "Stock on hand",
  replenish: "Selling unit and reordering",
  shops: "Stock by location",
  "sku-industry": "Version industry details",
  serial: "Serial numbers and RFID",
  batches: "Batches",
  serials: "Serial numbers on hand",
  size: "Weight and size",
  "pack-break": "Break open a pack",
  "kit-lines": "What is in the kit",
};

const INTRO: Record<string, string> = {
  item: "The code, PLU, pictures, and barcodes for this one version.",
  price: "The head office till price, unit pricing, tax, the price at each location, and any special prices.",
  cost: "What you pay, the supplier, and the packs you buy and sell in. Cost and tax are the same at every location.",
  stock: "How this version is sold and counted, and how each location reorders it. Which locations sell the product is set on its Locations tab.",
  industry: "Details that change from one version to the next, such as part numbers or container size.",
  traceability: "Serial numbers, RFID, and the batches received for this version.",
  online: "Weight and size. Cubic size is calculated from length, width, and height.",
  kit: "The other SKUs inside this kit, and how many of each.",
};

export function SkuTab(props: SkuTabProps) {
  const access = useFeatureAccess();
  const parts = GROUPS[props.tab]?.filter((part) => allowsKey(access, FEATURE_MAP.products.sections, part));
  if (!parts) {
    return <SkuPane {...props} />;
  }

  return (
    <div className="form">
      <p className="calc-line">{INTRO[props.tab]}</p>
      {parts.map((part) => (
        <section className="tab-block" key={part}>
          {parts.length > 1 ? <p className="form-section">{SECTION_LABEL[part]}</p> : null}
          <SkuPane {...props} tab={part} />
        </section>
      ))}
    </div>
  );
}

function SkuPane({ tab, form, errors, data, attributes, selfId, productId, showKit, soldLocationIds = null, onChange }: SkuTabProps) {
  function set<K extends keyof SkuForm>(key: K, value: SkuForm[K]) {
    onChange({ ...form, [key]: value });
  }

  const tax = data.taxClasses.find((item) => item.id === form.taxClassId);
  const priceEx = priceExcludingTax(form.sellPriceIncTax, tax?.rate ?? 0);
  const average = Number(form.averageCostExTax);
  const direct = Number(form.directCostExTax);
  const cogs = Number.isNaN(average) || Number.isNaN(direct) ? null : average + direct;
  const length = Number(form.length);
  const width = Number(form.width);
  const height = Number(form.height);
  const options = data.options;
  const access = useFeatureAccess();
  const fieldMap = FEATURE_MAP.products.fields;
  const showPlu = access.can(fieldMap.plu);
  const showCatchWeight = access.can(fieldMap.catchWeight);
  const showSerial = access.can(fieldMap.serialCapture);
  const showRfid = access.can(fieldMap.rfidTagged);
  const unitNames = form.units.map((unit) => unit.name.trim()).filter(Boolean);
  const price = Number(form.sellPriceIncTax);
  const netContent = Number(form.netContent);
  const sellingUnit = unitById(data.units, form.sellingUnitId);
  const sellingName = sellingUnit ? sellingUnit.name.toLowerCase() : "unit";
  const contentUnit = unitById(data.units, form.netContentUnitId);
  const unitPrice = unitPriceText(price, netContent, contentUnit?.factor ?? null, options.unitPriceBases.find((item) => item.value === form.unitPriceBasis && item.kind === contentUnit?.kind));
  const margin = priceEx && cogs != null && priceEx > 0 ? ((priceEx - cogs) / priceEx) * 100 : null;
  const defaultOffer = form.offers.find((offer) => offer.isDefault);
  const defaultCarton = Number(form.units.find((unit) => defaultOffer?.purchaseUnitName && unit.name === defaultOffer.purchaseUnitName)?.baseQuantity || 0);
  const perPallet = defaultCarton * Number(form.casesPerLayer || 0) * Number(form.layersPerPallet || 0);
  const cubic = form.length && form.width && form.height && !Number.isNaN(length) && !Number.isNaN(width) && !Number.isNaN(height) ? length * width * height : null;

  if (tab === "till-price") {
    return (
      <div className="form">
        <TaxedPriceField
          label="Till price"
          value={form.sellPriceIncTax}
          rate={tax?.rate ?? 0}
          taxName={data.tax.name}
          includeFirst={data.tax.pricesIncludeTax}
          tip={`The price at the till. It is saved including ${data.tax.name}; type either amount.`}
          error={errors.sellPriceIncTax}
          onChange={(value) => set("sellPriceIncTax", value)}
        />
        <SelectField label="Price mode" value={form.priceMode} tip="Fixed uses the price you type. Markup works out the price from the cost." options={PRICE_MODES.map((item) => ({ value: item.value, label: item.label }))} error={errors.priceMode} onChange={(value) => set("priceMode", value)} />
        {form.priceMode === "markup" ? (
          <TextField label="Markup %" placeholder="0" type="number" value={form.markupTargetPercent} tip="How much to add on top of the cost." error={errors.markupTargetPercent} onChange={(value) => set("markupTargetPercent", value)} />
        ) : null}
        <TextField label="RRP including tax" placeholder="0.00" type="number" value={form.rrpIncTax} tip="The recommended retail price. It is a guide, not the till price." error={errors.rrpIncTax} onChange={(value) => set("rrpIncTax", value)} />
        <div className="form-row">
          <TextField label="Was price including tax" placeholder="0.00" type="number" value={form.compareAtPriceIncTax} tip="Shown crossed out next to the price on sale." error={errors.compareAtPriceIncTax} onChange={(value) => set("compareAtPriceIncTax", value)} />
          <TextField label="Minimum margin %" placeholder="0" type="number" value={form.minimumMarginPercent} tip="Staff are warned when a price drops below this margin." error={errors.minimumMarginPercent} onChange={(value) => set("minimumMarginPercent", value)} />
        </div>
        <TextField label="Franchise price excluding tax" placeholder="0.00" type="number" value={form.franchisePriceExTax} tip="The price franchise stores pay head office." error={errors.franchisePriceExTax} onChange={(value) => set("franchisePriceExTax", value)} />
        <Calc label="Margin" value={margin == null ? "—" : `${margin.toFixed(1)}%`} />
      </div>
    );
  }

  if (tab === "unit-pricing") {
    const bases = basesForKind(options.unitPriceBases, contentUnit?.kind);
    return (
      <div className="form">
        <div className="form-row">
          <TextField label="Net content" placeholder="500" type="number" value={form.netContent} tip="How much is in one unit, such as 500 for 500 g." error={errors.netContent} onChange={(value) => set("netContent", value)} />
          <SelectField
            label="Net content unit"
            value={form.netContentUnitId}
            options={[{ value: "", label: "Not set" }, ...unitChoices(data.units, form.netContentUnitId, (unit) => unit.kind !== PACK)]}
            error={errors.netContentUnitId}
            onChange={(value) => {
              const kind = unitById(data.units, value)?.kind;
              onChange({ ...form, netContentUnitId: value, unitPriceBasis: basesForKind(options.unitPriceBases, kind).some((item) => item.value === form.unitPriceBasis) ? form.unitPriceBasis : "" });
            }}
          />
        </div>
        <SelectField
          label="Show unit price"
          tip="The comparison price on shelf labels, such as per 100 g."
          value={form.unitPriceBasis}
          options={[{ value: "", label: "Do not show" }, ...bases.map((item) => ({ value: item.value, label: item.label }))]}
          error={errors.unitPriceBasis}
          onChange={(value) => set("unitPriceBasis", value)}
        />
        <Calc label="Unit price" value={unitPrice} />
      </div>
    );
  }

  if (tab === "unit-cost") {
    return (
      <div className="form">
        <div className="form-row">
          {form.hasStockHistory ? (
            <Calc label="Average cost excluding tax (from stock received)" value={moneyText(average)} />
          ) : (
            <TextField label="Average cost excluding tax" placeholder="0.00" type="number" value={form.averageCostExTax} tip="What you usually pay for this version, before tax. Once stock is received, deliveries and adjustments keep it up to date." error={errors.averageCostExTax} onChange={(value) => set("averageCostExTax", value)} />
          )}
          <TextField label="Direct cost excluding tax" placeholder="0.00" type="number" value={form.directCostExTax} tip="Extra cost to get it ready, such as freight, before tax." error={errors.directCostExTax} onChange={(value) => set("directCostExTax", value)} />
        </div>
        <Calc label="Cost of goods" value={moneyText(cogs)} />
      </div>
    );
  }

  if (tab === "tax") {
    return (
      <div className="form">
        <SelectField
          label="Tax class"
          placeholder="Select a tax class"
          value={form.taxClassId}
          tip="How tax applies to the till price."
          options={data.taxClasses.map((item) => ({ value: item.id, label: item.name }))}
          error={errors.taxClassId}
          onChange={(value) => set("taxClassId", value)}
        />
        <SelectField
          label="Discount rule"
          tip="A saved discount this version can use."
          value={form.discountRuleId}
          options={[{ value: "", label: "No discount rule" }, ...data.discountRules.map((item) => ({ value: item.id, label: item.name }))]}
          error={errors.discountRuleId}
          onChange={(value) => set("discountRuleId", value)}
        />
      </div>
    );
  }

  if (tab === "size") {
    return (
      <div className="form">
        <div className="form-row">
          <TextField label="Weight" placeholder="0" type="number" value={form.weight} tip="How heavy this version is. Choose a unit as well." error={errors.weight} onChange={(value) => set("weight", value)} />
          <SelectField
            label="Weight unit"
            tip="The unit for the weight, such as grams or kilograms. Required when a weight is entered."
            value={form.weightUnitId}
            options={[{ value: "", label: "No weight unit" }, ...data.weightUnits.map((item) => ({ value: item.id, label: item.name }))]}
            error={errors.weightUnitId}
            onChange={(value) => set("weightUnitId", value)}
          />
        </div>
        <div className="form-row">
          <TextField label="Length" placeholder="0" type="number" tip="How long this version is. Used with width and height to calculate cubic size." value={form.length} error={errors.length} onChange={(value) => set("length", value)} />
          <TextField label="Width" placeholder="0" type="number" tip="How wide this version is." value={form.width} error={errors.width} onChange={(value) => set("width", value)} />
        </div>
        <div className="form-row">
          <TextField label="Height" placeholder="0" type="number" tip="How tall this version is." value={form.height} error={errors.height} onChange={(value) => set("height", value)} />
          <SelectField
            label="Dimension unit"
            tip="The unit for length, width, and height. Cubic size is calculated from those three."
            value={form.dimensionUnitId}
            options={[{ value: "", label: "No dimension unit" }, ...data.dimensionUnits.map((item) => ({ value: item.id, label: item.name }))]}
            error={errors.dimensionUnitId}
            onChange={(value) => set("dimensionUnitId", value)}
          />
        </div>
        <Calc label="Cubic" value={quantityText(cubic)} />
      </div>
    );
  }

  if (tab === "on-hand") {
    return productId && selfId ? <StockOnHand variantId={selfId} /> : <p className="calc-line">Save this version first, then add its opening stock.</p>;
  }

  if (tab === "replenish") {
    return (
      <div className="form">
        <div className="form-row">
          <SelectField
            label="Selling unit"
            tip="The unit stock is counted and costed in. It cannot change once the SKU has stock history. Units are set up in Settings › Units."
            value={form.sellingUnitId}
            options={unitChoices(data.units, form.sellingUnitId)}
            error={errors.sellingUnitId}
            onChange={(value) => set("sellingUnitId", value)}
          />
          {showCatchWeight ? (
            <div className="line-action">
              <CheckboxField label="Catch weight" tip="Marks an item sold by its actual weight. Needs a selling unit measured by weight, such as kg. Receiving by actual weight is not built yet." checked={form.catchWeight} onChange={(value) => set("catchWeight", value)} />
            </div>
          ) : null}
        </div>
        <SectionError message={errors.catchWeight} />
      </div>
    );
  }

  if (tab === "serial") {
    return (
      <div className="form">
        {showSerial ? (
          <div className="form-row">
            <SelectField label="Serial numbers" value={form.serialCapture} tip="Whether the till must record a serial number for each sale." options={SERIAL_MODES.map((item) => ({ value: item.value, label: item.label }))} error={errors.serialCapture} onChange={(value) => set("serialCapture", value)} />
            <TextField label="Serial number pattern" placeholder="IMEI 15 digits" value={form.serialPattern} maxLength={100} tip="The expected format, so staff can spot a wrong scan." error={errors.serialPattern} onChange={(value) => set("serialPattern", value)} />
          </div>
        ) : null}
        {showRfid ? (
          <CheckboxField label="RFID tagged" tip="Each piece carries an RFID tag." checked={form.rfidTagged} onChange={(value) => set("rfidTagged", value)} />
        ) : null}
        {showRfid && form.rfidTagged ? (
          <TextField label="RFID scheme" placeholder="SGTIN-96" value={form.rfidScheme} maxLength={40} error={errors.rfidScheme} onChange={(value) => set("rfidScheme", value)} />
        ) : null}
      </div>
    );
  }

  if (tab === "barcodes") {
    return (
      <div className="form">
        <SectionError message={errors.barcodes} />
        {form.barcodes.map((barcode, index) => (
          <div className="line-card" key={barcode.key}>
            <div className="line-card-head">
              <p className="form-section">Barcode {index + 1}</p>
              <button type="button" className="text-btn" onClick={() => set("barcodes", form.barcodes.filter((item) => item.key !== barcode.key))}>
                Remove
              </button>
            </div>
            <div className="form-row">
              <TextField
                label="Code"
                placeholder="Barcode"
                tip="The number printed on the barcode. Each code can belong to only one SKU in the business."
                value={barcode.code}
                maxLength={100}
                onChange={(code) => set("barcodes", form.barcodes.map((item) => (item.key === barcode.key ? { ...item, code } : item)))}
              />
              <SelectField
                label="Type"
                placeholder="Select a barcode type"
                tip="The barcode format, such as EAN or UPC. Custom is for a code you made up."
                value={barcode.barcodeTypeId}
                options={data.barcodeTypes.map((item) => ({ value: item.id, label: item.name }))}
                onChange={(barcodeTypeId) => set("barcodes", form.barcodes.map((item) => (item.key === barcode.key ? { ...item, barcodeTypeId } : item)))}
              />
            </div>
            {unitNames.length > 0 ? (
              <SelectField
                label="Unit"
                tip="Set this when the barcode is on a pack or case, not a single."
                value={barcode.unitName}
                options={[{ value: "", label: `Single (${sellingName})` }, ...unitNames.map((name) => ({ value: name, label: name }))]}
                onChange={(unitName) => set("barcodes", form.barcodes.map((item) => (item.key === barcode.key ? { ...item, unitName } : item)))}
              />
            ) : null}
            <CheckboxField
              label="Primary barcode"
              tip="The barcode used at the till. Choose one primary barcode."
              checked={barcode.isPrimary}
              onChange={(isPrimary) =>
                set(
                  "barcodes",
                  form.barcodes.map((item) => ({ ...item, isPrimary: isPrimary ? item.key === barcode.key : item.key === barcode.key ? false : item.isPrimary })),
                )
              }
            />
            <CheckboxField
              label="Enabled"
              tip="Turn this off to keep the barcode on file without using it at the till."
              checked={barcode.isEnabled}
              onChange={(isEnabled) => set("barcodes", form.barcodes.map((item) => (item.key === barcode.key ? { ...item, isEnabled } : item)))}
            />
          </div>
        ))}
        <Button
          variant="secondary"
          onClick={() =>
            set("barcodes", [
              ...form.barcodes,
              { key: lineKey(), code: "", barcodeTypeId: data.barcodeTypes[0]?.id || "", isPrimary: form.barcodes.length === 0, isEnabled: true, unitName: "" },
            ])
          }
        >
          Add barcode
        </Button>
      </div>
    );
  }

  if (tab === "suppliers") {
    return (
      <div className="form">
        <SectionError message={errors.offers} />
        {form.offers.map((offer, index) => (
          <div className="line-card" key={offer.key}>
            <div className="line-card-head">
              <p className="form-section">Supplier {index + 1}</p>
              <button type="button" className="text-btn" onClick={() => set("offers", form.offers.filter((item) => item.key !== offer.key))}>
                Remove
              </button>
            </div>
            <SelectField
              label="Supplier"
              placeholder="Select a supplier"
              tip="Who you buy this version from. Each supplier can be listed once."
              value={offer.supplierId}
              options={data.suppliers.map((item) => ({ value: item.id, label: item.code ? `${item.name} (${item.code})` : item.name }))}
              onChange={(supplierId) => set("offers", form.offers.map((item) => (item.key === offer.key ? { ...item, supplierId } : item)))}
            />
            <div className="form-row">
              <TextField label="Supplier SKU" placeholder="Supplier SKU" tip="The code this supplier uses for the same item." value={offer.supplierSku} maxLength={100} onChange={(supplierSku) => set("offers", form.offers.map((item) => (item.key === offer.key ? { ...item, supplierSku } : item)))} />
              <TextField label="Second SKU" placeholder="Second SKU" tip="Another code from the same supplier, if they have one." value={offer.supplierSku2} maxLength={100} onChange={(supplierSku2) => set("offers", form.offers.map((item) => (item.key === offer.key ? { ...item, supplierSku2 } : item)))} />
            </div>
            <div className="form-row">
              <TextField label="Buy price excluding tax" placeholder="0.00" type="number" tip="What you pay this supplier, before tax." value={offer.buyPriceExTax} onChange={(buyPriceExTax) => set("offers", form.offers.map((item) => (item.key === offer.key ? { ...item, buyPriceExTax } : item)))} />
            </div>
            <div className="form-row">
              <TextField label="Lead time in days" placeholder="0" type="number" tip="Days from when you order until the supplier delivers." value={offer.leadTimeDays} onChange={(leadTimeDays) => set("offers", form.offers.map((item) => (item.key === offer.key ? { ...item, leadTimeDays } : item)))} />
            </div>
            <div className="form-row">
              <TextField label="Minimum order" placeholder="0" type="number" tip="The smallest order this supplier accepts." value={offer.minimumOrderQuantity} onChange={(minimumOrderQuantity) => set("offers", form.offers.map((item) => (item.key === offer.key ? { ...item, minimumOrderQuantity } : item)))} />
              <TextField label="Order multiple" placeholder="0" type="number" tip="Orders are rounded up to this multiple." value={offer.orderMultiple} onChange={(orderMultiple) => set("offers", form.offers.map((item) => (item.key === offer.key ? { ...item, orderMultiple } : item)))} />
            </div>
            {form.units.some((unit) => unit.isPurchaseUnit && unit.name.trim()) ? (
              <SelectField
                label="Purchase unit"
                tip="The pack this supplier sells in."
                value={offer.purchaseUnitName}
                options={[
                  { value: "", label: `Single (${sellingName})` },
                  ...form.units.filter((unit) => unit.isPurchaseUnit && unit.name.trim()).map((unit) => ({ value: unit.name.trim(), label: unit.name.trim() })),
                ]}
                onChange={(purchaseUnitName) => set("offers", form.offers.map((item) => (item.key === offer.key ? { ...item, purchaseUnitName } : item)))}
              />
            ) : null}
            <TextAreaField label="Notes" placeholder="Supplier notes" tip="A note for staff about buying this version from this supplier. It does not change the price." value={offer.notes} maxLength={1000} onChange={(notes) => set("offers", form.offers.map((item) => (item.key === offer.key ? { ...item, notes } : item)))} />
            <CheckboxField
              label="Default supplier"
              tip="The supplier you buy this version from most often. Choose one."
              checked={offer.isDefault}
              onChange={(isDefault) =>
                set(
                  "offers",
                  form.offers.map((item) => ({ ...item, isDefault: isDefault ? item.key === offer.key : item.key === offer.key ? false : item.isDefault })),
                )
              }
            />
            <CheckboxField label="Enabled" tip="Turn this off to keep the supplier on file without using them for new orders." checked={offer.isEnabled} onChange={(isEnabled) => set("offers", form.offers.map((item) => (item.key === offer.key ? { ...item, isEnabled } : item)))} />
          </div>
        ))}
        <Button
          icon="add"
          variant="secondary"
          onClick={() =>
            set("offers", [
              ...form.offers,
              {
                key: lineKey(),
                supplierId: "",
                isDefault: form.offers.length === 0,
                supplierSku: "",
                supplierSku2: "",
                buyPriceExTax: "0",
                leadTimeDays: "0",
                notes: "",
                isEnabled: true,
                minimumOrderQuantity: "",
                orderMultiple: "",
                purchaseUnitName: "",
              },
            ])
          }
        >
          Add supplier
        </Button>
      </div>
    );
  }

  if (tab === "shops") {
    const shopLocations = soldLocationIds ? data.locations.filter((location) => soldLocationIds.includes(location.id)) : data.locations;
    if (shopLocations.length === 0) {
      return <p className="calc-line">This product is not sold at any location yet. Choose locations on the product's Locations tab.</p>;
    }
    return (
      <div className="form">
        <SectionError message={errors.shops} />
        {shopLocations.map((location) => {
          const shop = form.shops.find((item) => item.locationId === location.id) || blankShop(location.id);
          const patch = (values: Partial<ShopDraft>) => updateShop(form, location.id, values, set);
          return (
            <div className="line-card" key={location.id}>
              <p className="form-section">{location.name}</p>
              <SelectField
                label="Replenishment"
                tip="Reorder point orders a set quantity. Minimum and maximum keeps stock between two levels."
                value={shop.replenishmentMethod}
                options={SHOP_REPLENISH.map((item) => ({ value: item.value, label: item.label }))}
                onChange={(replenishmentMethod) => patch({ replenishmentMethod })}
              />
              {shop.replenishmentMethod === "reorder" ? (
                <div className="form-row">
                  <TextField label="Reorder point" placeholder="0" type="number" tip="Order more when stock falls to this number." value={shop.reorderPoint} onChange={(reorderPoint) => patch({ reorderPoint })} />
                  <TextField label="Reorder quantity" placeholder="0" type="number" tip="How many to order when stock hits the reorder point." value={shop.reorderQuantity} onChange={(reorderQuantity) => patch({ reorderQuantity })} />
                </div>
              ) : (
                <div className="form-row">
                  <TextField label="Minimum stock" placeholder="0" type="number" tip="The lowest quantity you want at this location." value={shop.minimumStock} onChange={(minimumStock) => patch({ minimumStock })} />
                  <TextField label="Maximum stock" placeholder="0" type="number" tip="The highest quantity you want at this location." value={shop.maximumStock} onChange={(maximumStock) => patch({ maximumStock })} />
                </div>
              )}
              <div className="form-row">
                <TextField label="Safety stock" placeholder="0" type="number" tip="Extra stock kept to cover late deliveries. Added to the reorder point." value={shop.safetyStock} onChange={(safetyStock) => patch({ safetyStock })} />
                <TextField
                  label="Presentation minimum"
                  placeholder="0"
                  type="number"
                  tip="Stock that must stay on display. Added to the minimum or reorder point."
                  isNew={isNewField("presentationMinimum")}
                  value={shop.presentationMinimum}
                  onChange={(presentationMinimum) => patch({ presentationMinimum })}
                />
                <TextField
                  label="Shelf capacity"
                  placeholder="0"
                  type="number"
                  tip="What the shelf holds. Reordering tops up to this when there is no maximum."
                  isNew={isNewField("shelfCapacity")}
                  value={shop.shelfCapacity}
                  onChange={(shelfCapacity) => patch({ shelfCapacity })}
                />
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  if (tab === "sku-pictures") {
    return (
      <div className="form">
        <PictureList
          title="Pictures"
          tip="Pictures of this version only, such as the navy colour. The product pictures stay on the product."
          images={form.images}
          error={errors.skuPictures}
          onChange={(images) => set("images", images)}
        />
      </div>
    );
  }

  if (tab === "store-prices") {
    return <StorePrices variantId={selfId} />;
  }

  if (tab === "prices") {
    return (
      <div className="form">
        <SectionError message={errors.prices} />
        {form.prices.map((price, index) => (
          <div className="line-card" key={price.key}>
            <div className="line-card-head">
              <p className="form-section">Special price {index + 1}</p>
              <button type="button" className="text-btn" onClick={() => set("prices", form.prices.filter((item) => item.key !== price.key))}>
                Remove
              </button>
            </div>
            <p className="form-subhead">Who gets this price</p>
            <div className="form-row">
              <SelectField label="Customer group" tip="Leave this as any group, or limit the price to one group such as staff or wholesale." value={price.customerGroupId} options={[{ value: "", label: "Any group" }, ...data.customerGroups.map((item) => ({ value: item.id, label: item.name }))]} onChange={(customerGroupId) => set("prices", form.prices.map((item) => (item.key === price.key ? { ...item, customerGroupId } : item)))} />
              <SelectField label="Channel" tip="Leave this as any channel, or limit the price to the till or the website." value={price.channelId} options={[{ value: "", label: "Any channel" }, ...data.channels.map((item) => ({ value: item.id, label: item.name }))]} onChange={(channelId) => set("prices", form.prices.map((item) => (item.key === price.key ? { ...item, channelId } : item)))} />
            </div>
            <p className="form-subhead">Price and when it applies</p>
            <TextField label="Price including tax" placeholder="0.00" type="number" tip="The special till price, with tax included. It is used only when the shop, group, channel, dates, or quantity match. Name at least one of those." value={price.priceIncTax} onChange={(priceIncTax) => set("prices", form.prices.map((item) => (item.key === price.key ? { ...item, priceIncTax } : item)))} />
            <div className="form-row">
              <TextField label="Starts" type="date" tip="The first day this price is used. Leave it empty to start straight away." value={price.startsOn} onChange={(startsOn) => set("prices", form.prices.map((item) => (item.key === price.key ? { ...item, startsOn } : item)))} />
              <TextField label="Ends" type="date" tip="The last day this price is used. Leave it empty to keep the price open." value={price.endsOn} onChange={(endsOn) => set("prices", form.prices.map((item) => (item.key === price.key ? { ...item, endsOn } : item)))} />
            </div>
            <div className="form-row">
              <TextField label="Minimum quantity" placeholder="0" type="number" tip="The price applies when the customer buys at least this many. Leave it empty for any quantity." value={price.minimumQuantity} onChange={(minimumQuantity) => set("prices", form.prices.map((item) => (item.key === price.key ? { ...item, minimumQuantity } : item)))} />
              <TextField label="Maximum quantity" placeholder="0" type="number" tip="The price applies when the customer buys no more than this many. Leave it empty for any quantity." value={price.maximumQuantity} onChange={(maximumQuantity) => set("prices", form.prices.map((item) => (item.key === price.key ? { ...item, maximumQuantity } : item)))} />
            </div>
            <TextField label="Quantity multiple" placeholder="0" type="number" tip="The customer must buy in multiples of this, such as 6 for a six-pack price." value={price.quantityMultiple} onChange={(quantityMultiple) => set("prices", form.prices.map((item) => (item.key === price.key ? { ...item, quantityMultiple } : item)))} />
          </div>
        ))}
        <Button
          variant="secondary"
          onClick={() =>
            set("prices", [
              ...form.prices,
              { key: lineKey(), customerGroupId: "", channelId: "", priceIncTax: "", startsOn: "", endsOn: "", minimumQuantity: "", maximumQuantity: "", quantityMultiple: "" },
            ])
          }
        >
          Add special price
        </Button>
      </div>
    );
  }

  if (tab === "units") {
    return (
      <div className="form">
        <p className="calc-line">Packs this version is bought or sold in. Each holds a number of {sellingName} units. A sold pack needs its own barcode. Units are set up in Settings › Units.</p>
        <SectionError message={errors.units} />
        {form.units.map((unit, index) => {
          const picked = unitById(data.units, unit.unitId);
          const fixed = fixedQuantity(picked, sellingUnit);
          return (
          <div className="line-card" key={unit.key}>
            <div className="line-card-head">
              <p className="form-section">{unit.name.trim() || `Unit ${index + 1}`}</p>
              <button type="button" className="text-btn" onClick={() => set("units", form.units.filter((item) => item.key !== unit.key))}>
                Remove
              </button>
            </div>
            <div className="form-row">
              <SelectField
                label="Unit"
                value={unit.unitId}
                placeholder="Choose a unit"
                options={unitChoices(data.units, unit.unitId, (item) => item.id !== form.sellingUnitId)}
                onChange={(unitId) => {
                  const next = unitById(data.units, unitId);
                  const quantity = fixedQuantity(next, sellingUnit);
                  updateUnit(form, unit.key, { unitId, name: next?.name || "", baseQuantity: quantity == null ? unit.baseQuantity : String(quantity) }, set);
                }}
              />
              {fixed != null ? (
                <Calc label={`Quantity of ${sellingName}`} value={quantityText(fixed)} />
              ) : (
                <TextField label={`Quantity of ${sellingName}`} placeholder="12" type="number" value={unit.baseQuantity} onChange={(baseQuantity) => updateUnit(form, unit.key, { baseQuantity }, set)} />
              )}
            </div>
            <div className="check-grid">
              <CheckboxField label="Bought in this unit" checked={unit.isPurchaseUnit} onChange={(isPurchaseUnit) => updateUnit(form, unit.key, { isPurchaseUnit }, set)} />
              <CheckboxField label="Sold in this unit" checked={unit.isSellUnit} onChange={(isSellUnit) => updateUnit(form, unit.key, { isSellUnit }, set)} />
            </div>
            <div className="form-row">
              {unit.isSellUnit ? (
                <TextField label="Selling price including tax" placeholder="0.00" type="number" value={unit.sellPriceIncTax} onChange={(sellPriceIncTax) => updateUnit(form, unit.key, { sellPriceIncTax }, set)} />
              ) : null}
              {unit.isPurchaseUnit ? (
                <TextField label="Supplier cost excluding tax" placeholder="0.00" type="number" value={unit.supplierCostExTax} onChange={(supplierCostExTax) => updateUnit(form, unit.key, { supplierCostExTax }, set)} />
              ) : null}
            </div>
            {unit.isPurchaseUnit && Number(unit.supplierCostExTax) > 0 && Number(unit.baseQuantity) > 0 ? (
              <Calc label={`Cost per ${sellingName}`} value={moneyText(Number(unit.supplierCostExTax) / Number(fixed ?? unit.baseQuantity))} />
            ) : null}
          </div>
          );
        })}
        <Button variant="secondary" onClick={() => set("units", [...form.units, emptyUnit()])}>
          Add unit
        </Button>
      </div>
    );
  }

  if (tab === "pallet") {
    return (
      <div className="form">
        <div className="form-row">
          <TextField label="Cases per layer" placeholder="0" type="number" value={form.casesPerLayer} error={errors.casesPerLayer} onChange={(value) => set("casesPerLayer", value)} />
          <TextField label="Layers per pallet" placeholder="0" type="number" value={form.layersPerPallet} error={errors.layersPerPallet} onChange={(value) => set("layersPerPallet", value)} />
        </div>
        <Calc label="Units per pallet" value={perPallet > 0 ? quantityText(perPallet) : "Give the default supplier a purchase unit, such as Carton"} />
      </div>
    );
  }

  if (tab === "sku-industry") {
    return (
      <IndustryFields
        fields={data.industryFields}
        industryName={data.industry?.name}
        level="variant"
        values={form.industry}
        error={errors.skuIndustry}
        emptyText="No version-level industry fields are set up."
        onChange={(industry) => set("industry", industry)}
      />
    );
  }

  if (tab === "batches") {
    return productId && selfId ? <BatchList productId={productId} variantId={selfId} data={data} /> : <p className="calc-line">Save this version first, then record its batches.</p>;
  }

  if (tab === "serials") {
    return productId && selfId ? <SerialList productId={productId} variantId={selfId} data={data} /> : <p className="calc-line">Save this version first, then record its serial numbers.</p>;
  }

  if (tab === "pack-break") {
    return (
      <div className="form">
        <SectionError message={errors.pack} />
        <CheckboxField
          label="This SKU breaks open into another SKU"
          tip="For a carton that is opened into singles, such as a box of six."
          checked={form.pack.enabled}
          onChange={(enabled) => set("pack", { ...form.pack, enabled })}
        />
        {form.pack.enabled ? (
          <>
            {form.pack.label ? <p className="calc-line">Inside: <strong>{form.pack.label}</strong></p> : null}
            <SkuSearch
              label="Single inside the pack"
              tip="The SKU that comes out when this pack is opened."
              excludeId={selfId}
              onPick={(hit) => set("pack", { ...form.pack, enabled: true, innerVariantId: hit.id, label: `${hit.sku} · ${hit.name}` })}
            />
            <TextField label="Quantity inside" placeholder="1" type="number" tip="How many singles are inside this pack." value={form.pack.amount} onChange={(amount) => set("pack", { ...form.pack, amount })} />
          </>
        ) : null}
      </div>
    );
  }

  if (tab === "kit-lines" && showKit) {
    return (
      <div className="form">
        <SectionError message={errors.kit} />
        {form.kit.map((line) => (
          <div className="line-card" key={line.key}>
            <div className="line-card-head">
              <p className="form-section">{line.label}</p>
              <button type="button" className="text-btn" onClick={() => set("kit", form.kit.filter((item) => item.key !== line.key))}>
                Remove
              </button>
            </div>
            <TextField label="Quantity" placeholder="1" type="number" tip="How many of this SKU go into the kit." value={line.quantity} onChange={(quantity) => set("kit", form.kit.map((item) => (item.key === line.key ? { ...item, quantity } : item)))} />
          </div>
        ))}
        <SkuSearch
          label="Add a SKU to the kit"
          tip="Search for a SKU that belongs inside this kit. A kit cannot contain itself."
          excludeId={selfId}
          onPick={(hit) => {
            if (form.kit.some((line) => line.componentVariantId === hit.id)) {
              return;
            }
            set("kit", [...form.kit, { key: lineKey(), componentVariantId: hit.id, label: `${hit.sku} · ${hit.name}`, quantity: "1" }]);
          }}
        />
      </div>
    );
  }

  return (
    <div className="form">
      <div className="form-row">
        <TextField label="SKU" placeholder="SKU" value={form.sku} autoFocus maxLength={100} tip="The code for this exact version. Each version has its own code." error={errors.sku} onChange={(value) => set("sku", value)} />
        <TextField label="Receipt name" placeholder="Receipt name" value={form.shortDescription} maxLength={200} tip="The short name printed on the receipt." error={errors.shortDescription} onChange={(value) => set("shortDescription", value)} />
      </div>
      {showPlu ? (
        <TextField label="PLU" placeholder="4011" value={form.plu} maxLength={6} tip="The four or five digit produce code typed at the till or the scale." error={errors.plu} onChange={(value) => set("plu", value)} />
      ) : null}
      <SectionError message={errors.choices} />
      {attributes.map((attribute) => {
        const selected = form.choices.find((choice) => choice.attributeId === attribute.id)?.attributeValueId || "";
        return (
          <SelectField
            key={attribute.id}
            label={attribute.name}
            value={selected}
            tip="Which choice this version is. Small and Large are different versions."
            options={[{ value: "", label: "No choice" }, ...attribute.values.map((value) => ({ value: value.id, label: value.value }))]}
            onChange={(attributeValueId) => {
              const rest = form.choices.filter((choice) => choice.attributeId !== attribute.id);
              set("choices", attributeValueId ? [...rest, { attributeId: attribute.id, attributeValueId }] : rest);
            }}
          />
        );
      })}
      <div className="check-grid">
        <CheckboxField label="Active" tip="Turn this off to hide this version from sale." checked={form.isActive} onChange={(value) => set("isActive", value)} />
        <CheckboxField label="Sell in store" tip="Offer this version on the in-store till." checked={form.sellInStore} onChange={(value) => set("sellInStore", value)} />
        <CheckboxField label="Sell online" tip="Offer this version on the website." checked={form.sellOnline} onChange={(value) => set("sellOnline", value)} />
      </div>
    </div>
  );
}

function blankShop(locationId: string): ShopDraft {
  return {
    key: lineKey(),
    locationId,
    replenishmentMethod: "reorder",
    reorderPoint: "",
    reorderQuantity: "",
    minimumStock: "",
    maximumStock: "",
    safetyStock: "",
    presentationMinimum: "",
    shelfCapacity: "",
  };
}

function updateShop(form: SkuForm, locationId: string, patch: Partial<ShopDraft>, set: <K extends keyof SkuForm>(key: K, value: SkuForm[K]) => void) {
  const exists = form.shops.some((shop) => shop.locationId === locationId);
  set(
    "shops",
    exists ? form.shops.map((shop) => (shop.locationId === locationId ? { ...shop, ...patch } : shop)) : [...form.shops, { ...blankShop(locationId), ...patch }],
  );
}

function updateUnit(form: SkuForm, unitKey: string, patch: Partial<SkuForm["units"][number]>, set: <K extends keyof SkuForm>(key: K, value: SkuForm[K]) => void) {
  set(
    "units",
    form.units.map((unit) => (unit.key === unitKey ? { ...unit, ...patch } : unit)),
  );
}

function unitPriceText(price: number, netContent: number, factor: number | null, basis: UnitPriceBasisOption | undefined) {
  if (!basis || factor == null || !(factor > 0) || !(price > 0) || !(netContent > 0)) {
    return "—";
  }
  return `${moneyText((price / (netContent * factor)) * basis.amount)} ${basis.label}`;
}
