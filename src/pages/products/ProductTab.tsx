import { Link, useNavigate } from "react-router-dom";
import { Button, CheckboxField, SelectField, TextAreaField, TextField } from "../../components/form-items";
import { RowActions } from "../../components/catalogue/RowActions";
import { StatusBadge } from "../../components/ui";
import { FEATURE_MAP, filterOptions } from "../../constants/featureMap";
import { useFeatureAccess } from "../../hooks/useFeatureAccess";
import type { ProductFormData } from "../../services/formDataApi";
import type { ProductComponent, ProductVariantSummary } from "../../services/productApi";
import { SectionError } from "./bits";
import { PictureList } from "./PictureList";
import { ProductInventoryTab } from "./ProductInventoryTab";
import { ProductLocationsTab } from "./ProductLocationsTab";
import {
  CLASSIFICATIONS,
  lineKey,
  moneyText,
  type AttributeDraft,
  type ProductForm,
} from "./model";

type ProductTabProps = {
  tab: string;
  form: ProductForm;
  attributes: AttributeDraft[];
  errors: Record<string, string>;
  data: ProductFormData;
  productId?: string;
  variants: ProductVariantSummary[];
  kit: Array<ProductComponent & { id: string; sku: string; name: string }>;
  kitSkuId?: string;
  onChange: (form: ProductForm) => void;
  onAttributes: (attributes: AttributeDraft[]) => void;
  onDeleteSku: (sku: ProductVariantSummary) => void;
};

