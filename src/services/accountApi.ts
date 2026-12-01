import { API } from "../helpers/baseURL";
import { listQuery, type ListFilter, type PagedResult } from "./listApi";

export type Account = {
  userId: string;
  email: string;
  fullName: string;
  isSuperAdmin?: boolean;
  canSwitchBusiness?: boolean;
  businessId: string | null;
  businessName: string;
  locationId?: string | null;
  locationName?: string;
  industry?: AccountIndustry | null;
  permissions?: string[];
  allLocations?: boolean;
  locationIds?: string[];
  locations?: AccountLocation[];
};

export type AccountLocation = {
  id: string;
  name: string;
  isPrimary: boolean;
};

export type AccountIndustry = {
  id: string;
  code: string;
  name: string;
  capabilities: string[];
};

export type LoginResult = {
  accessToken: string;
  expiresInSeconds: number;
  account: Account;
  deviceId: string | null;
  deviceToken: string | null;
};

export type LoginOtpResult = {
  isOtpSent: boolean;
  email: string;
  expiresInSeconds: number;
  login: LoginResult | null;
};

export type AccountBusiness = {
  id: string;
  name: string;
  tradingName: string | null;
  industryName: string;
  status: string;
  statusLabel: string;
  isOwner: boolean;
  roleName: string | null;
  isCurrent: boolean;
};

export type TrustedDevice = {
  id: string;
  name: string;
  createdAt: string;
  lastUsedAt: string;
  expiresAt: string;
};

export type RegisterEmailResult = {
  email: string;
  expiresInSeconds: number;
};

export type RegisterVerifyResult = {
  email: string;
  registrationToken: string;
  expiresInSeconds: number;
};

export type ForgotPasswordVerifyResult = {
  email: string;
  resetToken: string;
  expiresInSeconds: number;
};

export type RegisterRequest = {
  registrationToken: string;
  fullName: string;
  password: string;
  businessName: string;
  tradingName?: string;
  businessNumber: string;
  phone: string;
  industryId: string;
  locationCountId: string;
  countryId: string;
  locationName: string;
  locationPhone: string;
  street: string;
  suburb: string;
  state: string;
  postcode: string;
};

export function login(email: string, password: string, deviceToken: string | null) {
  return API.post<LoginOtpResult>("/account/login", { email, password, deviceToken }).then((response) => response.data);
}

export function verifyLogin(email: string, code: string, rememberDevice: boolean, deviceName: string) {
  return API.post<LoginResult>("/account/login/verify", { email, code, rememberDevice, deviceName }).then((response) => response.data);
}

export function listTrustedDevices() {
  return API.get<TrustedDevice[]>("/account/devices").then((response) => response.data);
}

export function forgetTrustedDevice(id: string) {
  return API.delete<{ id: string }>(`/account/devices/${id}`).then((response) => response.data);
}

export function forgetAllTrustedDevices() {
  return API.delete("/account/devices").then((response) => response.data);
}

export function startRegistration(email: string) {
  return API.post<RegisterEmailResult>("/account/register/email", { email }).then((response) => response.data);
}

export function verifyRegistration(email: string, code: string) {
  return API.post<RegisterVerifyResult>("/account/register/verify", { email, code }).then((response) => response.data);
}

export function completeRegistration(request: RegisterRequest) {
  return API.post<LoginResult>("/account/register", request).then((response) => response.data);
}

export function startPasswordReset(email: string) {
  return API.post<RegisterEmailResult>("/account/forgot-password/email", { email }).then((response) => response.data);
}

export function verifyPasswordReset(email: string, code: string) {
  return API.post<ForgotPasswordVerifyResult>("/account/forgot-password/verify", { email, code }).then((response) => response.data);
}

export function acceptStaffInvite(token: string, password: string, confirmPassword: string) {
  return API.post<{ message: string }>("/account/invite/accept", { token, password, confirmPassword }).then((response) => response.data);
}

export function resetPassword(resetToken: string, password: string) {
  return API.post<LoginResult>("/account/forgot-password", { resetToken, password }).then((response) => response.data);
}

export function getAccount() {
  return API.get<Account>("/account/me").then((response) => response.data);
}

export function listMyBusinesses(filter: ListFilter) {
  return API.get<PagedResult<AccountBusiness>>(`/account/businesses?${listQuery(filter)}`).then((response) => response.data);
}

export function switchBusiness(businessId: string | null) {
  return API.post<LoginResult>("/account/switch-business", { businessId }).then((response) => response.data);
}
