import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { EditorScreen } from "../../components/catalogue/EditorScreen";
import { CheckboxField, SelectField, TextField } from "../../components/form-items";
import { ConfirmDialog, ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { getLocationFormData, type CompanyOption, type NamedOption, type ValueOption } from "../../services/formDataApi";
import { createLocation, deleteLocation, getLocation, updateLocation } from "../../services/locationApi";

type FormState = {
  name: string;
  code: string;
  email: string;
  phone: string;
  street: string;
  suburb: string;
  state: string;
  postcode: string;
  countryId: string;
  timeZone: string;
  ownership: string;
  type: string;
  companyId: string;
  newLegalName: string;
  newBusinessNumber: string;
  isPrimary: boolean;
  isActive: boolean;
};

const NEW_OWNER = "__new__";
const BACK = "/head-office/locations";

const emptyForm: FormState = {
  name: "",
  code: "",
  email: "",
  phone: "",
  street: "",
  suburb: "",
  state: "",
  postcode: "",
  countryId: "",
  timeZone: "",
  ownership: "company",
  type: "store",
  companyId: "",
  newLegalName: "",
  newBusinessNumber: "",
  isPrimary: false,
  isActive: true,
};

function blank(value: string) {
  const trimmed = value.trim();
  return trimmed || null;
}

export default function LocationEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [countries, setCountries] = useState<NamedOption[]>([]);
  const [timeZones, setTimeZones] = useState<NamedOption[]>([]);
  const [companies, setCompanies] = useState<CompanyOption[]>([]);
  const [ownerships, setOwnerships] = useState<ValueOption[]>([]);
  const [locationTypes, setLocationTypes] = useState<ValueOption[]>([]);
  const [headOfficeName, setHeadOfficeName] = useState("");
  const [form, setForm] = useState<FormState>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formDataReady, setFormDataReady] = useState(false);
  const [recordReady, setRecordReady] = useState(!id);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const ready = formDataReady && recordReady;

  useEffect(() => {
    let live = true;
    getLocationFormData()
      .then((result) => {
        if (!live) {
          return;
        }
        setCountries(result.countries);
        setTimeZones(result.timeZones);
        setCompanies(result.companies);
        setOwnerships(result.ownerships);
        setLocationTypes(result.locationTypes);
        setHeadOfficeName(result.headOfficeName);
        setFormDataReady(true);
      })
      .catch((error) => {
        if (!live) {
          return;
        }
        toast.error(readApiError(error));
        setFormDataReady(true);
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
    getLocation(id)
      .then((record) => {
        if (!live) {
          return;
        }
        setForm({
          name: record.name,
          code: record.code || "",
          email: record.email || "",
          phone: record.phone,
          street: record.street,
          suburb: record.suburb,
          state: record.state,
          postcode: record.postcode,
          countryId: record.countryId,
          timeZone: record.timeZone || "",
          ownership: record.ownership,
          type: record.type,
          companyId: record.companyId || "",
          newLegalName: "",
          newBusinessNumber: "",
          isPrimary: record.isPrimary,
          isActive: record.isActive,
        });
        setRecordReady(true);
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

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function submit() {
    const next: Record<string, string> = {};
    const name = form.name.trim();
    const phone = form.phone.trim();
    const street = form.street.trim();
    const suburb = form.suburb.trim();
    const stateName = form.state.trim();
    const postcode = form.postcode.trim();
    const code = form.code.trim();
    const email = form.email.trim();
    if (!name) {
      next.name = "Location name is required.";
    } else if (name.length > 200) {
      next.name = "Location name is too long.";
    }
    if (code.length > 50) {
      next.code = "Location code is too long.";
    }
    if (email.length > 200) {
      next.email = "Email is too long.";
    } else if (email && !email.includes("@")) {
      next.email = "Enter a valid email.";
    }
    if (!phone) {
      next.phone = "Phone is required.";
    } else if (phone.length > 30) {
      next.phone = "Phone is too long.";
    }
    if (!street) {
      next.street = "Street is required.";
    } else if (street.length > 200) {
      next.street = "Street is too long.";
    }
    if (!suburb) {
      next.suburb = "Suburb is required.";
    } else if (suburb.length > 100) {
      next.suburb = "Suburb is too long.";
    }
    if (!stateName) {
      next.state = "State is required.";
    } else if (stateName.length > 100) {
      next.state = "State is too long.";
    }
    if (!postcode) {
      next.postcode = "Postcode is required.";
    } else if (postcode.length > 20) {
      next.postcode = "Postcode is too long.";
    }
    if (!form.countryId) {
      next.countryId = "Select a country.";
    }
    if (!form.timeZone) {
      next.timeZone = "Choose a time zone.";
    }
    const newOwner = form.companyId === NEW_OWNER;
    if (newOwner && !form.newLegalName.trim()) {
      next.newLegalName = "Legal company name is required.";
    } else if (newOwner && form.newLegalName.trim().length > 200) {
      next.newLegalName = "Legal company name is too long.";
    } else if (form.ownership === "franchise" && !form.companyId) {
      next.companyId = "Choose the franchisee that owns this location.";
    }
    setErrors(next);
    if (Object.keys(next).length > 0) {
      return;
    }

    const request = {
      name,
      code: blank(code),
      email: blank(email),
      phone,
      street,
      suburb,
      state: stateName,
      postcode,
      countryId: form.countryId,
      timeZone: form.timeZone,
      ownership: form.ownership,
      type: form.type,
      companyId: newOwner ? null : form.companyId || null,
      newCompanyLegalName: newOwner ? form.newLegalName.trim() : null,
      newCompanyBusinessNumber: newOwner ? blank(form.newBusinessNumber) : null,
      isPrimary: form.isPrimary,
      isActive: form.isActive,
    };
    setSaving(true);
    const save = id ? updateLocation(id, request) : createLocation(request);
    save
      .then(() => {
        toast.success(id ? "Location updated." : "Location saved.");
        navigate(BACK);
      })
      .catch((error) => {
        toast.error(readApiError(error));
        setSaving(false);
      });
  }

  async function remove() {
    if (!id) {
      return;
    }
    setDeleting(true);
    try {
      await deleteLocation(id);
      toast.success("Location deleted.");
      navigate(BACK);
    } catch (error) {
      toast.error(readApiError(error));
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  const franchise = form.ownership === "franchise";
  const owners = companies.filter((company) => (franchise ? company.kind === "franchisee" : company.kind === "trading") && (company.isActive || company.id === form.companyId));
  const ownerOptions = [
    ...(franchise ? [] : [{ value: "", label: `${headOfficeName || "Your business"} (head office)` }]),
    ...owners.map((company) => ({ value: company.id, label: company.tradingName && company.tradingName !== company.legalName ? `${company.legalName} · ${company.tradingName}` : company.legalName })),
    { value: NEW_OWNER, label: franchise ? "New franchisee…" : "New company…" },
  ];
  const ownedByBusinessOnly = !franchise && owners.length === 0 && form.companyId === "";

  function setOwnership(ownership: string) {
    const first = companies.find((company) => company.kind === "franchisee" && company.isActive);
    setForm((current) => ({ ...current, ownership, companyId: ownership === "franchise" ? first?.id || NEW_OWNER : "" }));
  }

  function setType(type: string) {
    setForm((current) => (type === "warehouse" ? { ...current, type, ownership: "company", companyId: current.ownership === "franchise" ? "" : current.companyId } : { ...current, type }));
  }

  const zones = form.timeZone && !timeZones.some((zone) => zone.id === form.timeZone) ? [{ id: form.timeZone, name: form.timeZone }, ...timeZones] : timeZones;

  if (!ready) {
    return <ScreenLoader label="Loading location" />;
  }

  return (
    <>
      <EditorScreen
        title={id ? "Edit location" : "Add location"}
        backTo={BACK}
        backLabel="Locations"
        saving={saving}
        saveLabel="Save"
        onSubmit={submit}
        onDelete={id ? () => setConfirmDelete(true) : undefined}
      >
        <div className="form setup-form">
          <p className="form-section">Location</p>
          <div className="form-row">
            <TextField label="Name" placeholder="Location name" value={form.name} autoFocus maxLength={200} error={errors.name} onChange={(value) => set("name", value)} />
            <TextField
              label="Code"
              placeholder="Location code"
              tip="Optional short code for this location. Each code is used once."
              value={form.code}
              maxLength={50}
              error={errors.code}
              onChange={(value) => set("code", value)}
            />
          </div>
          <div className="form-row">
            <TextField label="Phone" placeholder="Phone" type="tel" value={form.phone} maxLength={30} error={errors.phone} onChange={(value) => set("phone", value)} />
            <TextField label="Email" placeholder="name@company.com" type="email" value={form.email} maxLength={200} error={errors.email} onChange={(value) => set("email", value)} />
          </div>
          <div className="form-row">
            <SelectField
              label="Time zone"
              placeholder="Choose a time zone"
              tip="Dates and reports for this location use this time zone."
              value={form.timeZone}
              options={zones.map((zone) => ({ value: zone.id, label: zone.name }))}
              error={errors.timeZone}
              onChange={(value) => set("timeZone", value)}
            />
          </div>
          <p className="form-section">Ownership</p>
          <div className="form-row">
            <SelectField
              label="Ownership"
              tip="A franchise location is owned by a franchisee: its own legal company, under a franchise agreement with head office."
              value={form.ownership}
              options={form.type === "warehouse" ? ownerships.filter((item) => item.value === "company") : ownerships}
              onChange={setOwnership}
            />
            <SelectField
              label="Location type"
              tip="A warehouse holds stock for other locations and always belongs to head office."
              value={form.type}
              options={locationTypes}
              onChange={setType}
            />
          </div>
          {ownedByBusinessOnly ? (
            <p className="calc-line">
              Owned by <strong>{headOfficeName || "your business"}</strong>.{" "}
              <button type="button" className="text-btn" onClick={() => set("companyId", NEW_OWNER)}>
                Another company owns it
              </button>
            </p>
          ) : (
            <SelectField
              label={franchise ? "Franchisee (company)" : "Owning company"}
              hint="Its legal name, business number and invoice numbers print on this location's receipts."
              value={form.companyId}
              placeholder={franchise ? "Choose a franchisee" : undefined}
              options={ownerOptions}
              error={errors.companyId}
              onChange={(value) => set("companyId", value)}
            />
          )}
          {form.companyId === NEW_OWNER ? (
            <div className="form-row">
              <TextField
                label="Legal company name"
                placeholder={franchise ? "Franchisee Pty Ltd" : "Company Pty Ltd"}
                value={form.newLegalName}
                maxLength={200}
                error={errors.newLegalName}
                onChange={(value) => set("newLegalName", value)}
              />
              <TextField
                label="Business number"
                placeholder="ABN"
                hint="Optional. You can add it later."
                value={form.newBusinessNumber}
                maxLength={50}
                onChange={(value) => set("newBusinessNumber", value)}
              />
            </div>
          ) : null}
          {franchise ? (
            <p className="calc-line">
              {form.companyId === NEW_OWNER ? "The franchisee is added in onboarding. " : ""}
              The agreement, fees, local price band and compliance are kept on the <Link to="/head-office/franchisees">Franchisees</Link> tab.
            </p>
          ) : null}
          <p className="form-section">Address</p>
          <div className="form-row">
            <TextField label="Street" placeholder="Street" value={form.street} maxLength={200} error={errors.street} onChange={(value) => set("street", value)} />
            <TextField label="Suburb" placeholder="Suburb" value={form.suburb} maxLength={100} error={errors.suburb} onChange={(value) => set("suburb", value)} />
          </div>
          <div className="form-row">
            <TextField label="State" placeholder="State" value={form.state} maxLength={100} error={errors.state} onChange={(value) => set("state", value)} />
            <TextField label="Postcode" placeholder="Postcode" value={form.postcode} maxLength={20} error={errors.postcode} onChange={(value) => set("postcode", value)} />
          </div>
          <div className="form-row">
            <SelectField
              label="Country"
              placeholder="Select a country"
              value={form.countryId}
              options={countries.map((country) => ({ value: country.id, label: country.name }))}
              error={errors.countryId}
              onChange={(value) => set("countryId", value)}
            />
          </div>
          <div className="form-row align-end">
            <CheckboxField label="Primary location" tip="Sales use this location when no other location is chosen. Only one primary location is kept." checked={form.isPrimary} onChange={(value) => set("isPrimary", value)} />
            <CheckboxField label="Active location" checked={form.isActive} onChange={(value) => set("isActive", value)} />
          </div>
        </div>
      </EditorScreen>
      <ConfirmDialog
        open={confirmDelete}
        title="Delete location"
        message={`Delete ${form.name || "this location"}? This stays blocked while it is the only location, the primary location, or still used by customers, prices, stock, or service charges.`}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={remove}
        onClose={() => setConfirmDelete(false)}
      />
    </>
  );
}
