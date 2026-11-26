import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { EditorScreen } from "../../components/catalogue/EditorScreen";
import { Button, CheckboxField, SelectField, TextAreaField, TextField } from "../../components/form-items";
import { ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { emptyHeadOfficeFormData, getHeadOfficeFormData, type HeadOfficeFormData } from "../../services/formDataApi";
import { createLocationGroup, getLocationGroup, updateLocationGroup } from "../../services/locationGroupApi";
import { PRICE_ZONE } from "./model";

const BACK = "/head-office/store-groups";

export default function StoreGroupEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [data, setData] = useState<HeadOfficeFormData>(emptyHeadOfficeFormData);
  const [name, setName] = useState("");
  const [kind, setKind] = useState(PRICE_ZONE);
  const [description, setDescription] = useState("");
  const [locationIds, setLocationIds] = useState<string[]>([]);
  const [hasPriceBook, setHasPriceBook] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let live = true;
    Promise.all([getHeadOfficeFormData(), id ? getLocationGroup(id) : Promise.resolve(null)])
      .then(([formData, record]) => {
        if (!live) {
          return;
        }
        setData(formData);
        if (record) {
          setName(record.name);
          setKind(record.kind);
          setDescription(record.description || "");
          setLocationIds(record.locationIds);
          setHasPriceBook(Boolean(record.priceBookId));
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

  const otherZones = data.locationGroups.filter((group) => group.kind === PRICE_ZONE && group.id !== id);
  const zoneOf = (locationId: string) => otherZones.find((group) => group.locationIds.includes(locationId));

  function toggle(locationId: string, checked: boolean) {
    setLocationIds((current) => (checked ? [...current, locationId] : current.filter((item) => item !== locationId)));
  }

  function submit() {
    const next: Record<string, string> = {};
    const trimmed = name.trim();
    if (!trimmed) {
      next.name = "Group name is required.";
    } else if (trimmed.length > 100) {
      next.name = "Group name is too long.";
    }
    if (description.trim().length > 500) {
      next.description = "Group description is too long.";
    }
    if (locationIds.length === 0) {
      next.locationIds = "Add at least one location to the group.";
    } else if (kind === PRICE_ZONE) {
      const clash = locationIds.map((locationId) => ({ locationId, zone: zoneOf(locationId) })).find((item) => item.zone);
      if (clash?.zone) {
        const location = data.locations.find((item) => item.id === clash.locationId);
        next.locationIds = `${location?.name || "A location"} is already in the price zone ${clash.zone.name}. A location can be in one price zone.`;
      }
    }
    setErrors(next);
    if (Object.keys(next).length > 0) {
      return;
    }

    const request = { name: trimmed, kind, description: description.trim() || null, locationIds };
    setSaving(true);
    const save = id ? updateLocationGroup(id, request) : createLocationGroup(request);
    save
      .then(() => {
        toast.success(id ? "Store group updated." : "Store group saved.");
        navigate(BACK);
      })
      .catch((error) => {
        toast.error(readApiError(error));
        setSaving(false);
      });
  }

  if (!ready) {
    return <ScreenLoader label="Loading store group" />;
  }

  return (
    <EditorScreen title={id ? "Edit store group" : "Add store group"} backTo={BACK} backLabel="Store groups" saving={saving} saveLabel="Save" onSubmit={submit}>
      <div className="form">
        <div className="form-row">
          <TextField label="Name" placeholder="Metro price zone" value={name} autoFocus maxLength={100} error={errors.name} onChange={setName} />
          <SelectField
            label="Kind"
            tip="A price zone can have its own price book, and each location can be in one price zone. Other kinds group locations for ranging and reports."
            value={kind}
            options={data.groupKinds.filter((item) => !hasPriceBook || item.value === PRICE_ZONE)}
            hint={hasPriceBook ? "This group has a price book, so it stays a price zone." : undefined}
            onChange={setKind}
          />
        </div>
        <TextAreaField
          label="Description"
          placeholder="What these locations have in common"
          value={description}
          maxLength={500}
          hint="Optional."
          error={errors.description}
          onChange={setDescription}
        />
        <p className="form-subhead">Locations in this group</p>
        {errors.locationIds ? <p className="field-error">{errors.locationIds}</p> : null}
        {data.locations.length === 0 ? (
          <p className="calc-line">Add a location on the Locations tab first.</p>
        ) : (
          <>
            <div className="check-grid">
              {data.locations.map((location) => {
                const zone = kind === PRICE_ZONE ? zoneOf(location.id) : undefined;
                return (
                  <CheckboxField
                    key={location.id}
                    label={location.name}
                    tip={zone ? `Already in the price zone ${zone.name}.` : undefined}
                    checked={locationIds.includes(location.id)}
                    onChange={(checked) => toggle(location.id, checked)}
                  />
                );
              })}
            </div>
            <div className="chip-row">
              <Button variant="secondary" onClick={() => setLocationIds(data.locations.map((location) => location.id))}>
                Tick all
              </Button>
              <Button variant="ghost" onClick={() => setLocationIds([])}>
                Clear
              </Button>
            </div>
          </>
        )}
        <p className="calc-line">
          {locationIds.length} of {data.locations.length} locations. A product sold at this group also reaches locations you add to it later.
        </p>
      </div>
    </EditorScreen>
  );
}
