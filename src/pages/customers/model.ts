import type { TabItem } from "../../components/ui";
import type {
  Customer,
  CustomerAccount,
  CustomerAccountSave,
  CustomerGroup,
  CustomerGroupSave,
  CustomerInvoice,
  CustomerInvoiceSave,
  CustomerPayment,
  CustomerPaymentSave,
  CustomerSave,
} from "../../services/customerApi";

export const MODULE_TABS = [
  { id: "customers", label: "Customers" },
  { id: "groups", label: "Customer groups" },
  { id: "accounts", label: "On account" },
] as const;

export const CUSTOMER_TABS: TabItem[] = [
  { id: "details", label: "Details" },
  { id: "address", label: "Address" },
  { id: "marketing", label: "Marketing" },
  { id: "jewellery", label: "Jewellery" },
];

export const ACCOUNT_TABS: TabItem[] = [
  { id: "account", label: "Account" },
  { id: "billing", label: "Billing" },
  { id: "invoices", label: "Invoices" },
  { id: "payments", label: "Payments" },
];

export const PREFERRED_CONTACTS = [
  { value: "sms", label: "SMS" },
  { value: "email", label: "Email" },
  { value: "phone", label: "Phone" },
  { value: "app", label: "App" },
] as const;

export const STATEMENT_FREQUENCIES = [
  { value: "monthly", label: "Monthly" },
  { value: "fortnightly", label: "Fortnightly" },
  { value: "weekly", label: "Weekly" },
  { value: "on_request", label: "On request" },
] as const;

export const INVOICE_DELIVERIES = [
  { value: "email_pdf", label: "Email PDF" },
  { value: "portal", label: "Portal" },
  { value: "consolidated_monthly", label: "Consolidated monthly" },
  { value: "integration", label: "Integration" },
] as const;

export const TAX_TREATMENTS = [
  { value: "country_default", label: "Country default" },
  { value: "exempt", label: "Exempt" },
  { value: "export", label: "Export" },
  { value: "custom", label: "Custom" },
] as const;

export const CREDIT_CONTROLS = [
  { value: "manager_approval", label: "Manager approval" },
  { value: "block", label: "Block" },
  { value: "owner_approval", label: "Owner approval" },
] as const;

export const ACCOUNT_STATUSES = [
  { value: "active", label: "Active" },
  { value: "on_hold", label: "On hold" },
] as const;

export const INVOICE_KINDS = [
  { value: "invoice", label: "Invoice" },
  { value: "opening_balance", label: "Opening balance" },
  { value: "credit_note", label: "Credit note" },
] as const;

export const INVOICE_STATUSES = [
  { value: "open", label: "Open" },
  { value: "part_paid", label: "Part paid" },
  { value: "paid", label: "Paid" },
  { value: "void", label: "Void" },
] as const;

export const PAYMENT_METHODS = [
  { value: "cash", label: "Cash" },
  { value: "card", label: "Card" },
  { value: "bank", label: "Bank" },
] as const;

export const STATUS_FILTER = [
  { value: "", label: "All statuses" },
  { value: "true", label: "Active" },
  { value: "false", label: "Inactive" },
] as const;

const CUSTOMER_FIELD_TAB: Record<string, string> = {
  displayName: "details",
  customerNumber: "details",
  firstName: "details",
  lastName: "details",
  companyName: "details",
  email: "details",
  phone: "details",
  mobile: "details",
  customerGroupId: "details",
  homeLocationId: "details",
  street: "address",
  street2: "address",
  suburb: "address",
  city: "address",
  state: "address",
  postcode: "address",
  countryId: "address",
  birthDay: "marketing",
  birthMonth: "marketing",
  birthYear: "marketing",
  preferredContact: "marketing",
  taxNumber: "marketing",
  website: "marketing",
  note: "marketing",
  ringSize: "jewellery",
  preferredMetal: "jewellery",
  preferredStone: "jewellery",
  anniversary: "jewellery",
  partnerName: "jewellery",
};

const ACCOUNT_FIELD_TAB: Record<string, string> = {
  customerId: "account",
  legalName: "account",
  accountEmail: "account",
  accountCode: "account",
  termsDays: "account",
  creditLimit: "account",
  minimumOrder: "account",
  statementFrequency: "account",
  invoiceDelivery: "account",
  taxTreatment: "account",
  creditControl: "account",
  status: "account",
  holdReason: "account",
  authorisedBuyers: "account",
  note: "account",
  billingStreet: "billing",
  billingStreet2: "billing",
  billingSuburb: "billing",
  billingCity: "billing",
  billingState: "billing",
  billingPostcode: "billing",
  billingCountryId: "billing",
};

