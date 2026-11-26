import { Link } from "react-router-dom";
import { CheckboxField, SelectField, TextAreaField, TextField } from "../../components/form-items";
import type { CustomerFormData } from "../../services/formDataApi";
import { PREFERRED_CONTACTS, type CustomerForm } from "./model";

type CustomerTabProps = {
  tab: string;
  form: CustomerForm;
  errors: Record<string, string>;
  data: CustomerFormData;
  customerId?: string;
  hasAccount: boolean;
  accountId?: string;
  member?: { id: string; number: string } | null;
  onChange: (form: CustomerForm) => void;
};

export function CustomerTab({ tab, form, errors, data, customerId, hasAccount, accountId, member, onChange }: CustomerTabProps) {
  function set<K extends keyof CustomerForm>(key: K, value: CustomerForm[K]) {
    onChange({ ...form, [key]: value });
  }

  if (tab === "address") {
    return (
      <div className="form">
        <p className="form-section">Address</p>
        <TextField label="Street" placeholder="Street" tip="The customer's own address. Invoice billing is set on the on-account profile." value={form.street} maxLength={200} error={errors.street} onChange={(value) => set("street", value)} />
        <TextField label="Street line 2" placeholder="Street line 2" value={form.street2} maxLength={200} error={errors.street2} onChange={(value) => set("street2", value)} />
        <div className="form-row">
          <TextField label="Suburb" placeholder="Suburb" value={form.suburb} maxLength={100} error={errors.suburb} onChange={(value) => set("suburb", value)} />
          <TextField label="City" placeholder="City" value={form.city} maxLength={100} error={errors.city} onChange={(value) => set("city", value)} />
        </div>
        <div className="form-row">
          <TextField label="State" placeholder="State" value={form.state} maxLength={100} error={errors.state} onChange={(value) => set("state", value)} />
          <TextField label="Postcode" placeholder="Postcode" value={form.postcode} maxLength={20} error={errors.postcode} onChange={(value) => set("postcode", value)} />
        </div>
        <SelectField
          label="Country"
          value={form.countryId}
          options={data.countries.map((item) => ({ value: item.id, label: item.name }))}
          error={errors.countryId}
          onChange={(value) => set("countryId", value)}
        />
      </div>
    );
  }

  if (tab === "marketing") {
    return (
      <div className="form">
        <p className="form-section">Contact preference</p>
        <SelectField label="Preferred contact" tip="How this customer prefers to be reached." value={form.preferredContact} options={PREFERRED_CONTACTS} error={errors.preferredContact} onChange={(value) => set("preferredContact", value)} />
        <CheckboxField label="Date of birth withheld" tip="Stores no birthday. Day, month, and year are cleared." checked={form.dateOfBirthWithheld} onChange={(value) => set("dateOfBirthWithheld", value)} />
        {form.dateOfBirthWithheld ? null : (
          <div className="form-row">
            <TextField label="Birth day" placeholder="1" type="number" tip="Enter the day and the month together." value={form.birthDay} error={errors.birthDay} onChange={(value) => set("birthDay", value)} />
            <TextField label="Birth month" placeholder="1" type="number" tip="Required when a birth day is entered." value={form.birthMonth} error={errors.birthMonth} onChange={(value) => set("birthMonth", value)} />
            <TextField label="Birth year" placeholder="1990" type="number" tip="Optional. A year needs the day and month as well." value={form.birthYear} error={errors.birthYear} onChange={(value) => set("birthYear", value)} />
          </div>
        )}
        <div className="form-row">
          <TextField label="Tax number" placeholder="Tax number" tip="The customer's tax number. It is not your business number." value={form.taxNumber} maxLength={50} error={errors.taxNumber} onChange={(value) => set("taxNumber", value)} />
          <TextField label="Website" placeholder="https://" value={form.website} maxLength={300} error={errors.website} onChange={(value) => set("website", value)} />
        </div>
        <TextAreaField label="Note" placeholder="Notes for staff" value={form.note} maxLength={4000} error={errors.note} onChange={(value) => set("note", value)} />
        <p className="form-section">Loyalty</p>
        <p className="calc-line">
          {member ? (
            <>
              {"Loyalty member "}
              <Link to={`/loyalty/members/${member.id}`}>{member.number}</Link>
            </>
          ) : customerId ? (
            <>
              {"Not a loyalty member. Enrol them in "}
              <Link to="/loyalty/members">Loyalty & gift cards › Members</Link>.
            </>
          ) : (
            "Save the customer, then enrol them in Loyalty & gift cards › Members."
          )}
        </p>
        <p className="form-section">Marketing</p>
        <div className="check-grid">
          <CheckboxField label="Email" tip="They agreed to marketing by email." checked={form.marketingEmail} onChange={(value) => set("marketingEmail", value)} />
          <CheckboxField label="SMS" tip="They agreed to marketing by text message." checked={form.marketingSms} onChange={(value) => set("marketingSms", value)} />
          <CheckboxField label="Post" tip="They agreed to marketing by post." checked={form.marketingPost} onChange={(value) => set("marketingPost", value)} />
          <CheckboxField label="Photo consent" tip="They agreed you may use their photo." checked={form.photoConsent} onChange={(value) => set("photoConsent", value)} />
          <CheckboxField label="Export to web" tip="Include this customer when customers are exported for the website." checked={form.exportToWeb} onChange={(value) => set("exportToWeb", value)} />
        </div>
      </div>
    );
  }

  if (tab === "jewellery") {
    return (
      <div className="form">
        <p className="form-section">Jewellery</p>
        <div className="form-row">
          <TextField label="Ring size" placeholder="Ring size" tip="A note for staff. It does not change a product or a price." value={form.ringSize} maxLength={20} error={errors.ringSize} onChange={(value) => set("ringSize", value)} />
          <TextField label="Preferred metal" placeholder="Preferred metal" tip="A note for staff, such as gold or silver." value={form.preferredMetal} maxLength={50} error={errors.preferredMetal} onChange={(value) => set("preferredMetal", value)} />
        </div>
        <div className="form-row">
          <TextField label="Preferred stone" placeholder="Preferred stone" tip="A note for staff, such as diamond." value={form.preferredStone} maxLength={50} error={errors.preferredStone} onChange={(value) => set("preferredStone", value)} />
          <TextField label="Anniversary" placeholder="Anniversary" tip="A date or note, such as 14 June. It is not a birthday." value={form.anniversary} maxLength={20} error={errors.anniversary} onChange={(value) => set("anniversary", value)} />
        </div>
        <TextField label="Partner name" placeholder="Partner name" tip="Kept for staff. It is not a second customer." value={form.partnerName} maxLength={200} error={errors.partnerName} onChange={(value) => set("partnerName", value)} />
      </div>
    );
  }

  return (
    <div className="form">
      <p className="form-section">Customer</p>
      <div className="form-row">
        <TextField label="Name" placeholder="Customer name" tip="The name staff see in the customer list." value={form.displayName} autoFocus maxLength={200} error={errors.displayName} onChange={(value) => set("displayName", value)} />
        <TextField
          label="Customer number"
          placeholder="Assigned if blank"
          value={form.customerNumber}
          maxLength={50}
          tip="Leave blank and the next number is assigned, such as C00001. Each number is used once."
          error={errors.customerNumber}
          onChange={(value) => set("customerNumber", value)}
        />
      </div>
      <div className="form-row">
        <TextField label="First name" placeholder="First name" value={form.firstName} maxLength={100} error={errors.firstName} onChange={(value) => set("firstName", value)} />
        <TextField label="Last name" placeholder="Last name" value={form.lastName} maxLength={100} error={errors.lastName} onChange={(value) => set("lastName", value)} />
      </div>
      <TextField label="Company" placeholder="Company name" tip="The business this person belongs to. It is not the name shown in the list." value={form.companyName} maxLength={200} error={errors.companyName} onChange={(value) => set("companyName", value)} />
      <div className="form-row">
        <TextField label="Email" placeholder="name@company.com" type="email" value={form.email} maxLength={200} error={errors.email} onChange={(value) => set("email", value)} />
        <TextField label="Phone" placeholder="Phone" type="tel" value={form.phone} maxLength={30} error={errors.phone} onChange={(value) => set("phone", value)} />
      </div>
      <TextField label="Mobile" placeholder="Mobile" type="tel" value={form.mobile} maxLength={30} error={errors.mobile} onChange={(value) => set("mobile", value)} />
      <div className="form-row">
        <SelectField
          label="Customer group"
          value={form.customerGroupId}
          tip="One group per customer. That group's discount and special prices apply to them."
          options={data.groups.map((item) => ({ value: item.id, label: item.isDefault ? `${item.name} (default)` : item.name }))}
          error={errors.customerGroupId}
          onChange={(value) => set("customerGroupId", value)}
        />
        <SelectField
          label="Home shop"
          tip="The shop this customer usually visits."
          value={form.homeLocationId}
          options={data.locations.map((item) => ({ value: item.id, label: item.name }))}
          error={errors.homeLocationId}
          onChange={(value) => set("homeLocationId", value)}
        />
      </div>
      <CheckboxField label="Active customer" tip="Turn this off to keep the customer on file without showing them as current." checked={form.isActive} onChange={(value) => set("isActive", value)} />
      {customerId && hasAccount && accountId ? (
        <Link className="text-btn" to={`/customers/accounts/${accountId}`}>
          Open on-account profile
        </Link>
      ) : null}
      {customerId && !hasAccount ? (
        <Link className="text-btn" to={`/customers/accounts/new?customerId=${customerId}`}>
          Add on-account profile
        </Link>
      ) : null}
    </div>
  );
}
