import { API } from "../helpers/baseURL";
import { downloadFile } from "../helpers/download";
import { listQuery, type ListFilter, type PagedResult } from "./listApi";

export type GiftCardStatus = "inactive" | "scheduled" | "active" | "frozen" | "expired" | "redeemed" | "cancelled";

export type GiftCardKind = "physical" | "digital";

export type GiftCardListItem = {
  id: string;
  number: string;
  kind: GiftCardKind;
  kindLabel: string;
  status: GiftCardStatus;
  statusLabel: string;
  balance: number;
  issuedValue: number;
  expiresOn: string | null;
  recipientName: string | null;
  recipientEmail: string | null;
  customerName: string | null;
  designName: string | null;
  deliveryStatus: string;
  issuedAt: string | null;
  sendAt: string | null;
  createdAt: string;
};

export type GiftCardActivity = {
  id: string;
  type: string;
  typeLabel: string;
  amount: number;
  balanceAfter: number;
  paidVia: string | null;
  paidViaLabel: string | null;
  paymentReference: string | null;
  reason: string | null;
  note: string | null;
  channel: string;
  channelLabel: string;
  reference: string | null;
  locationName: string | null;
  relatedCardId: string | null;
  relatedCardNumber: string | null;
  userName: string | null;
  at: string;
};

export type GiftCard = GiftCardListItem & {
  storedStatus: string;
  designId: string | null;
  designTheme: string | null;
  designImageUrl: string | null;
  customerId: string | null;
  recipientPhone: string | null;
  senderName: string | null;
  message: string | null;
  sentAt: string | null;
  deliveryStatusLabel: string;
  deliveryError: string | null;
  hasPin: boolean;
  pinLocked: boolean;
  issuedLocationId: string | null;
  issuedLocationName: string | null;
  issuedByName: string | null;
  replacedById: string | null;
  replacedByNumber: string | null;
  replacesId: string | null;
  replacesNumber: string | null;
  redeemed: number;
  activities: GiftCardActivity[];
};

export type GiftCardLookup = {
  id: string;
  number: string;
  kind: GiftCardKind;
  status: GiftCardStatus;
  statusLabel: string;
  balance: number;
  expiresOn: string | null;
  recipientName: string | null;
  canRedeem: boolean;
  problem: string | null;
};

export type GiftCardSummary = {
  activeCards: number;
  issuedValue: number;
  outstanding: number;
  expiredBalance: number;
  redeemedThisMonth: number;
  scheduled: number;
  blankStock: number;
  frozen: number;
};

export type GiftCardSettings = {
  allowReloads: boolean;
  refundToCard: boolean;
  redeemAtAllLocations: boolean;
  blockCashRedemption: boolean;
  requirePinOnline: boolean;
  minValue: number;
  maxValue: number;
  expiryMonths: number;
  approvalThreshold: number | null;
  minimumExpiryMonths: number;
  updatedAt: string | null;
  updatedByName: string | null;
};

export type GiftCardDesign = {
  id: string;
  name: string;
  group: string;
  groupLabel: string;
  theme: string;
  amounts: number[];
  allowCustom: boolean;
  imageKey: string | null;
  imageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  cardCount: number;
};

export type GiftCardDesignSave = {
  name: string;
  group: string;
  theme: string;
  amounts: number[];
  allowCustom: boolean;
  sortOrder: number;
  isActive: boolean;
  imageBase64: string | null;
  fileName: string | null;
  isImageDeleted: boolean;
};

export type GiftCardPayment = {
  amount: number;
  paidVia: string;
  paymentReference: string | null;
  locationId: string | null;
  note: string | null;
};

export type GiftCardRecipient = {
  recipientName: string | null;
  recipientEmail: string | null;
  recipientPhone: string | null;
  senderName: string | null;
  message: string | null;
  sendAt: string | null;
  customerId: string | null;
};

export type GiftCardIssue = GiftCardPayment & GiftCardRecipient & { designId: string | null; pin: string };

export type GiftCardActivate = GiftCardPayment & { pin: string | null; recipientName: string | null; customerId: string | null };

export type GiftCardFilter = ListFilter & { status: string; kind: string; locationId: string };