export function optionLabel(options: readonly { value: string; label: string }[], value: string) {
  return options.find((item) => item.value === value)?.label || value || "—";
}

export function moneyText(value: number | null | undefined) {
  if (value == null || Number.isNaN(value)) {
    return "—";
  }
  return `$${value.toFixed(2)}`;
}

export function today() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function revealFormError() {
  window.setTimeout(() => {
    document.querySelector(".editor-panel .field-error")?.scrollIntoView({ block: "center" });
  }, 100);
}

export function firstInvalidTab(errors: Record<string, string>, tabs: readonly TabItem[], fields: Record<string, string>) {
  for (const item of tabs) {
    if (Object.keys(errors).some((key) => fields[key] === item.id)) {
      return item.id;
    }
  }
  return tabs[0]?.id || "details";
}

export function firstInvalidMessage(errors: Record<string, string>, tab: string, fields: Record<string, string>) {
  for (const [key, message] of Object.entries(errors)) {
    if (fields[key] === tab) {
      return message;
    }
  }
  return Object.values(errors)[0] || "Check the highlighted fields.";
}

export function focusCustomerError(message: string) {
  const text = message.toLowerCase();
  const pairs: Array<[string, string, string]> = [
    ["customer number", "details", "customerNumber"],
    ["email", "details", "email"],
    ["phone", "details", "phone"],
    ["customer group", "details", "customerGroupId"],
    ["shop", "details", "homeLocationId"],
    ["country", "address", "countryId"],
    ["birthday", "marketing", "birthDay"],
    ["contact this customer", "marketing", "preferredContact"],
    ["sms", "marketing", "preferredContact"],
    ["customer name", "details", "displayName"],
    ["first name", "details", "firstName"],
    ["last name", "details", "lastName"],
    ["company", "details", "companyName"],
    ["mobile", "details", "mobile"],
    ["tax number", "marketing", "taxNumber"],
    ["website", "marketing", "website"],
    ["note", "marketing", "note"],
    ["street", "address", "street"],
    ["suburb", "address", "suburb"],
    ["city", "address", "city"],
    ["state", "address", "state"],
    ["postcode", "address", "postcode"],
    ["ring size", "jewellery", "ringSize"],
    ["metal", "jewellery", "preferredMetal"],
    ["stone", "jewellery", "preferredStone"],
    ["anniversary", "jewellery", "anniversary"],
    ["partner", "jewellery", "partnerName"],
  ];
  return matchFocus(text, pairs);
}

export function focusAccountError(message: string) {
  const text = message.toLowerCase();
  const pairs: Array<[string, string, string]> = [
    ["already has an on-account", "account", "customerId"],
    ["customer was not found", "account", "customerId"],
    ["legal name", "account", "legalName"],
    ["accounts email", "account", "accountEmail"],
    ["account code", "account", "accountCode"],
    ["payment terms", "account", "termsDays"],
    ["credit limit", "account", "creditLimit"],
    ["minimum order", "account", "minimumOrder"],
    ["statement", "account", "statementFrequency"],
    ["invoice delivery", "account", "invoiceDelivery"],
    ["tax treatment", "account", "taxTreatment"],
    ["credit control", "account", "creditControl"],
    ["on hold", "account", "status"],
    ["hold reason", "account", "holdReason"],
    ["authorised buyers", "account", "authorisedBuyers"],
    ["billing country", "billing", "billingCountryId"],
    ["billing street", "billing", "billingStreet"],
    ["billing suburb", "billing", "billingSuburb"],
    ["billing city", "billing", "billingCity"],
    ["billing state", "billing", "billingState"],
    ["billing postcode", "billing", "billingPostcode"],
    ["note", "account", "note"],
  ];
  return matchFocus(text, pairs);
}

function matchFocus(text: string, pairs: Array<[string, string, string]>) {
  for (const [needle, tab, field] of pairs) {
    if (text.includes(needle)) {
      return { tab, field };
    }
  }
  return { tab: "", field: "" };
}

export function customerTabFor(errors: Record<string, string>) {
  return firstInvalidTab(errors, CUSTOMER_TABS, CUSTOMER_FIELD_TAB);
}

