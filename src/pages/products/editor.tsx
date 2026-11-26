import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { EditorScreen } from "../../components/catalogue/EditorScreen";
import { ConfirmDialog, ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { useFeatureAccess } from "../../hooks/useFeatureAccess";
import { emptyProductFormData, getProductFormData, type AttributeOption, type ProductFormData } from "../../services/formDataApi";
import {
  createProduct,
  createVariant,
  deleteProduct,
  deleteVariant,
  getProduct,
  getVariant,
  updateProduct,
  updateVariant,
  type ProductComponent,
  type ProductVariantSummary,
} from "../../services/productApi";
import { ProductTab } from "./ProductTab";
import { SkuTab } from "./SkuTab";
import {
  defaultTaxClassId,
  attributesFromFormData,
  buildProduct,
  buildSku,
  businessIndustryFields,
  emptyProduct,
  defaultUnitId,
  emptySku,
  unitCatalogue,
  firstInvalidMessage,
  firstInvalidTab,
  focusForServerMessage,
  revealFormError,
  productFromRecord,
  sellingLocationIds,
  productTabs,
  quickSeed,
  SHARED_TABS,
  skuFromRecord,
  type AttributeDraft,
  type ProductForm,
  type SkuForm,
} from "./model";

export default function ProductEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const location = useLocation();
  const seed = id ? null : quickSeed(location.state);
  const [productId, setProductId] = useState(id);
  const [data, setData] = useState<ProductFormData>(emptyProductFormData);
  const [form, setForm] = useState<ProductForm>(() => seed?.product ?? emptyProduct());
  const [attributes, setAttributes] = useState<AttributeDraft[]>([]);
  const [sku, setSku] = useState<SkuForm>(() => seed?.sku ?? emptySku());
  const [skuId, setSkuId] = useState<string>();
  const [variants, setVariants] = useState<ProductVariantSummary[]>([]);
  const [kit, setKit] = useState<Array<ProductComponent & { id: string; sku: string; name: string }>>([]);
  const [kitSkuId, setKitSkuId] = useState<string>();
  const [tab, setTab] = useState("details");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formDataReady, setFormDataReady] = useState(false);
  const [recordReady, setRecordReady] = useState(!id);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [confirmProduct, setConfirmProduct] = useState(false);
  const [confirmSku, setConfirmSku] = useState<ProductVariantSummary | null>(null);
  const ready = formDataReady && recordReady;
  const access = useFeatureAccess();
  const scopedData = useMemo(() => ({ ...data, industryFields: businessIndustryFields(data.industryFields, access) }), [access, data]);
  const hasIndustryFields = scopedData.industryFields.some((field) =>
    form.classification === "standard" ? field.appliesTo === "product" || field.appliesTo === "variant" : field.appliesTo === "product",
  );
  const tabs = productTabs(form.classification, form.itemType, { access, hasIndustryFields });

  useEffect(() => {
    if (!tabs.some((item) => item.id === tab)) {
      setTab("details");
    }
  }, [form.classification, form.itemType, tab, tabs]);

  const [searchParams] = useSearchParams();
  const askedTab = useRef(searchParams.get("tab"));
  useEffect(() => {
    if (ready && askedTab.current) {
      const wanted = askedTab.current;
      askedTab.current = null;
      if (tabs.some((item) => item.id === wanted)) {
        setTab(wanted);
      }
    }
  }, [ready, tabs]);

  useEffect(() => {
    let live = true;
    getProductFormData()
      .then((result) => {
        if (!live) {
          return;
        }
        setData(result);
        setAttributes(attributesFromFormData(result));
        setSku((current) => ({
          ...current,
          taxClassId: current.taxClassId || defaultTaxClassId(result),
          sellingUnitId: current.sellingUnitId || defaultUnitId(result.units),
        }));
        setFormDataReady(true);
      })
      .catch((error) => {
        if (live) {
          toast.error(readApiError(error));
          setFormDataReady(true);
        }
      });
    return () => {
      live = false;
    };
  }, [toast]);

  useEffect(() => {
    if (!id) {
      return;
    }
    let live = true;
    getProduct(id)
      .then(async (record) => {
        if (!live) {
          return;
        }
        setForm(productFromRecord(record));
        setVariants(record.variants);
        const first = record.variants[0];
        if (record.classification === "standard" && first) {
          const variant = await getVariant(record.id, first.id);
          if (!live) {
            return;
          }
          setSku(skuFromRecord(variant));
          setSkuId(variant.id);
        }
        if (record.classification === "composite" && first) {
          const variant = await getVariant(record.id, first.id);
          if (!live) {
            return;
          }
          setKit(variant.components);
          setKitSkuId(variant.id);
        }
        setRecordReady(true);
      })
      .catch((error) => {
        if (!live) {
          return;
        }
        toast.error(readApiError(error));
        navigate("/products");
      });
    return () => {
      live = false;
    };
  }, [id, navigate, toast]);

  function submit() {
    const product = buildProduct(form, attributes, scopedData.industryFields);
    const includeSku = form.classification === "standard";
    const variant = includeSku ? buildSku(sku, skuId, scopedData.industryFields, unitCatalogue(data)) : { request: null, errors: {} };
    const next = { ...product.errors, ...variant.errors };
    setErrors(next);
    if (Object.keys(next).length > 0) {
      const nextTab = firstInvalidTab(next, tabs);
      setTab(nextTab);
      toast.error(firstInvalidMessage(next, nextTab));
      revealFormError();
      return;
    }

    setSaving(true);
    const saveProduct = productId ? updateProduct(productId, product.request) : createProduct(product.request);
    saveProduct
      .then(async (saved) => {
        setProductId(saved.id);
        if (includeSku && variant.request) {
          if (skuId) {
            await updateVariant(saved.id, skuId, variant.request);
          } else {
            const created = await createVariant(saved.id, variant.request);
            setSkuId(created.id);
          }
          toast.success(productId ? "Product updated." : "Product saved.");
          navigate("/products");
          return;
        }
        toast.success(productId ? "Product updated." : "Product saved.");
        if (!id) {
          navigate(`/products/${saved.id}`);
          return;
        }
        setVariants(saved.variants);
        setSaving(false);
      })
      .catch((error) => {
        const message = readApiError(error);
        const focus = focusForServerMessage(message, tabs);
        if (focus.tab) {
          setTab(focus.tab);
        }
        if (focus.field) {
          setErrors({ [focus.field]: message });
          revealFormError();
        }
        toast.error(message);
        setSaving(false);
      });
  }

  async function removeProduct() {
    if (!productId) {
      return;
    }
    setRemoving(true);
    try {
      if (variants.length === 1) {
        await deleteVariant(productId, variants[0].id);
      } else if (skuId) {
        await deleteVariant(productId, skuId);
      }
      await deleteProduct(productId);
      toast.success("Product deleted.");
      navigate("/products");
    } catch (error) {
      toast.error(readApiError(error));
      setRemoving(false);
      setConfirmProduct(false);
    }
  }

  async function removeSku() {
    if (!id || !confirmSku) {
      return;
    }
    setRemoving(true);
    try {
      await deleteVariant(id, confirmSku.id);
      toast.success("SKU deleted.");
      setVariants((current) => current.filter((item) => item.id !== confirmSku.id));
      if (skuId === confirmSku.id) {
        setSku({ ...emptySku(), taxClassId: defaultTaxClassId(data), sellingUnitId: defaultUnitId(data.units) });
        setSkuId(undefined);
      }
      if (kitSkuId === confirmSku.id) {
        setKit([]);
        setKitSkuId(undefined);
      }
      setConfirmSku(null);
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setRemoving(false);
    }
  }

  if (!ready) {
    return <ScreenLoader label="Loading product" />;
  }

  const standard = form.classification === "standard";
  const skuOnlyTab = standard && ["item", "price", "cost", "stock"].includes(tab);
  const sharedTab = standard && SHARED_TABS.includes(tab);
  const choiceAttributes: AttributeOption[] = data.attributes.filter((item) => item.createsVariants);
  const skuPane = (
    <SkuTab tab={tab} form={sku} errors={errors} data={scopedData} attributes={choiceAttributes} selfId={skuId} productId={productId} showKit={false} soldLocationIds={sellingLocationIds(form, data.locationGroups, data.locations)} onChange={setSku} />
  );
  const productPane = (
    <ProductTab
      tab={tab}
      form={form}
      attributes={attributes}
      errors={errors}
      data={scopedData}
      productId={productId}
      variants={variants}
      kit={kit}
      kitSkuId={kitSkuId}
      onChange={setForm}
      onAttributes={setAttributes}
      onDeleteSku={setConfirmSku}
    />
  );

  return (
    <>
      <EditorScreen
        title={form.name.trim() || (id ? "Edit product" : "Add product")}
        context={form.classification === "standard" && sku.sku.trim() ? `SKU · ${sku.sku.trim()}` : undefined}
        backTo="/products"
        backLabel="Products"
        saving={saving}
        saveLabel="Save"
        onSubmit={submit}
        onDelete={productId ? () => setConfirmProduct(true) : undefined}
        tabs={tabs}
        tab={tab}
        onTab={setTab}
      >
        {skuOnlyTab ? skuPane : null}
        {sharedTab ? (
          <div className="form">
            {productPane}
            {skuPane}
          </div>
        ) : null}
        {!skuOnlyTab && !sharedTab ? productPane : null}
      </EditorScreen>
      <ConfirmDialog
        open={confirmProduct}
        title="Delete product"
        message="Delete this product? One SKU is removed with it. If there are several, delete those SKUs first."
        confirmLabel="Delete"
        busy={removing}
        onConfirm={removeProduct}
        onClose={() => setConfirmProduct(false)}
      />
      <ConfirmDialog
        open={Boolean(confirmSku)}
        title="Delete SKU"
        message={confirmSku ? `Delete ${confirmSku.sku}? This stays blocked while stock, a kit, or a pack still uses it.` : ""}
        confirmLabel="Delete"
        busy={removing}
        onConfirm={removeSku}
        onClose={() => setConfirmSku(null)}
      />
    </>
  );
}
