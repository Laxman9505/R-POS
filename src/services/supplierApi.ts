import { API } from "../helpers/baseURL";
import { listQuery, type ListFilter, type PagedResult } from "./listApi";

export type Supplier = {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  defaultMarkupPercent?: number | null;
  contactName?: string | null;
  email?: string | null;
  phone?: string | null;
  mobile?: string | null;
  website?: string | null;
  street?: string | null;
  street2?: string | null;
  suburb?: string | null;
  city?: string | null;
  state?: string | null;
  postcode?: string | null;
  countryId?: string | null;
  countryName?: string | null;
  countryOfOriginId?: string | null;
  countryOfOriginName?: string | null;
  paymentTerms?: string | null;
  freightTerms?: string | null;
  purchaseOrderEmail?: string | null;
  orderingMethod?: string | null;
  minimumOrderValue?: number | null;
  leadTimeDays?: number | null;
  orderCutoffTime?: string | null;
  deliveryDays: string[];
  returnsPolicy?: string | null;
  depositRequired: boolean;
  isActive: boolean;
};

export type SupplierSave = {
  name: string;
  code: string;
  description?: string | null;
  defaultMarkupPercent?: number | null;
  contactName?: string | null;
  email?: string | null;
  phone?: string | null;
  mobile?: string | null;
  website?: string | null;
  street?: string | null;
  street2?: string | null;
  suburb?: string | null;
  city?: string | null;
  state?: string | null;
  postcode?: string | null;
  countryId?: string | null;
  countryOfOriginId?: string | null;
  paymentTerms?: string | null;
  freightTerms?: string | null;
  purchaseOrderEmail?: string | null;
  orderingMethod?: string | null;
  minimumOrderValue?: number | null;
  leadTimeDays?: number | null;
  orderCutoffTime?: string | null;
  deliveryDays: string[];
  returnsPolicy?: string | null;
  depositRequired: boolean;
  isActive: boolean;
};

export function listSuppliers(filter: ListFilter) {
  return API.get<PagedResult<Supplier>>(`/supplier?${listQuery(filter)}`).then((response) => response.data);
}

export function getSupplier(id: string) {
  return API.get<Supplier>(`/supplier/${id}`).then((response) => response.data);
}

export function createSupplier(request: SupplierSave) {
  return API.post<Supplier>("/supplier", request).then((response) => response.data);
}

export function updateSupplier(id: string, request: SupplierSave) {
  return API.put<Supplier>(`/supplier/${id}`, request).then((response) => response.data);
}

export function deleteSupplier(id: string) {
  return API.delete(`/supplier/${id}`).then((response) => response.data);
}
