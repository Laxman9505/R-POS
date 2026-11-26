import { API } from "../helpers/baseURL";

export type IndustryChange = {
  id: string;
  fromIndustryName: string;
  toIndustryName: string;
  changedByName: string;
  reason: string | null;
  changedAt: string;
};

export type BusinessProfileSave = {
  name: string;
  tradingName: string | null;
  businessNumber: string;
  phone: string;
  countryId: string;
  locationCountId: string;
  industryId: string;
  industryChangeReason: string | null;
};

export type BusinessProfile = Omit<BusinessProfileSave, "industryChangeReason"> & {
  id: string;
  countryName: string;
  industryName: string;
  createdAt: string;
  industryChanges: IndustryChange[];
};

export function getBusinessProfile() {
  return API.get<BusinessProfile>("/business").then((response) => response.data);
}

export function updateBusinessProfile(request: BusinessProfileSave) {
  return API.put<BusinessProfile>("/business", request).then((response) => response.data);
}