export function ProductTab({
  tab,
  form,
  attributes,
  errors,
  data,
  productId,
  variants,
  kit,
  kitSkuId,
  onChange,
  onAttributes,
  onDeleteSku,
}: ProductTabProps) {
  const navigate = useNavigate();
  const access = useFeatureAccess();

  function set<K extends keyof ProductForm>(key: K, value: ProductForm[K]) {
    onChange({ ...form, [key]: value });
  }

  const stylePictures = (
    <PictureList
      title="Pictures"
      tip="Pictures shared by every version of this product. Uploads are stored in your POSApt media library."
      images={form.images}
      error={errors.pictures}
      onChange={(images) => set("images", images)}
    />
  );

  if (["industry", "traceability", "scale", "online", "governance"].includes(tab)) {
    return <ProductInventoryTab tab={tab} form={form} errors={errors} data={data} onChange={onChange} />;
  }

  if (tab === "locations") {
    return <ProductLocationsTab form={form} errors={errors} data={data} onChange={onChange} />;
  }

  if (tab === "attributes") {
    return (
      <div className="form">
        <p className="calc-line">Add a name, such as Size, then its choices, such as Small and Large. These are shared by the business. Each version picks one choice on its own page.</p>
        <SectionError message={errors.attributes} />
        {attributes.map((attribute) => (
          <div className="line-card" key={attribute.key}>
            <div className="line-card-head">
              <p className="form-section">{attribute.name || "Attribute"}</p>
              {data.attributes.some((item) => item.id === attribute.key) ? null : (
                <button type="button" className="text-btn" onClick={() => onAttributes(attributes.filter((item) => item.key !== attribute.key))}>
                  Remove
                </button>
              )}
            </div>
            <TextField
              label="Name"
              placeholder="Attribute name"
              tip="The heading, such as Size or Colour."
              value={attribute.name}
              maxLength={100}
              onChange={(name) => onAttributes(attributes.map((item) => (item.key === attribute.key ? { ...item, name } : item)))}
            />
            <CheckboxField
              label="Creates variants"
              tip="Turn this on when each choice is its own version, such as Small and Large."
              checked={attribute.createsVariants}
              onChange={(createsVariants) => onAttributes(attributes.map((item) => (item.key === attribute.key ? { ...item, createsVariants } : item)))}
            />
            <div className="chip-row">
              {attribute.values.map((value) => (
                <span className="chip" key={value}>
                  {value}
                  {attribute.savedValues.some((entry) => entry.toLowerCase() === value.toLowerCase()) ? null : (
                    <button
                      type="button"
                      aria-label={`Remove ${value}`}
                      onClick={() =>
                        onAttributes(attributes.map((item) => (item.key === attribute.key ? { ...item, values: item.values.filter((entry) => entry !== value) } : item)))
                      }
                    >
                      ×
                    </button>
                  )}
                </span>
              ))}
            </div>
            <div className="form-row">
              <TextField
                label="Add a choice"
                placeholder="Choice"
                tip="One value under that heading, such as Small or Red."
                value={attribute.nextValue}
                maxLength={100}
                onChange={(nextValue) => onAttributes(attributes.map((item) => (item.key === attribute.key ? { ...item, nextValue } : item)))}
              />
              <div className="line-action">
                <Button
                  variant="secondary"
                  onClick={() => {
                    const value = attribute.nextValue.trim();
                    if (!value || attribute.values.some((entry) => entry.toLowerCase() === value.toLowerCase())) {
                      return;
                    }
                    onAttributes(
                      attributes.map((item) => (item.key === attribute.key ? { ...item, values: [...item.values, value], nextValue: "" } : item)),
                    );
                  }}
                >
                  Add choice
                </Button>
              </div>
            </div>
          </div>
        ))}
        <Button
          variant="secondary"
          onClick={() => onAttributes([...attributes, { key: lineKey(), name: "", createsVariants: true, values: [], savedValues: [], nextValue: "" }])}
        >
          Add attribute
        </Button>
      </div>
    );
  }

  if (tab === "skus") {
    return (
      <div className="form">
        <p className="calc-line">Each row is one version, with its own code and price. Open a row to set the price, stock, and the choices such as Small.</p>
        {productId ? (
          <Link className="text-btn" to={`/products/${productId}/skus/new`}>
            Add SKU
          </Link>
        ) : (
          <p className="calc-line">Save the product, then add each version.</p>
        )}
        {variants.length === 0 ? (
          <p className="calc-line">No SKUs yet.</p>
        ) : (
          <div className="mini-table">
            <table className="record-table">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Receipt name</th>
                  <th>Price</th>
                  <th>Active</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {variants.map((sku) => (
                  <tr key={sku.id}>
                    <td>{sku.sku}</td>
                    <td>{sku.shortDescription}</td>
                    <td>{moneyText(sku.sellPriceIncTax)}</td>
                    <td><StatusBadge active={sku.isActive} /></td>
                    <td>
                      <RowActions
                        onEdit={() => {
                          if (productId) {
                            navigate(`/products/${productId}/skus/${sku.id}`);
                          }
                        }}
                        onDelete={() => onDeleteSku(sku)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  if (tab === "kit") {
    return (
      <div className="form">
        {!productId ? <p className="calc-line">Save the product, then add the kit SKU.</p> : null}
        {productId && !kitSkuId ? (
          <Link className="text-btn" to={`/products/${productId}/skus/new`}>
            Add the kit SKU
          </Link>
        ) : null}
        {kitSkuId && productId ? (
          <Link className="text-btn" to={`/products/${productId}/skus/${kitSkuId}`}>
            Edit kit
          </Link>
        ) : null}
        {kit.length === 0 ? (
          <p className="calc-line">No kit lines yet.</p>
        ) : (
          kit.map((line) => (
            <p className="calc-line" key={line.id}>
              {line.sku} · {line.name}: <strong>{line.quantity}</strong>
            </p>
          ))
        )}
      </div>
    );
  }

  const categories = data.categories.map((item) => ({
    value: item.id,
    label: item.parentName ? `${item.parentName} / ${item.name}` : item.name,
  }));

  return (
    <div className="form">
      <TextField label="Name" placeholder="Product name" value={form.name} autoFocus maxLength={200} error={errors.name} onChange={(value) => set("name", value)} />
      <TextAreaField label="Description" placeholder="Describe this product" value={form.description} maxLength={8000} error={errors.description} onChange={(value) => set("description", value)} />
      <div className="form-row">
        <TextField label="Item code" placeholder="Item code" value={form.styleCode} maxLength={100} tip="A code for the whole item, shared by every version. Imports match items by this code." error={errors.styleCode} onChange={(value) => set("styleCode", value)} />
        <SelectField
          label="Type"
          placeholder="Select a type"
          tip="Standard is one version. Variant is several versions, such as sizes. Composite is a kit of other SKUs."
          value={form.classification}
          options={filterOptions(access, FEATURE_MAP.products.options.classification, CLASSIFICATIONS, form.classification)}
          error={errors.classification}
          onChange={(value) => set("classification", value)}
        />
      </div>
      <div className="form-row">
        <SelectField
          label="Status"
          tip="Draft and archived products are not sold. Discontinued products sell through and are not reordered."
          value={form.status}
          options={data.options.statuses}
          error={errors.status}
          onChange={(value) => set("status", value)}
        />
        <SelectField
          label="Item type"
          tip="Weighted and variable-price items add the Scale & prepack tab."
          value={form.itemType}
          options={filterOptions(access, FEATURE_MAP.products.options.itemType, data.options.itemTypes, form.itemType)}
          error={errors.itemType}
          onChange={(value) => set("itemType", value)}
        />
      </div>
      <div className="form-row">
        <SelectField
          label="Category"
          placeholder="Select a category"
          value={form.categoryId}
          options={categories}
          error={errors.categoryId}
          onChange={(value) => set("categoryId", value)}
        />
        <SelectField
          label="Brand"
          value={form.brandId}
          options={[{ value: "", label: "No brand" }, ...data.brands.map((item) => ({ value: item.id, label: item.name }))]}
          error={errors.brandId}
          onChange={(value) => set("brandId", value)}
        />
      </div>
      <TextField
        label="Web address"
        placeholder="everyday-candle"
        value={form.handle}
        maxLength={200}
        tip="The link name on your website. It is stored in lower case."
        hint="Leave this empty if this product has no web address."
        error={errors.handle}
        onChange={(value) => set("handle", value)}
      />
      <div className="form-row">
        <TextField label="Collection" placeholder="Collection or range" value={form.collection} maxLength={120} error={errors.collection} onChange={(value) => set("collection", value)} />
        <TextField label="Video address" placeholder="https://" value={form.videoUrl} maxLength={500} error={errors.videoUrl} onChange={(value) => set("videoUrl", value)} />
      </div>
      <div className="check-grid">
        <CheckboxField label="Track stock" tip="Count how many you have. Sales and deliveries will change the count later." checked={form.trackStock} onChange={(value) => set("trackStock", value)} />
        <CheckboxField label="Allow negative stock" tip="Let the till sell this product when the count is at zero." checked={form.negativeStockAllowed} onChange={(value) => set("negativeStockAllowed", value)} />
      </div>
      <SectionError message={errors.tags} />
      <div className="chip-row">
        {form.tags.map((tag) => (
          <span className="chip" key={tag}>
            {tag}
            <button type="button" aria-label={`Remove ${tag}`} onClick={() => set("tags", form.tags.filter((item) => item !== tag))}>
              ×
            </button>
          </span>
        ))}
      </div>
      <div className="form-row">
        <TextField label="Tag" placeholder="Tag" value={form.nextTag} maxLength={100} tip="A short label for finding this product later." onChange={(value) => set("nextTag", value)} />
        <div className="line-action">
          <Button
            variant="secondary"
            onClick={() => {
              const tag = form.nextTag.trim();
              if (!tag || form.tags.some((item) => item.toLowerCase() === tag.toLowerCase())) {
                return;
              }
              onChange({ ...form, tags: [...form.tags, tag], nextTag: "" });
            }}
          >
            Add tag
          </Button>
        </div>
      </div>
      {data.tags.length > 0 ? (
        <div className="chip-row">
          {data.tags
            .filter((tag) => !form.tags.some((item) => item.toLowerCase() === tag.name.toLowerCase()))
            .map((tag) => (
              <button key={tag.id} type="button" className="chip chip-button" onClick={() => set("tags", [...form.tags, tag.name])}>
                {tag.name}
              </button>
            ))}
        </div>
      ) : null}
      {stylePictures}
    </div>
  );
}