export function customerMessageFor(errors: Record<string, string>, tab: string) {
  return firstInvalidMessage(errors, tab, CUSTOMER_FIELD_TAB);
}

export function accountTabFor(errors: Record<string, string>) {
  return firstInvalidTab(errors, ACCOUNT_TABS, ACCOUNT_FIELD_TAB);
}

export function accountMessageFor(errors: Record<string, string>, tab: string) {
  return firstInvalidMessage(errors, tab, ACCOUNT_FIELD_TAB);
}

export type GroupForm = {
  name: string;
  code: string;
  description: string;
  discountPercent: string;
  sortOrder: string;
  isActive: boolean;
  isDefault: boolean;
};

export function emptyGroup(): GroupForm {
  return { name: "", code: "", description: "", discountPercent: "", sortOrder: "0", isActive: true, isDefault: false };
}

export function groupFromRecord(record: CustomerGroup): GroupForm {
  return {
    name: record.name,
    code: record.code || "",
    description: record.description || "",
    discountPercent: record.discountPercent == null ? "" : String(record.discountPercent),
    sortOrder: String(record.sortOrder),
    isActive: record.isActive,
    isDefault: record.isDefault,
  };
}

export function buildGroup(form: GroupForm) {
  const errors: Record<string, string> = {};
  const name = form.name.trim();
  if (!name) {
    errors.name = "Group name is required.";
  } else if (name.length > 200) {
    errors.name = "Group name is too long.";
  }
  if (form.code.trim().length > 50) {
    errors.code = "Group code is too long.";
  }
  if (form.description.trim().length > 2000) {
    errors.description = "Group description is too long.";
  }
  const discountPercent = optionalNumber(form.discountPercent, "Discount", errors, "discountPercent", 0, 100);
  const sortOrder = wholeNumber(form.sortOrder, "Sort order", errors, "sortOrder");
  if (form.isDefault && !form.isActive) {
    errors.isDefault = "The default group stays active.";
  }
  const request: CustomerGroupSave = {
    name,
    code: textOrNull(form.code),
    description: textOrNull(form.description),
    discountPercent,
    sortOrder: sortOrder ?? 0,
    isActive: form.isActive,
    isDefault: form.isDefault,
  };
  return { request, errors };
}

export type CustomerForm = {
  customerNumber: string;
  displayName: string;
  firstName: string;
  lastName: string;
  companyName: string;
  email: string;
  phone: string;
  mobile: string;
  customerGroupId: string;
  homeLocationId: string;
  birthDay: string;
  birthMonth: string;
  birthYear: string;
  dateOfBirthWithheld: boolean;
  preferredContact: string;
  taxNumber: string;
  website: string;
  note: string;
  marketingEmail: boolean;
  marketingSms: boolean;
  marketingPost: boolean;
  photoConsent: boolean;
  exportToWeb: boolean;
  isActive: boolean;
  street: string;
  street2: string;
  suburb: string;
  city: string;
  state: string;
  postcode: string;
  countryId: string;
  ringSize: string;
  preferredMetal: string;
  preferredStone: string;
  anniversary: string;
  partnerName: string;
};

export function emptyCustomer(): CustomerForm {
  return {
    customerNumber: "",
    displayName: "",
    firstName: "",
    lastName: "",
    companyName: "",
    email: "",
    phone: "",
    mobile: "",
    customerGroupId: "",
    homeLocationId: "",
    birthDay: "",
    birthMonth: "",
    birthYear: "",
    dateOfBirthWithheld: false,
    preferredContact: "sms",
    taxNumber: "",
    website: "",
    note: "",
    marketingEmail: false,
    marketingSms: false,
    marketingPost: false,
    photoConsent: false,
    exportToWeb: false,
    isActive: true,
    street: "",
    street2: "",
    suburb: "",
    city: "",
    state: "",
    postcode: "",
    countryId: "",
    ringSize: "",
    preferredMetal: "",
    preferredStone: "",
    anniversary: "",
    partnerName: "",
  };
}

