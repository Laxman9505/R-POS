import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { EditorScreen } from "../../components/catalogue/EditorScreen";
import { CheckboxField, NewTag, SelectField, TextAreaField, TextField } from "../../components/form-items";
import { isNewField } from "../../constants/newFields";
import { ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { getSupplierFormData, type SupplierFormData } from "../../services/formDataApi";
import { createSupplier, getSupplier, updateSupplier, type Supplier } from "../../services/supplierApi";

type FormState = {
  name: string;
  code: string;
  description: string;
  defaultMarkupPercent: string;
  contactName: string;
  email: string;
  phone: string;
  mobile: string;
  website: string;
  street: string;
  street2: string;
  suburb: string;
  city: string;
  state: string;
  postcode: string;
  countryId: string;
  countryOfOriginId: string;
  paymentTerms: string;
  freightTerms: string;
  purchaseOrderEmail: string;
  orderingMethod: string;
  minimumOrderValue: string;
  leadTimeDays: string;
  orderCutoffTime: string;
  deliveryDays: string[];
  returnsPolicy: string;
  depositRequired: boolean;
  isActive: boolean;
};

const emptyForm: FormState = {
  name: "",
  code: "",
  description: "",
  defaultMarkupPercent: "",
  contactName: "",
  email: "",
  phone: "",
  mobile: "",
  website: "",
  street: "",
  street2: "",
  suburb: "",
  city: "",
  state: "",
  postcode: "",
  countryId: "",
  countryOfOriginId: "",
  paymentTerms: "",
  freightTerms: "",
  purchaseOrderEmail: "",
  orderingMethod: "",
  minimumOrderValue: "",
  leadTimeDays: "",
  orderCutoffTime: "",
  deliveryDays: [],
  returnsPolicy: "",
  depositRequired: false,
  isActive: true,
};

export default function SupplierEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [options, setOptions] = useState<SupplierFormData>({ countries: [], paymentTerms: [], freightTerms: [], orderingMethods: [], deliveryDays: [] });
  const [form, setForm] = useState<FormState>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formDataReady, setFormDataReady] = useState(false);
  const [recordReady, setRecordReady] = useState(!id);
  const [saving, setSaving] = useState(false);
  const ready = formDataReady && recordReady;

  useEffect(() => {
    let live = true;
    getSupplierFormData()
      .then((result) => {
        if (live) {
          setOptions(result);
          setFormDataReady(true);
        }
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
  }, [id, toast]);

  useEffect(() => {
    if (!id) {
      return;
    }
    let live = true;
    getSupplier(id)
      .then((record) => {
        if (!live) {
          return;
        }
        setForm(fromRecord(record));
        setRecordReady(true);
      })
      .catch((error) => {
        if (!live) {
          return;
        }
        toast.error(readApiError(error));
        navigate("/suppliers");
      });
    return () => {
      live = false;
    };
  }, [id, navigate, toast]);

  const countryOptions = [{ value: "", label: "Select a country" }, ...options.countries.map((country) => ({ value: country.id, label: country.name }))];

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function submit() {
    const next: Record<string, string> = {};
    const name = form.name.trim();
    const code = form.code.trim();
    if (!name) {
      next.name = "Supplier name is required.";
    } else if (name.length > 200) {
      next.name = "Supplier name is too long.";
    }
    if (!code) {
      next.code = "Supplier code is required.";
    } else if (code.length > 50) {
      next.code = "Supplier code is too long.";
    }

    let defaultMarkupPercent: number | null = null;
    if (form.defaultMarkupPercent.trim()) {
      const value = Number(form.defaultMarkupPercent);
      if (Number.isNaN(value) || value < 0) {
        next.defaultMarkupPercent = "Default markup must be zero or more.";
      } else {
        defaultMarkupPercent = value;
      }
    }

    const email = form.email.trim();
    if (email && !email.includes("@")) {
      next.email = "Enter a valid email.";
    }
    const purchaseOrderEmail = form.purchaseOrderEmail.trim();
    if (purchaseOrderEmail && !purchaseOrderEmail.includes("@")) {
      next.purchaseOrderEmail = "Enter a valid email.";
    }

    let minimumOrderValue: number | null = null;
    if (form.minimumOrderValue.trim()) {
      const value = Number(form.minimumOrderValue);
      if (Number.isNaN(value) || value < 0) {
        next.minimumOrderValue = "Minimum order value cannot be negative.";
      } else {
        minimumOrderValue = value;
      }
    }

    let leadTimeDays: number | null = null;
    if (form.leadTimeDays.trim()) {
      const value = Number(form.leadTimeDays);
      if (!Number.isInteger(value) || value < 0 || value > 365) {
        next.leadTimeDays = "Lead time must be a whole number of days up to 365.";
      } else {
        leadTimeDays = value;
      }
    }

    const orderCutoffTime = form.orderCutoffTime.trim();
    if (orderCutoffTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(orderCutoffTime)) {
      next.orderCutoffTime = "Enter the cut-off time as HH:mm, such as 14:00.";
    }

    setErrors(next);
    if (Object.keys(next).length > 0) {
      return;
    }

    const request = {
      name,
      code,
      description: blank(form.description),
      defaultMarkupPercent,
      contactName: blank(form.contactName),
      email: blank(email),
      phone: blank(form.phone),
      mobile: blank(form.mobile),
      website: blank(form.website),
      street: blank(form.street),
      street2: blank(form.street2),
      suburb: blank(form.suburb),
      city: blank(form.city),
      state: blank(form.state),
      postcode: blank(form.postcode),
      countryId: form.countryId || null,
      countryOfOriginId: form.countryOfOriginId || null,
      paymentTerms: form.paymentTerms || null,
      freightTerms: form.freightTerms || null,
      purchaseOrderEmail: blank(purchaseOrderEmail),
      orderingMethod: form.orderingMethod || null,
      minimumOrderValue,
      leadTimeDays,
      orderCutoffTime: blank(orderCutoffTime),
      deliveryDays: form.deliveryDays,
      returnsPolicy: blank(form.returnsPolicy),
      depositRequired: form.depositRequired,
      isActive: form.isActive,
    };

    setSaving(true);
    const save = id ? updateSupplier(id, request) : createSupplier(request);
    save
      .then(() => {
        toast.success(id ? "Supplier updated." : "Supplier saved.");
        navigate("/suppliers");
      })
      .catch((error) => {
        toast.error(readApiError(error));
        setSaving(false);
      });
  }

  if (!ready) {
    return <ScreenLoader label="Loading supplier" />;
  }

  return (
    <EditorScreen title={id ? "Edit supplier" : "Add supplier"} backTo="/suppliers" backLabel="Suppliers" saving={saving} saveLabel="Save" onSubmit={submit}>
      <div className="form">
        <p className="form-section">Supplier</p>
        <div className="form-row">
          <TextField label="Name" placeholder="Supplier name" value={form.name} autoFocus maxLength={200} error={errors.name} onChange={(value) => set("name", value)} />
          <TextField
            label="Code"
            placeholder="Supplier code"
            value={form.code}
            maxLength={50}
            hint="Stored in capitals."
            error={errors.code}
            onChange={(value) => set("code", value)}
          />
        </div>
        <TextAreaField label="Description" placeholder="Describe this supplier" value={form.description} maxLength={2000} onChange={(value) => set("description", value)} />
        <TextField
          label="Default markup %"
          placeholder="0"
          type="number"
          value={form.defaultMarkupPercent}
          hint="A record for staff. It does not change product prices."
          error={errors.defaultMarkupPercent}
          onChange={(value) => set("defaultMarkupPercent", value)}
        />
        <CheckboxField label="Active supplier" checked={form.isActive} onChange={(value) => set("isActive", value)} />

        <p className="form-section">Contact</p>
        <TextField label="Contact name" placeholder="Contact name" value={form.contactName} maxLength={200} onChange={(value) => set("contactName", value)} />
        <div className="form-row">
          <TextField label="Email" placeholder="name@company.com" type="email" value={form.email} maxLength={200} error={errors.email} onChange={(value) => set("email", value)} />
          <TextField label="Website" placeholder="https://" value={form.website} maxLength={300} onChange={(value) => set("website", value)} />
        </div>
        <div className="form-row">
          <TextField label="Phone" placeholder="Phone" type="tel" value={form.phone} maxLength={30} onChange={(value) => set("phone", value)} />
          <TextField label="Mobile" placeholder="Mobile" type="tel" value={form.mobile} maxLength={30} onChange={(value) => set("mobile", value)} />
        </div>

        <p className="form-section">Address</p>
        <TextField label="Street" placeholder="Street" value={form.street} maxLength={200} onChange={(value) => set("street", value)} />
        <TextField label="Street line 2" placeholder="Street line 2" value={form.street2} maxLength={200} onChange={(value) => set("street2", value)} />
        <div className="form-row">
          <TextField label="Suburb" placeholder="Suburb" value={form.suburb} maxLength={100} onChange={(value) => set("suburb", value)} />
          <TextField label="City" placeholder="City" value={form.city} maxLength={100} onChange={(value) => set("city", value)} />
        </div>
        <div className="form-row">
          <TextField label="State" placeholder="State" value={form.state} maxLength={100} onChange={(value) => set("state", value)} />
          <TextField label="Postcode" placeholder="Postcode" value={form.postcode} maxLength={20} onChange={(value) => set("postcode", value)} />
        </div>
        <SelectField
          label="Country"
          placeholder="Select a country"
          value={form.countryId}
          options={countryOptions.filter((item) => item.value !== "")}
          onChange={(value) => set("countryId", value)}
        />

        <p className="form-section">Buying</p>
        <SelectField
          label="Country of origin"
          placeholder="Select a country of origin"
          value={form.countryOfOriginId}
          options={countryOptions.filter((item) => item.value !== "")}
          onChange={(value) => set("countryOfOriginId", value)}
        />
        <div className="form-row">
          <SelectField
            label="Payment terms"
            placeholder="Select payment terms"
            value={form.paymentTerms}
            options={options.paymentTerms}
            isNew={isNewField("supplier.paymentTerms")}
            onChange={(value) => set("paymentTerms", value)}
          />
          <SelectField
            label="Freight terms"
            placeholder="Select freight terms"
            value={form.freightTerms}
            options={options.freightTerms}
            isNew={isNewField("supplier.freightTerms")}
            onChange={(value) => set("freightTerms", value)}
          />
        </div>
        <CheckboxField label="Deposit required" checked={form.depositRequired} onChange={(value) => set("depositRequired", value)} />

        <p className="form-section">Ordering</p>
        <div className="form-row">
          <SelectField
            label="Ordering method"
            placeholder="Select how you order"
            value={form.orderingMethod}
            options={options.orderingMethods}
            isNew={isNewField("supplier.orderingMethod")}
            onChange={(value) => set("orderingMethod", value)}
          />
          <TextField
            label="Purchase order email"
            placeholder="orders@supplier.com"
            type="email"
            value={form.purchaseOrderEmail}
            maxLength={200}
            hint="Purchase orders are emailed here. Leave blank to use the contact email."
            isNew={isNewField("supplier.purchaseOrderEmail")}
            error={errors.purchaseOrderEmail}
            onChange={(value) => set("purchaseOrderEmail", value)}
          />
        </div>
        <div className="form-row">
          <TextField
            label="Minimum order value"
            placeholder="0.00"
            type="number"
            value={form.minimumOrderValue}
            isNew={isNewField("supplier.minimumOrderValue")}
            error={errors.minimumOrderValue}
            onChange={(value) => set("minimumOrderValue", value)}
          />
          <TextField
            label="Lead time (days)"
            placeholder="0"
            type="number"
            value={form.leadTimeDays}
            isNew={isNewField("supplier.leadTimeDays")}
            error={errors.leadTimeDays}
            onChange={(value) => set("leadTimeDays", value)}
          />
        </div>
        <div className="form-row">
          <TextField
            label="Order cut-off time"
            placeholder="14:00"
            value={form.orderCutoffTime}
            maxLength={5}
            isNew={isNewField("supplier.orderCutoffTime")}
            error={errors.orderCutoffTime}
            onChange={(value) => set("orderCutoffTime", value)}
          />
        </div>
        <p className="form-subhead">Delivery days {isNewField("supplier.deliveryDays") ? <NewTag /> : null}</p>
        <div className="check-grid">
          {options.deliveryDays.map((day) => (
            <CheckboxField
              key={day.value}
              label={day.label}
              checked={form.deliveryDays.includes(day.value)}
              onChange={(checked) => set("deliveryDays", checked ? [...form.deliveryDays, day.value] : form.deliveryDays.filter((item) => item !== day.value))}
            />
          ))}
        </div>
        <TextAreaField
          label="Returns policy"
          placeholder="How returns and credits work with this supplier"
          value={form.returnsPolicy}
          maxLength={1000}
          isNew={isNewField("supplier.returnsPolicy")}
          onChange={(value) => set("returnsPolicy", value)}
        />
      </div>
    </EditorScreen>
  );
}

function blank(value: string) {
  const text = value.trim();
  return text ? text : null;
}

function fromRecord(record: Supplier): FormState {
  return {
    name: record.name,
    code: record.code,
    description: record.description || "",
    defaultMarkupPercent: record.defaultMarkupPercent == null ? "" : String(record.defaultMarkupPercent),
    contactName: record.contactName || "",
    email: record.email || "",
    phone: record.phone || "",
    mobile: record.mobile || "",
    website: record.website || "",
    street: record.street || "",
    street2: record.street2 || "",
    suburb: record.suburb || "",
    city: record.city || "",
    state: record.state || "",
    postcode: record.postcode || "",
    countryId: record.countryId || "",
    countryOfOriginId: record.countryOfOriginId || "",
    paymentTerms: record.paymentTerms || "",
    freightTerms: record.freightTerms || "",
    purchaseOrderEmail: record.purchaseOrderEmail || "",
    orderingMethod: record.orderingMethod || "",
    minimumOrderValue: record.minimumOrderValue == null ? "" : String(record.minimumOrderValue),
    leadTimeDays: record.leadTimeDays == null ? "" : String(record.leadTimeDays),
    orderCutoffTime: record.orderCutoffTime || "",
    deliveryDays: record.deliveryDays || [],
    returnsPolicy: record.returnsPolicy || "",
    depositRequired: record.depositRequired,
    isActive: record.isActive,
  };
}
