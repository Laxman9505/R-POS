import { useEffect, useState } from "react";
import { Button, SelectField, TextField } from "../../components/form-items";
import { ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { loadAccountRequest } from "../../Redux/reducers/authenticationReducer";
import { useAppDispatch } from "../../Redux/hooks";
import { getBusinessProfile, updateBusinessProfile, type BusinessProfile } from "../../services/businessApi";
import { getBusinessFormData, type BusinessFormData } from "../../services/formDataApi";

type FormState = {
  name: string;
  tradingName: string;
  businessNumber: string;
  phone: string;
  countryId: string;
  locationCountId: string;
  industryId: string;
  industryChangeReason: string;
};

function formFromProfile(profile: BusinessProfile): FormState {
  return {
    name: profile.name,
    tradingName: profile.tradingName || "",
    businessNumber: profile.businessNumber,
    phone: profile.phone,
    countryId: profile.countryId,
    locationCountId: profile.locationCountId,
    industryId: profile.industryId,
    industryChangeReason: "",
  };
}

function dateTimeText(value: string) {
  return new Date(value).toLocaleString("en-AU", { dateStyle: "medium", timeStyle: "short" });
}

export function BusinessDetails() {
  const toast = useToast();
  const dispatch = useAppDispatch();
  const [data, setData] = useState<BusinessFormData | null>(null);
  const [profile, setProfile] = useState<BusinessProfile | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let live = true;
    Promise.all([getBusinessFormData(), getBusinessProfile()])
      .then(([formData, record]) => {
        if (!live) {
          return;
        }
        setData(formData);
        setProfile(record);
        setForm(formFromProfile(record));
      })
      .catch((error) => {
        if (live) {
          toast.error(readApiError(error));
        }
      });
    return () => {
      live = false;
    };
  }, [toast]);

  if (!data || !profile || !form) {
    return <ScreenLoader label="Loading business" />;
  }

  const country = data.countries.find((item) => item.id === form.countryId);
  const numberLabel = country?.businessNumberLabel || "Business number";
  const industryChanged = form.industryId !== profile.industryId;

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => (current ? { ...current, [key]: value } : current));
  }

  function submit() {
    if (!form) {
      return;
    }
    const next: Record<string, string> = {};
    const name = form.name.trim();
    const phone = form.phone.trim();
    const businessNumber = form.businessNumber.trim();
    if (!name) {
      next.name = "Business name is required.";
    } else if (name.length > 200) {
      next.name = "Business name is too long.";
    }
    if (form.tradingName.trim().length > 200) {
      next.tradingName = "Trading name is too long.";
    }
    if (!businessNumber) {
      next.businessNumber = `${numberLabel} is required.`;
    } else if (country?.businessNumberDigits && businessNumber.replace(/\D/g, "").length !== country.businessNumberDigits) {
      next.businessNumber = `Enter the ${country.businessNumberDigits}-digit ${numberLabel}.`;
    }
    if (!phone) {
      next.phone = "Business phone is required.";
    } else if (phone.length > 30) {
      next.phone = "Business phone is too long.";
    }
    if (!form.countryId) {
      next.countryId = "Select a country.";
    }
    if (!form.locationCountId) {
      next.locationCountId = "Select the number of locations.";
    }
    if (!form.industryId) {
      next.industryId = "Select an industry.";
    }
    if (form.industryChangeReason.trim().length > 500) {
      next.industryChangeReason = "The reason for the industry change is too long.";
    }
    setErrors(next);
    if (Object.keys(next).length > 0) {
      return;
    }

    setSaving(true);
    updateBusinessProfile({
      name,
      tradingName: form.tradingName.trim() || null,
      businessNumber,
      phone,
      countryId: form.countryId,
      locationCountId: form.locationCountId,
      industryId: form.industryId,
      industryChangeReason: industryChanged ? form.industryChangeReason.trim() || null : null,
    })
      .then((record) => {
        setProfile(record);
        setForm(formFromProfile(record));
        dispatch(loadAccountRequest());
        toast.success(industryChanged ? "Business updated. Screens now follow the new industry." : "Business updated.");
        setSaving(false);
      })
      .catch((error) => {
        toast.error(readApiError(error));
        setSaving(false);
      });
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div className="list-tools">
        <p className="calc-line">The legal details of the business and the industry it trades in.</p>
        <Button variant="primary" type="submit" loading={saving}>
          Save
        </Button>
      </div>
      <section className="editor-panel">
        <div className="form setup-form">
          <p className="form-section">Business</p>
          <div className="form-row">
            <TextField label="Business name" placeholder="Legal business name" value={form.name} autoFocus maxLength={200} error={errors.name} onChange={(value) => set("name", value)} />
            <TextField label="Trading name" placeholder="Trading name" tip="The name customers see, if it differs from the legal name." value={form.tradingName} maxLength={200} error={errors.tradingName} onChange={(value) => set("tradingName", value)} />
          </div>
          <div className="form-row">
            <TextField label={numberLabel} placeholder={numberLabel} value={form.businessNumber} maxLength={50} error={errors.businessNumber} onChange={(value) => set("businessNumber", value)} />
            <TextField label="Business phone" placeholder="Phone" type="tel" value={form.phone} maxLength={30} error={errors.phone} onChange={(value) => set("phone", value)} />
          </div>
          <div className="form-row">
            <SelectField
              label="Country"
              placeholder="Select a country"
              tip="Sets the business number rules."
              value={form.countryId}
              options={data.countries.map((item) => ({ value: item.id, label: item.name }))}
              error={errors.countryId}
              onChange={(value) => set("countryId", value)}
            />
            <SelectField
              label="Number of locations"
              placeholder="Select the number of locations"
              value={form.locationCountId}
              options={data.locationCounts.map((item) => ({ value: item.id, label: item.name }))}
              error={errors.locationCountId}
              onChange={(value) => set("locationCountId", value)}
            />
          </div>
          <p className="form-section">Industry</p>
          <div className="form-row">
            <SelectField
              label="Industry"
              placeholder="Select an industry"
              tip="Decides which product fields and workflows the business uses."
              value={form.industryId}
              options={data.industries.map((item) => ({ value: item.id, label: item.name }))}
              error={errors.industryId}
              onChange={(value) => set("industryId", value)}
            />
            {industryChanged ? (
              <TextField
                label="Reason for the change"
                placeholder="Why the industry is changing"
                hint="Optional. Kept in the change history below."
                value={form.industryChangeReason}
                maxLength={500}
                error={errors.industryChangeReason}
                onChange={(value) => set("industryChangeReason", value)}
              />
            ) : null}
          </div>
          {industryChanged ? <p className="calc-line">Product values for fields the new industry does not use are kept, but hidden.</p> : null}
          <p className="form-section">Industry change history</p>
          {profile.industryChanges.length === 0 ? (
            <p className="calc-line">No industry changes yet.</p>
          ) : (
            <div className="mini-table">
              <table className="record-table">
                <thead>
                  <tr>
                    <th>When</th>
                    <th>From</th>
                    <th>To</th>
                    <th>By</th>
                    <th>Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {profile.industryChanges.map((change) => (
                    <tr key={change.id}>
                      <td>{dateTimeText(change.changedAt)}</td>
                      <td>{change.fromIndustryName}</td>
                      <td>{change.toIndustryName}</td>
                      <td>{change.changedByName}</td>
                      <td className="clip">{change.reason || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </form>
  );
}