export function customerFromRecord(record: Customer): CustomerForm {
  return {
    customerNumber: record.customerNumber,
    displayName: record.displayName,
    firstName: record.firstName || "",
    lastName: record.lastName || "",
    companyName: record.companyName || "",
    email: record.email || "",
    phone: record.phone,
    mobile: record.mobile || "",
    customerGroupId: record.customerGroupId || "",
    homeLocationId: record.homeLocationId || "",
    birthDay: record.birthDay == null ? "" : String(record.birthDay),
    birthMonth: record.birthMonth == null ? "" : String(record.birthMonth),
    birthYear: record.birthYear == null ? "" : String(record.birthYear),
    dateOfBirthWithheld: record.dateOfBirthWithheld,
    preferredContact: record.preferredContact || "sms",
    taxNumber: record.taxNumber || "",
    website: record.website || "",
    note: record.note || "",
    marketingEmail: record.marketingEmail,
    marketingSms: record.marketingSms,
    marketingPost: record.marketingPost,
    photoConsent: record.photoConsent,
    exportToWeb: record.exportToWeb,
    isActive: record.isActive,
    street: record.street || "",
    street2: record.street2 || "",
    suburb: record.suburb || "",
    city: record.city || "",
    state: record.state || "",
    postcode: record.postcode || "",
    countryId: record.countryId || "",
    ringSize: record.ringSize || "",
    preferredMetal: record.preferredMetal || "",
    preferredStone: record.preferredStone || "",
    anniversary: record.anniversary || "",
    partnerName: record.partnerName || "",
  };
}

export function buildCustomer(form: CustomerForm) {
  const errors: Record<string, string> = {};
  const displayName = requiredText(form.displayName, "Customer name", errors, "displayName", 200);
  const phone = requiredText(form.phone, "Phone", errors, "phone", 30);
  optionalLength(form.customerNumber, 50, "Customer number is too long.", errors, "customerNumber");
  optionalLength(form.firstName, 100, "First name is too long.", errors, "firstName");
  optionalLength(form.lastName, 100, "Last name is too long.", errors, "lastName");
  optionalLength(form.companyName, 200, "Company name is too long.", errors, "companyName");
  optionalLength(form.mobile, 30, "Mobile is too long.", errors, "mobile");
  const email = form.email.trim();
  if (email && !email.includes("@")) {
    errors.email = "Enter a valid email.";
  } else if (email.length > 200) {
    errors.email = "Email is too long.";
  }
  if (!form.preferredContact) {
    errors.preferredContact = "Choose how to contact this customer.";
  }
  const birthday = birthdayParts(form, errors);
  optionalLength(form.taxNumber, 50, "Tax number is too long.", errors, "taxNumber");
  optionalLength(form.website, 300, "Website is too long.", errors, "website");
  optionalLength(form.note, 4000, "Note is too long.", errors, "note");
  optionalLength(form.street, 200, "Street is too long.", errors, "street");
  optionalLength(form.street2, 200, "Street is too long.", errors, "street2");
  optionalLength(form.suburb, 100, "Suburb is too long.", errors, "suburb");
  optionalLength(form.city, 100, "City is too long.", errors, "city");
  optionalLength(form.state, 100, "State is too long.", errors, "state");
  optionalLength(form.postcode, 20, "Postcode is too long.", errors, "postcode");
  optionalLength(form.ringSize, 20, "Ring size is too long.", errors, "ringSize");
  optionalLength(form.preferredMetal, 50, "Preferred metal is too long.", errors, "preferredMetal");
  optionalLength(form.preferredStone, 50, "Preferred stone is too long.", errors, "preferredStone");
  optionalLength(form.anniversary, 20, "Anniversary is too long.", errors, "anniversary");
  optionalLength(form.partnerName, 200, "Partner name is too long.", errors, "partnerName");

  const request: CustomerSave = {
    customerNumber: textOrNull(form.customerNumber),
    displayName,
    firstName: textOrNull(form.firstName),
    lastName: textOrNull(form.lastName),
    companyName: textOrNull(form.companyName),
    email: email ? email : null,
    phone,
    mobile: textOrNull(form.mobile),
    customerGroupId: form.customerGroupId || null,
    homeLocationId: form.homeLocationId || null,
    birthDay: birthday.day,
    birthMonth: birthday.month,
    birthYear: birthday.year,
    dateOfBirthWithheld: form.dateOfBirthWithheld,
    preferredContact: form.preferredContact || "sms",
    taxNumber: textOrNull(form.taxNumber),
    website: textOrNull(form.website),
    note: textOrNull(form.note),
    marketingEmail: form.marketingEmail,
    marketingSms: form.marketingSms,
    marketingPost: form.marketingPost,
    photoConsent: form.photoConsent,
    exportToWeb: form.exportToWeb,
    isActive: form.isActive,
    street: textOrNull(form.street),
    street2: textOrNull(form.street2),
    suburb: textOrNull(form.suburb),
    city: textOrNull(form.city),
    state: textOrNull(form.state),
    postcode: textOrNull(form.postcode),
    countryId: form.countryId || null,
    ringSize: textOrNull(form.ringSize),
    preferredMetal: textOrNull(form.preferredMetal),
    preferredStone: textOrNull(form.preferredStone),
    anniversary: textOrNull(form.anniversary),
    partnerName: textOrNull(form.partnerName),
  };
  return { request, errors };
}

