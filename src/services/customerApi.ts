import { API } from "../helpers/baseURL";
import { listQuery, type ListFilter, type PagedResult } from "./listApi";

export type CustomerListFilter = ListFilter & {
  customerGroupId?: string;
  isActive?: string;
};

export type CustomerGroupListFilter = ListFilter & {
  isActive?: string;
};

export type CustomerAccountListFilter = ListFilter & {
  customerId?: string;
  status?: string;
};

export type CustomerGroup = {
  id: string;
  name: string;
  code: string | null;
  description: string | null;
  discountPercent: number | null;
  sortOrder: number;
  isActive: boolean;
  isDefault: boolean;
  customerCount: number;
};

export type CustomerGroupSave = {
  name: string;
  code: string | null;
  description: string | null;
  discountPercent: number | null;
  sortOrder: number;
  isActive: boolean;
  isDefault: boolean;
};

export type CustomerListItem = {
  id: string;
  customerNumber: string;
  displayName: string;
  email: string | null;
  phone: string;
  companyName: string | null;
  customerGroupId: string | null;
  customerGroupName: string | null;
  isActive: boolean;
  hasAccount: boolean;
};

export type Customer = {
  id: string;
  customerNumber: string;
  displayName: string;
  firstName: string | null;
  lastName: string | null;
  companyName: string | null;
  email: string | null;
  phone: string;
  mobile: string | null;
  customerGroupId: string | null;
  customerGroupName: string | null;
  homeLocationId: string | null;
  homeLocationName: string | null;
  birthDay: number | null;
  birthMonth: number | null;
  birthYear: number | null;
  dateOfBirthWithheld: boolean;
  preferredContact: string;
  taxNumber: string | null;
  website: string | null;
  note: string | null;
  loyaltyMemberId: string | null;
  loyaltyMemberNumber: string | null;
  marketingEmail: boolean;
  marketingSms: boolean;
  marketingPost: boolean;
  photoConsent: boolean;
  exportToWeb: boolean;
  isActive: boolean;
  street: string | null;
  street2: string | null;
  suburb: string | null;
  city: string | null;
  state: string | null;
  postcode: string | null;
  countryId: string | null;
  countryName: string | null;
  ringSize: string | null;
  preferredMetal: string | null;
  preferredStone: string | null;
  anniversary: string | null;
  partnerName: string | null;
  hasAccount: boolean;
  joinedAt: string;
  createdAt: string;
  updatedAt: string;
};

export type CustomerSave = {
  customerNumber: string | null;
  displayName: string;
  firstName: string | null;
  lastName: string | null;
  companyName: string | null;
  email: string | null;
  phone: string;
  mobile: string | null;
  customerGroupId: string | null;
  homeLocationId: string | null;
  birthDay: number | null;
  birthMonth: number | null;
  birthYear: number | null;
  dateOfBirthWithheld: boolean;
  preferredContact: string;
  taxNumber: string | null;
  website: string | null;
  note: string | null;
  marketingEmail: boolean;
  marketingSms: boolean;
  marketingPost: boolean;
  photoConsent: boolean;
  exportToWeb: boolean;
  isActive: boolean;
  street: string | null;
  street2: string | null;
  suburb: string | null;
  city: string | null;
  state: string | null;
  postcode: string | null;
  countryId: string | null;
  ringSize: string | null;
  preferredMetal: string | null;
  preferredStone: string | null;
  anniversary: string | null;
  partnerName: string | null;
};

export type CustomerAccount = {
  id: string;
  customerId: string;
  customerName: string;
  customerNumber: string | null;
  customerEmail: string | null;
  customerPhone: string | null;
  legalName: string;
  accountEmail: string;
  accountCode: string | null;
  termsDays: number;
  creditLimit: number;
  minimumOrder: number;
  purchaseOrderRequired: boolean;
  statementFrequency: string;
  invoiceDelivery: string;
  taxTreatment: string;
  creditControl: string;
  status: string;
  holdReason: string | null;
  authorisedBuyers: string | null;
  note: string | null;
  billingStreet: string | null;
  billingStreet2: string | null;
  billingSuburb: string | null;
  billingCity: string | null;
  billingState: string | null;
  billingPostcode: string | null;
  billingCountryId: string | null;
  billingCountryName: string | null;
  outstanding: number;
  openedAt: string;
  createdAt: string;
  updatedAt: string;
};

export type CustomerAccountSave = {
  customerId: string;
  legalName: string;
  accountEmail: string;
  accountCode: string | null;
  termsDays: number;
  creditLimit: number;
  minimumOrder: number;
  purchaseOrderRequired: boolean;
  statementFrequency: string;
  invoiceDelivery: string;
  taxTreatment: string;
  creditControl: string;
  status: string;
  holdReason: string | null;
  authorisedBuyers: string | null;
  note: string | null;
  billingStreet: string | null;
  billingStreet2: string | null;
  billingSuburb: string | null;
  billingCity: string | null;
  billingState: string | null;
  billingPostcode: string | null;
  billingCountryId: string | null;
};

