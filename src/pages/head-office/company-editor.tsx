import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { EditorScreen } from "../../components/catalogue/EditorScreen";
import { CheckboxField, TextField } from "../../components/form-items";
import { ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { createCompany, getCompany, updateCompany } from "../../services/companyApi";
import { blankText, companyErrors, emptyCompanyForm, type CompanyForm } from "./model";

const BACK = "/head-office/companies";

export default function CompanyEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState<CompanyForm>(emptyCompanyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [ready, setReady] = useState(!id);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) {
      return;
    }
    let live = true;
    getCompany(id)
      .then((record) => {
        if (!live) {
          return;
        }
        if (record.franchiseeId) {
          navigate(`/head-office/franchisees/${record.franchiseeId}`, { replace: true });
          return;
        }
        setForm({
          legalName: record.legalName,
          tradingName: record.tradingName || "",
          businessNumber: record.businessNumber || "",
          invoiceCode: record.invoiceCode,
          gstRegistered: record.gstRegistered,
          address: record.address || "",
          phone: record.phone || "",
          email: record.email || "",
          isActive: record.isActive,
        });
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

  function set<K extends keyof CompanyForm>(key: K, value: CompanyForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function submit() {
    const next = companyErrors(form);
    setErrors(next);
    if (Object.keys(next).length > 0) {
      return;
    }

    const request = {
      legalName: form.legalName.trim(),
      tradingName: blankText(form.tradingName),
      businessNumber: blankText(form.businessNumber),
      invoiceCode: blankText(form.invoiceCode)?.toUpperCase() ?? null,
      gstRegistered: form.gstRegistered,
      address: blankText(form.address),
      phone: blankText(form.phone),
      email: blankText(form.email),
      isActive: form.isActive,
    };
    setSaving(true);
    const save = id ? updateCompany(id, request) : createCompany(request);
    save
      .then(() => {
        toast.success(id ? "Company updated." : "Company saved.");
        navigate(BACK);
      })
      .catch((error) => {
        toast.error(readApiError(error));
        setSaving(false);
      });
  }

  if (!ready) {
    return <ScreenLoader label="Loading company" />;
  }

  return (
    <EditorScreen title={id ? "Edit company" : "Add company"} backTo={BACK} backLabel="Companies" saving={saving} saveLabel="Save" onSubmit={submit}>
      <div className="form">
        <CompanyFields form={form} errors={errors} onChange={(key, value) => setForm((current) => ({ ...current, [key]: value }))} />
        <CheckboxField label="Active company" tip="An inactive company is kept for its history but cannot own new locations." checked={form.isActive} onChange={(value) => set("isActive", value)} />
      </div>
    </EditorScreen>
  );
}

export function CompanyFields({
  form,
  errors,
  onChange,
}: {
  form: CompanyForm;
  errors: Record<string, string>;
  onChange: (key: keyof CompanyForm, value: string | boolean) => void;
}) {
  return (
    <>
      <div className="form-row">
        <TextField
          label="Legal company name"
          placeholder="Everyday Home Parramatta Pty Ltd"
          value={form.legalName}
          autoFocus
          maxLength={200}
          error={errors.legalName}
          onChange={(value) => onChange("legalName", value)}
        />
        <TextField label="Trading name" placeholder="Everyday Home Parramatta" value={form.tradingName} maxLength={200} hint="Optional." error={errors.tradingName} onChange={(value) => onChange("tradingName", value)} />
      </div>
      <div className="form-row">
        <TextField
          label="Business number"
          placeholder="ABN"
          tip="Prints on the receipts of the locations this company owns. Checked against your country's format."
          value={form.businessNumber}
          maxLength={50}
          error={errors.businessNumber}
          onChange={(value) => onChange("businessNumber", value)}
        />
        <TextField
          label="Invoice code"
          placeholder="Made from the legal name"
          tip="Each company has its own tax invoice numbers, such as INV-EHP-1001. Leave empty to make one from the legal name."
          value={form.invoiceCode}
          maxLength={10}
          error={errors.invoiceCode}
          onChange={(value) => onChange("invoiceCode", value.toUpperCase())}
        />
      </div>
      <CheckboxField label="Registered for GST" checked={form.gstRegistered} onChange={(value) => onChange("gstRegistered", value)} />
      <TextField label="Registered address" placeholder="Street, suburb, state, postcode" value={form.address} maxLength={300} hint="Optional." error={errors.address} onChange={(value) => onChange("address", value)} />
      <div className="form-row">
        <TextField label="Phone" placeholder="Phone" type="tel" value={form.phone} maxLength={30} hint="Optional." error={errors.phone} onChange={(value) => onChange("phone", value)} />
        <TextField label="Email" placeholder="accounts@company.com" type="email" value={form.email} maxLength={200} hint="Optional." error={errors.email} onChange={(value) => onChange("email", value)} />
      </div>
    </>
  );
}
