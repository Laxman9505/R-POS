import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { EditorScreen } from "../../components/catalogue/EditorScreen";
import { CheckboxField, SelectField, TextAreaField, TextField } from "../../components/form-items";
import { ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { emptyHeadOfficeFormData, getHeadOfficeFormData, type HeadOfficeFormData } from "../../services/formDataApi";
import { createFranchisee, getFranchisee, updateFranchisee, type Franchisee, type FranchiseeSave } from "../../services/franchiseeApi";
import { CompanyFields } from "./company-editor";
import { blankText, companyErrors, COMPLIANCE_STATE, emptyCompanyForm, FRANCHISEE_TABS, STATUSES_NEEDING_REASON, type CompanyForm } from "./model";

const BACK = "/head-office/franchisees";

type ComplianceDraft = { completedOn: string; expiresOn: string; reference: string };

type FranchiseeForm = CompanyForm & {
  contactName: string;
  territory: string;
  agreementStart: string;
  agreementEnd: string;
  renewalOption: string;
  royaltyPercent: string;
  levyPercent: string;
  monthlyFeeExTax: string;
  creditLimit: string;
  priceBandPercent: string;
  allowLocalPricing: boolean;
  allowLocalRange: boolean;
  supplyModel: string;
  status: string;
  statusReason: string;
  compliance: Record<string, ComplianceDraft>;
};

const emptyForm: FranchiseeForm = {
  ...emptyCompanyForm,
  contactName: "",
  territory: "",
  agreementStart: "",
  agreementEnd: "",
  renewalOption: "",
  royaltyPercent: "0",
  levyPercent: "0",
  monthlyFeeExTax: "0",
  creditLimit: "",
  priceBandPercent: "10",
  allowLocalPricing: true,
  allowLocalRange: true,
  supplyModel: "head_office_and_approved",
  status: "onboarding",
  statusReason: "",
  compliance: {},
};

const date = (value: string | null) => (value ? value.slice(0, 10) : "");

function formFromRecord(record: Franchisee): FranchiseeForm {
  return {
    legalName: record.legalName,
    tradingName: record.tradingName || "",
    businessNumber: record.businessNumber || "",
    invoiceCode: record.invoiceCode,
    gstRegistered: record.gstRegistered,
    address: record.address || "",
    phone: record.phone || "",
    email: record.email || "",
    isActive: record.status !== "terminated",
    contactName: record.contactName || "",
    territory: record.territory || "",
    agreementStart: date(record.agreementStart),
    agreementEnd: date(record.agreementEnd),
    renewalOption: record.renewalOption || "",
    royaltyPercent: String(record.royaltyPercent),
    levyPercent: String(record.levyPercent),
    monthlyFeeExTax: String(record.monthlyFeeExTax),
    creditLimit: record.creditLimit == null ? "" : String(record.creditLimit),
    priceBandPercent: String(record.priceBandPercent),
    allowLocalPricing: record.allowLocalPricing,
    allowLocalRange: record.allowLocalRange,
    supplyModel: record.supplyModel,
    status: record.status,
    statusReason: record.statusReason || "",
    compliance: Object.fromEntries(
      record.compliance.map((row) => [row.item, { completedOn: date(row.completedOn), expiresOn: date(row.expiresOn), reference: row.reference || "" }]),
    ),
  };
}

function amount(value: string, label: string, errors: Record<string, string>, key: string, max?: number) {
  const number = Number(value);
  if (!value.trim()) {
    return 0;
  }
  if (Number.isNaN(number) || number < 0 || (max != null && number > max)) {
    errors[key] = max != null ? `${label} must be from 0 to ${max}.` : `${label} cannot be negative.`;
    return 0;
  }
  return number;
}

export default function FranchiseeEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [data, setData] = useState<HeadOfficeFormData>(emptyHeadOfficeFormData);
  const [record, setRecord] = useState<Franchisee | null>(null);
  const [form, setForm] = useState<FranchiseeForm>(emptyForm);
  const [tab, setTab] = useState("company");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let live = true;
    Promise.all([getHeadOfficeFormData(), id ? getFranchisee(id) : Promise.resolve(null)])
      .then(([formData, loaded]) => {
        if (!live) {
          return;
        }
        setData(formData);
        if (loaded) {
          setRecord(loaded);
          setForm(formFromRecord(loaded));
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

  function set<K extends keyof FranchiseeForm>(key: K, value: FranchiseeForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function setCompliance(item: string, patch: Partial<ComplianceDraft>) {
    setForm((current) => {
      const row = current.compliance[item] || { completedOn: "", expiresOn: "", reference: "" };
      return { ...current, compliance: { ...current.compliance, [item]: { ...row, ...patch } } };
    });
  }

  function submit() {
    const next = companyErrors(form);
    const royaltyPercent = amount(form.royaltyPercent, "Royalty", next, "royaltyPercent", 100);
    const levyPercent = amount(form.levyPercent, "Marketing levy", next, "levyPercent", 100);
    const priceBandPercent = amount(form.priceBandPercent, "Local price band", next, "priceBandPercent", 100);
    const monthlyFeeExTax = amount(form.monthlyFeeExTax, "Monthly fee", next, "monthlyFeeExTax");
    const creditLimit = form.creditLimit.trim() ? amount(form.creditLimit, "Stock credit limit", next, "creditLimit") : null;
    if (form.agreementStart && form.agreementEnd && form.agreementEnd < form.agreementStart) {
      next.agreementEnd = "The agreement end date is before its start date.";
    }
    if (STATUSES_NEEDING_REASON.includes(form.status) && !form.statusReason.trim()) {
      next.statusReason = "Add a reason to suspend or terminate a franchisee.";
    }
    setErrors(next);
    if (Object.keys(next).length > 0) {
      const companyKeys = ["legalName", "tradingName", "businessNumber", "invoiceCode", "address", "phone", "email"];
      setTab(Object.keys(next).some((key) => companyKeys.includes(key)) ? "company" : "agreement");
      return;
    }

    const request: FranchiseeSave = {
      legalName: form.legalName.trim(),
      tradingName: blankText(form.tradingName),
      businessNumber: blankText(form.businessNumber),
      invoiceCode: blankText(form.invoiceCode)?.toUpperCase() ?? null,
      gstRegistered: form.gstRegistered,
      address: blankText(form.address),
      phone: blankText(form.phone),
      email: blankText(form.email),
      contactName: blankText(form.contactName),
      territory: blankText(form.territory),
      agreementStart: form.agreementStart || null,
      agreementEnd: form.agreementEnd || null,
      renewalOption: blankText(form.renewalOption),
      royaltyPercent,
      levyPercent,
      monthlyFeeExTax,
      creditLimit,
      priceBandPercent,
      allowLocalPricing: form.allowLocalPricing,
      allowLocalRange: form.allowLocalRange,
      supplyModel: form.supplyModel,
      status: form.status,
      statusReason: blankText(form.statusReason),
      compliance: Object.entries(form.compliance).map(([item, row]) => ({
        item,
        completedOn: row.completedOn || null,
        expiresOn: row.expiresOn || null,
        reference: blankText(row.reference),
      })),
    };
    setSaving(true);
    const save = id ? updateFranchisee(id, request) : createFranchisee(request);
    save
      .then(() => {
        toast.success(id ? "Franchisee updated." : "Franchisee saved.");
        navigate(BACK);
      })
      .catch((error) => {
        toast.error(readApiError(error));
        setSaving(false);
      });
  }

  if (!ready) {
    return <ScreenLoader label="Loading franchisee" />;
  }

  const tabs = id ? FRANCHISEE_TABS : FRANCHISEE_TABS.filter((item) => item.id !== "locations");

  return (
    <EditorScreen
      title={id ? "Edit franchisee" : "Add franchisee"}
      context={id ? form.tradingName || form.legalName : undefined}
      backTo={BACK}
      backLabel="Franchisees"
      saving={saving}
      saveLabel="Save"
      onSubmit={submit}
      tabs={tabs}
      tab={tab}
      onTab={setTab}
    >
      {tab === "company" ? (
        <div className="form">
          <p className="calc-line">
            A franchisee is its own legal company. Its legal name, business number and invoice numbers print on the receipts of the
            locations it owns.
          </p>
          <CompanyFields form={form} errors={errors} onChange={(key, value) => setForm((current) => ({ ...current, [key]: value }))} />
          <TextField label="Principal contact" placeholder="Owner or director" value={form.contactName} maxLength={200} hint="Optional." onChange={(value) => set("contactName", value)} />
        </div>
      ) : null}

      {tab === "agreement" ? (
        <div className="form">
          <p className="form-section">Status</p>
          <div className="form-row">
            <SelectField
              label="Status"
              tip="Suspending stops sales at the franchisee's locations and puts stock orders on hold."
              value={form.status}
              options={data.franchiseeStatuses}
              onChange={(value) => set("status", value)}
            />
            <TextField
              label="Territory"
              placeholder="Western Sydney"
              value={form.territory}
              maxLength={200}
              hint="Optional."
              onChange={(value) => set("territory", value)}
            />
          </div>
          {STATUSES_NEEDING_REASON.includes(form.status) || form.statusReason ? (
            <TextAreaField
              label="Status reason"
              placeholder="Why the franchisee is suspended or terminated"
              value={form.statusReason}
              maxLength={500}
              error={errors.statusReason}
              onChange={(value) => set("statusReason", value)}
            />
          ) : null}
          <p className="form-section">Agreement</p>
          <div className="form-row">
            <TextField label="Agreement start" type="date" value={form.agreementStart} onChange={(value) => set("agreementStart", value)} />
            <TextField label="Agreement end" type="date" value={form.agreementEnd} error={errors.agreementEnd} onChange={(value) => set("agreementEnd", value)} />
          </div>
          <TextField label="Renewal option" placeholder="One further term of 5 years" value={form.renewalOption} maxLength={200} hint="Optional." onChange={(value) => set("renewalOption", value)} />
          <p className="form-section">Fees</p>
          <div className="form-row">
            <TextField label="Royalty % of net sales" type="number" placeholder="0" value={form.royaltyPercent} error={errors.royaltyPercent} onChange={(value) => set("royaltyPercent", value)} />
            <TextField label="Marketing levy % of net sales" type="number" placeholder="0" value={form.levyPercent} error={errors.levyPercent} onChange={(value) => set("levyPercent", value)} />
          </div>
          <div className="form-row">
            <TextField label="Monthly fee (ex GST)" type="number" placeholder="0.00" value={form.monthlyFeeExTax} error={errors.monthlyFeeExTax} onChange={(value) => set("monthlyFeeExTax", value)} />
            <TextField
              label="Stock credit limit"
              type="number"
              placeholder="No limit"
              tip="The most the franchisee can owe for stock orders."
              value={form.creditLimit}
              error={errors.creditLimit}
              onChange={(value) => set("creditLimit", value)}
            />
          </div>
          <p className="form-section">Local control</p>
          <div className="form-row">
            <SelectField label="Buys stock from" value={form.supplyModel} options={data.supplyModels} onChange={(value) => set("supplyModel", value)} />
            <TextField
              label="Local price band ± %"
              type="number"
              placeholder="10"
              tip="Local prices inside this band around the head office price apply straight away. Outside it, head office approves them."
              value={form.priceBandPercent}
              error={errors.priceBandPercent}
              onChange={(value) => set("priceBandPercent", value)}
            />
          </div>
          <CheckboxField label="May set local prices inside the band" checked={form.allowLocalPricing} onChange={(value) => set("allowLocalPricing", value)} />
          <CheckboxField label="May add or remove optional and local-range items" checked={form.allowLocalRange} onChange={(value) => set("allowLocalRange", value)} />
        </div>
      ) : null}

      {tab === "compliance" ? (
        <div className="form">
          <p className="calc-line">Record when each item was completed. Items that expire show a warning 30 days before the expiry date.</p>
          {data.complianceItems.map((item) => {
            const row = form.compliance[item.code] || { completedOn: "", expiresOn: "", reference: "" };
            const saved = record?.compliance.find((entry) => entry.item === item.code);
            const state = saved ? COMPLIANCE_STATE[saved.state] : null;
            return (
              <div className="line-card" key={item.code}>
                <div className="line-card-head">
                  <p className="form-section">
                    {item.label}
                    {item.optional ? <span className="cell-sub">Only where it applies</span> : null}
                  </p>
                  {state ? <span className={state.className}>{state.label}</span> : null}
                </div>
                <div className="form-row">
                  <TextField label="Completed on" type="date" value={row.completedOn} onChange={(value) => setCompliance(item.code, { completedOn: value })} />
                  {item.expires ? (
                    <TextField label="Expires on" type="date" value={row.expiresOn} onChange={(value) => setCompliance(item.code, { expiresOn: value })} />
                  ) : null}
                  <TextField label="Reference" placeholder="Policy or certificate number" value={row.reference} maxLength={200} onChange={(value) => setCompliance(item.code, { reference: value })} />
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {tab === "locations" && record ? (
        <div className="form">
          <p className="calc-line">
            Locations owned by this franchisee. Choose the owner on each location in the <Link to="/head-office/locations">Locations</Link> tab.
          </p>
          {record.locations.length === 0 ? (
            <p className="calc-line">No locations yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="record-table">
                <thead>
                  <tr>
                    <th>Location</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {record.locations.map((location) => (
                    <tr key={location.id}>
                      <td>{location.name}</td>
                      <td>
                        <Link className="text-btn" to={`/head-office/locations/${location.id}`}>
                          Open location
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}
    </EditorScreen>
  );
}