export type CustomerInvoice = {
  id: string;
  customerAccountId: string;
  invoiceNumber: string;
  kind: string;
  issuedOn: string;
  dueOn: string;
  amount: number;
  status: string;
  reference: string | null;
  note: string | null;
  recordedByUserId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CustomerInvoiceSave = {
  invoiceNumber: string | null;
  kind: string;
  issuedOn: string;
  dueOn: string;
  amount: number;
  status: string;
  reference: string | null;
  note: string | null;
  recordedByUserId: string | null;
};

export type CustomerPayment = {
  id: string;
  customerAccountId: string;
  customerInvoiceId: string | null;
  invoiceNumber: string | null;
  paidOn: string;
  amount: number;
  method: string;
  reference: string | null;
  note: string | null;
  recordedByUserId: string | null;
  createdAt: string;
};

export type CustomerPaymentSave = {
  customerInvoiceId: string | null;
  paidOn: string;
  amount: number;
  method: string;
  reference: string | null;
  note: string | null;
  recordedByUserId: string | null;
};

export function listCustomerGroups(filter: CustomerGroupListFilter) {
  const params = new URLSearchParams(listQuery(filter));
  if (filter.isActive) {
    params.set("isActive", filter.isActive);
  }
  return API.get<PagedResult<CustomerGroup>>(`/customer-group?${params.toString()}`).then((response) => response.data);
}

export function getCustomerGroup(id: string) {
  return API.get<CustomerGroup>(`/customer-group/${id}`).then((response) => response.data);
}

export function createCustomerGroup(request: CustomerGroupSave) {
  return API.post<CustomerGroup>("/customer-group", request).then((response) => response.data);
}

export function updateCustomerGroup(id: string, request: CustomerGroupSave) {
  return API.put<CustomerGroup>(`/customer-group/${id}`, request).then((response) => response.data);
}

export function deleteCustomerGroup(id: string) {
  return API.delete(`/customer-group/${id}`).then((response) => response.data);
}

export function listCustomers(filter: CustomerListFilter) {
  const params = new URLSearchParams(listQuery(filter));
  if (filter.customerGroupId) {
    params.set("customerGroupId", filter.customerGroupId);
  }
  if (filter.isActive) {
    params.set("isActive", filter.isActive);
  }
  return API.get<PagedResult<CustomerListItem>>(`/customer?${params.toString()}`).then((response) => response.data);
}

export function getCustomer(id: string) {
  return API.get<Customer>(`/customer/${id}`).then((response) => response.data);
}

export function createCustomer(request: CustomerSave) {
  return API.post<Customer>("/customer", request).then((response) => response.data);
}

export function updateCustomer(id: string, request: CustomerSave) {
  return API.put<Customer>(`/customer/${id}`, request).then((response) => response.data);
}

export function deleteCustomer(id: string) {
  return API.delete(`/customer/${id}`).then((response) => response.data);
}

export function listCustomerAccounts(filter: CustomerAccountListFilter) {
  const params = new URLSearchParams(listQuery(filter));
  if (filter.customerId) {
    params.set("customerId", filter.customerId);
  }
  if (filter.status) {
    params.set("status", filter.status);
  }
  return API.get<PagedResult<CustomerAccount>>(`/customer-account?${params.toString()}`).then((response) => response.data);
}

export function getCustomerAccount(id: string) {
  return API.get<CustomerAccount>(`/customer-account/${id}`).then((response) => response.data);
}

export function createCustomerAccount(request: CustomerAccountSave) {
  return API.post<CustomerAccount>("/customer-account", request).then((response) => response.data);
}

export function updateCustomerAccount(id: string, request: CustomerAccountSave) {
  return API.put<CustomerAccount>(`/customer-account/${id}`, request).then((response) => response.data);
}

export function deleteCustomerAccount(id: string) {
  return API.delete(`/customer-account/${id}`).then((response) => response.data);
}

export function listCustomerInvoices(accountId: string, filter: ListFilter) {
  return API.get<PagedResult<CustomerInvoice>>(`/customer-account/${accountId}/invoice?${listQuery(filter)}`).then((response) => response.data);
}

export function getCustomerInvoice(accountId: string, id: string) {
  return API.get<CustomerInvoice>(`/customer-account/${accountId}/invoice/${id}`).then((response) => response.data);
}

export function createCustomerInvoice(accountId: string, request: CustomerInvoiceSave) {
  return API.post<CustomerInvoice>(`/customer-account/${accountId}/invoice`, request).then((response) => response.data);
}

export function updateCustomerInvoice(accountId: string, id: string, request: CustomerInvoiceSave) {
  return API.put<CustomerInvoice>(`/customer-account/${accountId}/invoice/${id}`, request).then((response) => response.data);
}

export function deleteCustomerInvoice(accountId: string, id: string) {
  return API.delete(`/customer-account/${accountId}/invoice/${id}`).then((response) => response.data);
}

export function listCustomerPayments(accountId: string, filter: ListFilter) {
  return API.get<PagedResult<CustomerPayment>>(`/customer-account/${accountId}/payment?${listQuery(filter)}`).then((response) => response.data);
}

export function getCustomerPayment(accountId: string, id: string) {
  return API.get<CustomerPayment>(`/customer-account/${accountId}/payment/${id}`).then((response) => response.data);
}

export function createCustomerPayment(accountId: string, request: CustomerPaymentSave) {
  return API.post<CustomerPayment>(`/customer-account/${accountId}/payment`, request).then((response) => response.data);
}

export function updateCustomerPayment(accountId: string, id: string, request: CustomerPaymentSave) {
  return API.put<CustomerPayment>(`/customer-account/${accountId}/payment/${id}`, request).then((response) => response.data);
}

export function deleteCustomerPayment(accountId: string, id: string) {
  return API.delete(`/customer-account/${accountId}/payment/${id}`).then((response) => response.data);
}