export type AccountForm = {
  customerId: string;
  customerName: string;
  legalName: string;
  accountEmail: string;
  accountCode: string;
  termsDays: string;
  creditLimit: string;
  minimumOrder: string;
  purchaseOrderRequired: boolean;
  statementFrequency: string;
  invoiceDelivery: string;
  taxTreatment: string;
  creditControl: string;
  status: string;
  holdReason: string;
  authorisedBuyers: string;
  note: string;
  billingStreet: string;
  billingStreet2: string;
  billingSuburb: string;
  billingCity: string;
  billingState: string;
  billingPostcode: string;
  billingCountryId: string;
};

export function emptyAccount(customerId = "", customerName = "", legalName = "", accountEmail = ""): AccountForm {
  return {
    customerId,
    customerName,
    legalName,
    accountEmail,
    accountCode: "",
    termsDays: "30",
    creditLimit: "0",
    minimumOrder: "0",
    purchaseOrderRequired: false,
    statementFrequency: "monthly",
    invoiceDelivery: "email_pdf",
    taxTreatment: "country_default",
    creditControl: "manager_approval",
    status: "active",
    holdReason: "",
    authorisedBuyers: "",
    note: "",
    billingStreet: "",
    billingStreet2: "",
    billingSuburb: "",
    billingCity: "",
    billingState: "",
    billingPostcode: "",
    billingCountryId: "",
  };
}

export function accountFromRecord(record: CustomerAccount): AccountForm {
  return {
    customerId: record.customerId,
    customerName: record.customerName,
    legalName: record.legalName,
    accountEmail: record.accountEmail,
    accountCode: record.accountCode || "",
    termsDays: String(record.termsDays),
    creditLimit: String(record.creditLimit),
    minimumOrder: String(record.minimumOrder),
    purchaseOrderRequired: record.purchaseOrderRequired,
    statementFrequency: record.statementFrequency,
    invoiceDelivery: record.invoiceDelivery,
    taxTreatment: record.taxTreatment,
    creditControl: record.creditControl,
    status: record.status,
    holdReason: record.holdReason || "",
    authorisedBuyers: record.authorisedBuyers || "",
    note: record.note || "",
    billingStreet: record.billingStreet || "",
    billingStreet2: record.billingStreet2 || "",
    billingSuburb: record.billingSuburb || "",
    billingCity: record.billingCity || "",
    billingState: record.billingState || "",
    billingPostcode: record.billingPostcode || "",
    billingCountryId: record.billingCountryId || "",
  };
}