function cardQuery(filter: GiftCardFilter) {
  const query = new URLSearchParams(listQuery(filter));
  for (const key of ["status", "kind", "locationId"] as const) {
    if (filter[key]) {
      query.set(key, filter[key]);
    }
  }
  return query;
}

const card = (request: Promise<{ data: GiftCard }>) => request.then((response) => response.data);

export function listGiftCards(filter: GiftCardFilter) {
  return API.get<PagedResult<GiftCardListItem>>(`/gift-card?${cardQuery(filter)}`).then((response) => response.data);
}

export function exportGiftCards(filter: GiftCardFilter) {
  const query = cardQuery({ ...filter, page: 1, pageSize: 10 });
  query.delete("page");
  query.delete("pageSize");
  return downloadFile(`/gift-card/export?${query}`, "gift-cards.xlsx");
}

export function getGiftCardSummary() {
  return API.get<GiftCardSummary>("/gift-card/summary").then((response) => response.data);
}

export function lookupGiftCard(number: string) {
  return API.get<GiftCardLookup>(`/gift-card/lookup?number=${encodeURIComponent(number)}`).then((response) => response.data);
}

export function getGiftCard(id: string) {
  return card(API.get<GiftCard>(`/gift-card/${id}`));
}

export function registerGiftCards(request: { count: number | null; numbers: string[] }) {
  return API.post<{ added: string[]; skipped: string[] }>("/gift-card/register", request).then((response) => response.data);
}

export function issueGiftCard(request: GiftCardIssue) {
  return card(API.post<GiftCard>("/gift-card/issue", request));
}

export function activateGiftCard(id: string, request: GiftCardActivate) {
  return card(API.post<GiftCard>(`/gift-card/${id}/activate`, request));
}

export function reloadGiftCard(id: string, request: GiftCardPayment) {
  return card(API.post<GiftCard>(`/gift-card/${id}/reload`, request));
}

export function adjustGiftCard(id: string, request: { direction: string; amount: number; reason: string; note: string | null }) {
  return card(API.post<GiftCard>(`/gift-card/${id}/adjust`, request));
}

export function freezeGiftCard(id: string, reason: string) {
  return card(API.post<GiftCard>(`/gift-card/${id}/freeze`, { reason }));
}

export function unfreezeGiftCard(id: string, reason: string | null) {
  return card(API.post<GiftCard>(`/gift-card/${id}/unfreeze`, { reason }));
}

export function replaceGiftCard(id: string, request: { reason: string; number: string | null }) {
  return card(API.post<GiftCard>(`/gift-card/${id}/replace`, request));
}

export function cancelGiftCard(id: string, reason: string) {
  return card(API.post<GiftCard>(`/gift-card/${id}/cancel`, { reason }));
}

export function extendGiftCard(id: string, request: { expiresOn: string; reason: string | null }) {
  return card(API.post<GiftCard>(`/gift-card/${id}/extend`, request));
}

export function changeGiftCardPin(id: string, pin: string) {
  return card(API.post<GiftCard>(`/gift-card/${id}/pin`, { pin }));
}

export function updateGiftCardRecipient(id: string, request: GiftCardRecipient) {
  return card(API.put<GiftCard>(`/gift-card/${id}/recipient`, request));
}

export function resendGiftCard(id: string) {
  return card(API.post<GiftCard>(`/gift-card/${id}/resend`));
}

export function getGiftCardSettings() {
  return API.get<GiftCardSettings>("/gift-card/settings").then((response) => response.data);
}

export function saveGiftCardSettings(request: GiftCardSettings) {
  return API.put<GiftCardSettings>("/gift-card/settings", request).then((response) => response.data);
}

export function listGiftCardDesigns() {
  return API.get<GiftCardDesign[]>("/gift-card-design").then((response) => response.data);
}

export function createGiftCardDesign(request: GiftCardDesignSave) {
  return API.post<GiftCardDesign>("/gift-card-design", request).then((response) => response.data);
}

export function updateGiftCardDesign(id: string, request: GiftCardDesignSave) {
  return API.put<GiftCardDesign>(`/gift-card-design/${id}`, request).then((response) => response.data);
}

export function deleteGiftCardDesign(id: string) {
  return API.delete(`/gift-card-design/${id}`).then((response) => response.data);
}
