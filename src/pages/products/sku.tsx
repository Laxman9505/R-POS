import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { EditorScreen } from "../../components/catalogue/EditorScreen";
import { ConfirmDialog, ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { useFeatureAccess } from "../../hooks/useFeatureAccess";
import { emptyProductFormData, getProductFormData, type AttributeOption, type ProductFormData } from "../../services/formDataApi";
import { createVariant, deleteVariant, getProduct, getVariant, updateVariant } from "../../services/productApi";
import { SkuTab } from "./SkuTab";
import { buildSku, businessIndustryFields, defaultTaxClassId, defaultUnitId, emptySku, firstInvalidMessage, firstInvalidTab, focusForServerMessage, revealFormError, sellingLocationIds, skuFromRecord, skuTabs, unitCatalogue, type SkuForm } from "./model";

export default function SkuEditor() {
  const { productId, skuId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [data, setData] = useState<ProductFormData>(emptyProductFormData);
  const [form, setForm] = useState<SkuForm>(emptySku());
  const [classification, setClassification] = useState("variant");
  const [productName, setProductName] = useState("");
  const [soldLocationIds, setSoldLocationIds] = useState<string[] | null>(null);
  const [tab, setTab] = useState("item");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const backTo = `/products/${productId}`;
  const access = useFeatureAccess();
  const scopedData = useMemo(() => ({ ...data, industryFields: businessIndustryFields(data.industryFields, access) }), [access, data]);
  const tabs = skuTabs(classification, { access, hasIndustryFields: scopedData.industryFields.some((field) => field.appliesTo === "variant") });

  useEffect(() => {
    if (!productId) {
      return;
    }
    let live = true;
    Promise.all([getProductFormData(), getProduct(productId), skuId ? getVariant(productId, skuId) : Promise.resolve(null)])
      .then(([formData, product, variant]) => {
        if (!live) {
          return;
        }
        setData(formData);
        setClassification(product.classification);
        setProductName(product.name);
        setSoldLocationIds(sellingLocationIds(product, formData.locationGroups, formData.locations));
        if (variant) {
          setForm(skuFromRecord(variant));
        } else {
          setForm((current) => ({ ...current, taxClassId: defaultTaxClassId(formData), sellingUnitId: defaultUnitId(formData.units) }));
        }
        setReady(true);
      })
      .catch((error) => {
        if (!live) {
          return;
        }
        toast.error(readApiError(error));
        navigate(productId ? `/products/${productId}` : "/products");
      });
    return () => {
      live = false;
    };
  }, [navigate, productId, skuId, toast]);

  useEffect(() => {
    if (!tabs.some((item) => item.id === tab)) {
      setTab("item");
    }
  }, [tab, tabs]);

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

  function submit() {
    if (!productId) {
      return;
    }
    const built = buildSku(form, skuId, scopedData.industryFields, unitCatalogue(data));
    setErrors(built.errors);
    if (Object.keys(built.errors).length > 0) {
      const nextTab = firstInvalidTab(built.errors, tabs);
      setTab(nextTab);
      toast.error(firstInvalidMessage(built.errors, nextTab));
      revealFormError();
      return;
    }
    setSaving(true);
    const save = skuId ? updateVariant(productId, skuId, built.request) : createVariant(productId, built.request);
    save
      .then(() => {
        toast.success(skuId ? "SKU updated." : "SKU saved.");
        navigate(backTo);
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

  async function remove() {
    if (!productId || !skuId) {
      return;
    }
    setRemoving(true);
    try {
      await deleteVariant(productId, skuId);
      toast.success("SKU deleted.");
      navigate(backTo);
    } catch (error) {
      toast.error(readApiError(error));
      setRemoving(false);
      setConfirm(false);
    }
  }

  if (!ready) {
    return <ScreenLoader label="Loading SKU" />;
  }

  const choiceAttributes: AttributeOption[] = data.attributes.filter((item) => item.createsVariants);

  return (
    <>
      <EditorScreen
        title={productName || "Product"}
        context={form.sku.trim() ? `SKU · ${form.sku.trim()}${form.shortDescription.trim() ? ` · ${form.shortDescription.trim()}` : ""}` : "New SKU"}
        backTo={backTo}
        backLabel="Product"
        saving={saving}
        saveLabel="Save"
        onSubmit={submit}
        onDelete={skuId ? () => setConfirm(true) : undefined}
        tabs={tabs}
        tab={tab}
        onTab={setTab}
      >
        <SkuTab
          tab={tab}
          form={form}
          errors={errors}
          data={scopedData}
          attributes={choiceAttributes}
          selfId={skuId}
          productId={productId}
          showKit={classification === "composite"}
          soldLocationIds={soldLocationIds}
          onChange={setForm}
        />
      </EditorScreen>
      <ConfirmDialog
        open={confirm}
        title="Delete SKU"
        message="Delete this SKU? This stays blocked while stock, a kit, or a pack still uses it."
        confirmLabel="Delete"
        busy={removing}
        onConfirm={remove}
        onClose={() => setConfirm(false)}
      />
    </>
  );
}