export function buildAccount(form: AccountForm) {
  const errors: Record<string, string> = {};
  if (!form.customerId) {
    errors.customerId = "Select a customer.";
  }
  const legalName = requiredText(form.legalName, "Legal name", errors, "legalName", 200);
  const accountEmail = requiredText(form.accountEmail, "Accounts email", errors, "accountEmail", 200);
  if (accountEmail && !accountEmail.includes("@")) {
    errors.accountEmail = "Enter a valid email.";
  }
  optionalLength(form.accountCode, 50, "Account code is too long.", errors, "accountCode");
  const termsDays = wholeNumber(form.termsDays, "Payment terms", errors, "termsDays");
  const creditLimit = moneyNumber(form.creditLimit, "Credit limit", errors, "creditLimit", true);
  const minimumOrder = moneyNumber(form.minimumOrder, "Minimum order", errors, "minimumOrder", true);
  if (!form.statementFrequency) {
    errors.statementFrequency = "Choose how often to send statements.";
  }
  if (!form.invoiceDelivery) {
    errors.invoiceDelivery = "Choose how to send invoices.";
  }
  if (!form.taxTreatment) {
    errors.taxTreatment = "Choose a tax treatment.";
  }
  if (!form.creditControl) {
    errors.creditControl = "Choose what happens at the credit limit.";
  }
  if (!form.status) {
    errors.status = "Choose active or on hold.";
  }
  optionalLength(form.holdReason, 500, "Hold reason is too long.", errors, "holdReason");
  optionalLength(form.authorisedBuyers, 2000, "Authorised buyers is too long.", errors, "authorisedBuyers");
  optionalLength(form.note, 4000, "Note is too long.", errors, "note");
  optionalLength(form.billingStreet, 200, "Billing street is too long.", errors, "billingStreet");
  optionalLength(form.billingStreet2, 200, "Billing street is too long.", errors, "billingStreet2");
  optionalLength(form.billingSuburb, 100, "Billing suburb is too long.", errors, "billingSuburb");
  optionalLength(form.billingCity, 100, "Billing city is too long.", errors, "billingCity");
  optionalLength(form.billingState, 100, "Billing state is too long.", errors, "billingState");
  optionalLength(form.billingPostcode, 20, "Billing postcode is too long.", errors, "billingPostcode");

  const request: CustomerAccountSave = {
    customerId: form.customerId,
    legalName,
    accountEmail,
    accountCode: textOrNull(form.accountCode),
    termsDays: termsDays ?? 0,
    creditLimit: creditLimit ?? 0,
    minimumOrder: minimumOrder ?? 0,
    purchaseOrderRequired: form.purchaseOrderRequired,
    statementFrequency: form.statementFrequency,
    invoiceDelivery: form.invoiceDelivery,
    taxTreatment: form.taxTreatment,
    creditControl: form.creditControl,
    status: form.status,
    holdReason: textOrNull(form.holdReason),
    authorisedBuyers: textOrNull(form.authorisedBuyers),
    note: textOrNull(form.note),
    billingStreet: textOrNull(form.billingStreet),
    billingStreet2: textOrNull(form.billingStreet2),
    billingSuburb: textOrNull(form.billingSuburb),
    billingCity: textOrNull(form.billingCity),
    billingState: textOrNull(form.billingState),
    billingPostcode: textOrNull(form.billingPostcode),
    billingCountryId: form.billingCountryId || null,
  };
  return { request, errors };
}

export type InvoiceForm = {
  invoiceNumber: string;
  kind: string;
  issuedOn: string;
  dueOn: string;
  amount: string;
  status: string;
  reference: string;
  note: string;
};

export function emptyInvoice(): InvoiceForm {
  const date = today();
  return { invoiceNumber: "", kind: "invoice", issuedOn: date, dueOn: date, amount: "", status: "open", reference: "", note: "" };
}

export function invoiceFromRecord(record: CustomerInvoice): InvoiceForm {
  return {
    invoiceNumber: record.invoiceNumber,
    kind: record.kind,
    issuedOn: record.issuedOn,
    dueOn: record.dueOn,
    amount: String(record.amount),
    status: record.status,
    reference: record.reference || "",
    note: record.note || "",
  };
}

export function buildInvoice(form: InvoiceForm) {
  const errors: Record<string, string> = {};
  if (!form.issuedOn) {
    errors.issuedOn = "Enter the invoice date.";
  }
  if (form.issuedOn && form.dueOn && form.dueOn < form.issuedOn) {
    errors.dueOn = "The due date is before the invoice date.";
  }
  if (!form.kind) {
    errors.kind = "Choose an invoice, an opening balance, or a credit note.";
  }
  if (!form.status) {
    errors.status = "Choose an invoice status.";
  }
  const amount = moneyNumber(form.amount, "Amount", errors, "amount", true);
  optionalLength(form.invoiceNumber, 50, "Invoice number is too long.", errors, "invoiceNumber");
  optionalLength(form.reference, 100, "Reference is too long.", errors, "reference");
  optionalLength(form.note, 2000, "Note is too long.", errors, "note");
  const request: CustomerInvoiceSave = {
    invoiceNumber: textOrNull(form.invoiceNumber),
    kind: form.kind,
    issuedOn: form.issuedOn,
    dueOn: form.dueOn || form.issuedOn,
    amount: amount ?? 0,
    status: form.status,
    reference: textOrNull(form.reference),
    note: textOrNull(form.note),
    recordedByUserId: null,
  };
  return { request, errors };
}

export type PaymentForm = {
  customerInvoiceId: string;
  paidOn: string;
  amount: string;
  method: string;
  reference: string;
  note: string;
};

