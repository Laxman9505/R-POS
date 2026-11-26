import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { EditorScreen } from "../../components/catalogue/EditorScreen";
import { CheckboxField, SelectField, TextAreaField, TextField } from "../../components/form-items";
import { ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { emptyHeadOfficeFormData, getHeadOfficeFormData, type HeadOfficeFormData } from "../../services/formDataApi";
import { createPriceBook, getPriceBook, savePriceMatrix, updatePriceBook, type PriceMatrixChange } from "../../services/priceBookApi";
import { BOOK_SCOPES, PRICE_ZONE, type MatrixDrafts } from "./model";
import { PriceMatrix } from "./PriceMatrix";

const BACK = "/head-office/price-books";
const TABS = [
  { id: "details", label: "Details" },
  { id: "prices", label: "SKU prices" },
];

export default function PriceBookEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { state } = useLocation();
  const [data, setData] = useState<HeadOfficeFormData>(emptyHeadOfficeFormData);
  const [name, setName] = useState("");
  const [scope, setScope] = useState<string>("zone");
  const [groupId, setGroupId] = useState("");
  const [locationId, setLocationId] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [description, setDescription] = useState("");
  const [tab, setTab] = useState((state as { tab?: string } | null)?.tab || "details");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [drafts, setDrafts] = useState<MatrixDrafts>({});
  const [reason, setReason] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const changed = Object.keys(drafts).length;

  useEffect(() => {
    let live = true;
    setReady(false);
    Promise.all([getHeadOfficeFormData(), id ? getPriceBook(id) : Promise.resolve(null)])
      .then(([formData, record]) => {
        if (!live) {
          return;
        }
        setData(formData);
        if (record) {
          setName(record.name);
          setScope(record.locationGroupId ? "zone" : "location");
          setGroupId(record.locationGroupId || "");
          setLocationId(record.locationId || "");
          setIsActive(record.isActive);
          setDescription(record.description || "");
        }
        setReady(true);
      })
      .catch((error) => {
        if (!live) {
          return;
        }
        toast.error(readApiError(error));
        navigate(BACK);
      });
    return () => {
      live = false;
    };
  }, [id, navigate, toast]);

  const zones = data.locationGroups.filter((group) => group.kind === PRICE_ZONE);

  function saveMatrix(bookId: string) {
    if (changed === 0) {
      toast.error("There are no price changes to save.");
      return;
    }
    const trimmed = reason.trim();
    if (!trimmed || trimmed.length > 200) {
      setErrors({ reason: !trimmed ? "Add a reason for the price change." : "The reason is too long." });
      return;
    }
    setErrors({});
    const changes: PriceMatrixChange[] = Object.entries(drafts).map(([key, priceIncTax]) => {
      const [column, variantId] = key.split("|");
      const [kind, columnId] = column.split(":");
      return {
        locationGroupId: kind === "zone" ? columnId : null,
        locationId: kind === "location" ? columnId : null,
        variantId,
        priceIncTax,
      };
    });
    setSaving(true);
    savePriceMatrix(bookId, { reason: trimmed, changes })
      .then((result) => {
        const parts = [`${result.saved} ${result.saved === 1 ? "price" : "prices"} saved`];
        if (result.removed > 0) {
          parts.push(`${result.removed} reset`);
        }
        if (result.createdPriceBooks.length > 0) {
          parts.push(`new price book: ${result.createdPriceBooks.join(", ")}`);
        }
        toast.success(`${parts.join(", ")}.`);
        setDrafts({});
        setReason("");
        setReloadKey((value) => value + 1);
      })
      .catch((error) => toast.error(readApiError(error)))
      .finally(() => setSaving(false));
  }

  function submit() {
    if (tab === "prices" && id) {
      saveMatrix(id);
      return;
    }
    const next: Record<string, string> = {};
    const trimmed = name.trim();
    if (!trimmed) {
      next.name = "Price book name is required.";
    } else if (trimmed.length > 100) {
      next.name = "Price book name is too long.";
    }
    if (scope === "zone" && !groupId) {
      next.groupId = "Choose a price zone.";
    }
    if (scope === "location" && !locationId) {
      next.locationId = "Choose a location.";
    }
    if (description.trim().length > 500) {
      next.description = "Price book description is too long.";
    }
    setErrors(next);
    if (Object.keys(next).length > 0) {
      setTab("details");
      return;
    }

    const request = {
      name: trimmed,
      locationGroupId: scope === "zone" ? groupId : null,
      locationId: scope === "location" ? locationId : null,
      isActive,
      description: description.trim() || null,
    };
    setSaving(true);
    const save = id ? updatePriceBook(id, request) : createPriceBook(request);
    save
      .then((record) => {
        if (id) {
          toast.success("Price book updated.");
          navigate(BACK);
          return;
        }
        toast.success("Price book saved. Add its SKU prices next.");
        setSaving(false);
        setTab("prices");
        navigate(`${BACK}/${record.id}`, { replace: true, state: { tab: "prices" } });
      })
      .catch((error) => {
        toast.error(readApiError(error));
        setTab("details");
        setSaving(false);
      });
  }

  if (!ready) {
    return <ScreenLoader label="Loading price book" />;
  }

  return (
    <EditorScreen
      title={id ? "Edit price book" : "Add price book"}
      context={id ? name : undefined}
      backTo={BACK}
      backLabel="Price books"
      saving={saving}
      saveLabel={tab === "prices" ? (changed > 0 ? `Save ${changed} ${changed === 1 ? "price" : "prices"}` : "Save prices") : "Save"}
      onSubmit={submit}
      tabs={id ? TABS : undefined}
      tab={id ? tab : undefined}
      onTab={id ? setTab : undefined}
      wide={tab === "prices"}
    >
      {tab === "prices" && id ? (
        <PriceMatrix
          priceBookId={id}
          categories={data.categories}
          drafts={drafts}
          onDrafts={setDrafts}
          reason={reason}
          reasonError={errors.reason}
          onReason={setReason}
          reloadKey={reloadKey}
        />
      ) : (
        <div className="form">
          <TextField label="Name" placeholder="Metro zone prices" value={name} autoFocus maxLength={100} error={errors.name} onChange={setName} />
          <div className="form-row">
            <SelectField
              label="Applies to"
              tip="A price zone book prices every location in the zone. A location book prices one location and beats its zone."
              value={scope}
              options={BOOK_SCOPES}
              onChange={setScope}
            />
            {scope === "zone" ? (
              <SelectField
                label="Price zone"
                value={groupId}
                placeholder="Choose a price zone"
                options={zones.map((group) => ({ value: group.id, label: `${group.name} (${group.locationIds.length})` }))}
                hint={zones.length === 0 ? "Add a store group of kind price zone in Store groups first." : undefined}
                error={errors.groupId}
                onChange={setGroupId}
              />
            ) : (
              <SelectField
                label="Location"
                value={locationId}
                placeholder="Choose a location"
                options={data.locations.map((location) => ({ value: location.id, label: location.name }))}
                error={errors.locationId}
                onChange={setLocationId}
              />
            )}
          </div>
          <CheckboxField
            label="Active"
            tip="An inactive book is kept but not used, so its locations sell at the next price in line."
            checked={isActive}
            onChange={setIsActive}
          />
          <TextAreaField
            label="Description"
            placeholder="Why these locations price differently"
            value={description}
            maxLength={500}
            hint="Optional."
            error={errors.description}
            onChange={setDescription}
          />
          {id ? null : <p className="calc-line">Save the book, then add SKU prices on its SKU prices tab.</p>}
        </div>
      )}
    </EditorScreen>
  );
}