export function emptyPayment(): PaymentForm {
  return { customerInvoiceId: "", paidOn: today(), amount: "", method: "bank", reference: "", note: "" };
}

export function paymentFromRecord(record: CustomerPayment): PaymentForm {
  return {
    customerInvoiceId: record.customerInvoiceId || "",
    paidOn: record.paidOn,
    amount: String(record.amount),
    method: record.method,
    reference: record.reference || "",
    note: record.note || "",
  };
}

export function buildPayment(form: PaymentForm) {
  const errors: Record<string, string> = {};
  if (!form.paidOn) {
    errors.paidOn = "Enter the payment date.";
  }
  if (!form.method) {
    errors.method = "Choose cash, card, or bank.";
  }
  moneyNumber(form.amount, "Amount", errors, "amount", false);
  optionalLength(form.reference, 100, "Reference is too long.", errors, "reference");
  optionalLength(form.note, 2000, "Note is too long.", errors, "note");
  const amount = Number(form.amount);
  const request: CustomerPaymentSave = {
    customerInvoiceId: form.customerInvoiceId || null,
    paidOn: form.paidOn,
    amount: Number.isNaN(amount) ? 0 : amount,
    method: form.method,
    reference: textOrNull(form.reference),
    note: textOrNull(form.note),
    recordedByUserId: null,
  };
  return { request, errors };
}

function textOrNull(value: string) {
  const text = value.trim();
  return text ? text : null;
}

function requiredText(value: string, label: string, errors: Record<string, string>, key: string, max: number) {
  const text = value.trim();
  if (!text) {
    errors[key] = `${label} is required.`;
    return "";
  }
  if (text.length > max) {
    errors[key] = `${label} is too long.`;
  }
  return text;
}

function optionalLength(value: string, max: number, message: string, errors: Record<string, string>, key: string) {
  if (value.trim().length > max) {
    errors[key] = message;
  }
}

function optionalNumber(value: string, label: string, errors: Record<string, string>, key: string, min: number, max: number) {
  const text = value.trim();
  if (!text) {
    return null;
  }
  const amount = Number(text);
  if (Number.isNaN(amount) || amount < min || amount > max) {
    errors[key] = `${label} must be from ${min} to ${max}.`;
    return null;
  }
  return Math.round(amount * 100) / 100;
}

function wholeNumber(value: string, label: string, errors: Record<string, string>, key: string) {
  const text = value.trim();
  if (!text) {
    return 0;
  }
  const amount = Number(text);
  if (Number.isNaN(amount) || !Number.isInteger(amount) || amount < 0) {
    errors[key] = amount < 0 ? `${label} cannot be negative.` : `${label} must be a whole number.`;
    return 0;
  }
  return amount;
}

function moneyNumber(value: string, label: string, errors: Record<string, string>, key: string, allowZero: boolean) {
  const text = value.trim();
  if (!text) {
    errors[key] = allowZero ? `${label} is required.` : `${label} must be greater than zero.`;
    return null;
  }
  const amount = Number(text);
  if (Number.isNaN(amount) || amount < 0 || (!allowZero && amount <= 0)) {
    errors[key] = allowZero ? `${label} cannot be negative.` : `${label} must be greater than zero.`;
    return null;
  }
  return Math.round(amount * 100) / 100;
}

function birthdayParts(form: CustomerForm, errors: Record<string, string>) {
  if (form.dateOfBirthWithheld) {
    return { day: null, month: null, year: null };
  }
  const day = optionalInt(form.birthDay);
  const month = optionalInt(form.birthMonth);
  const year = optionalInt(form.birthYear);
  if (Number.isNaN(day) || Number.isNaN(month) || Number.isNaN(year) || (day == null) !== (month == null) || (year != null && day == null)) {
    errors.birthDay = "Enter the birthday day and month.";
  } else if (day != null && (day < 1 || day > 31)) {
    errors.birthDay = "Birthday day must be from 1 to 31.";
  } else if (month != null && (month < 1 || month > 12)) {
    errors.birthMonth = "Birthday month must be from 1 to 12.";
  } else if (year != null && (year < 1900 || year > 2100)) {
    errors.birthYear = "Birthday year must be from 1900 to 2100.";
  }
  return { day, month, year };
}

function optionalInt(value: string) {
  const text = value.trim();
  if (!text) {
    return null;
  }
  const amount = Number(text);
  if (!Number.isInteger(amount)) {
    return Number.NaN;
  }
  return amount;
}
