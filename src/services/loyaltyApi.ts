import { API } from "../helpers/baseURL";
import { listQuery, type DocumentEvent, type ListFilter, type PagedResult } from "./listApi";

export type LoyaltyTier = { id: string | null; name: string; spend: number; multiplier: number; memberCount: number };

export type LoyaltyRules = {
  type: string;
  pointsEarned: number;
  spendUnit: number;
  rounding: string;
  pointsPerDollarRedeemed: number;
  minimumSpend: number;
  cashbackPercent: number;
  cashbackCap: number;
  target: number;
  rewardAmount: number;
  visitHours: number;
  channels: string;
  locationIds: string[];
  productIds: string[];
  categoryIds: string[];
  tiers: LoyaltyTier[];
};

export type LoyaltyProgram = LoyaltyRules & {
  id: string | null;
  status: "draft" | "active" | "paused";
  statusLabel: string;
  typeLabel: string;
  rule: string;
  activatedAt: string | null;
  updatedAt: string | null;
  updatedByName: string | null;
  saved: boolean;
  products: { id: string; name: string }[];
  problems: string[];
  events: DocumentEvent[];
};

export type LoyaltySaleLine = { variantId: string; productId: string; sku: string; name: string; quantity: number; valueExTax: number; isGiftCard: boolean };

export type LoyaltyTestResult = {
  eligible: boolean;
  eligibleValue: number;
  points: number;
  credit: number;
  progressChange: number;
  multiplier: number;
  tierName: string | null;
  reasons: string[];
  lines: LoyaltySaleLine[];
  pointsValue: number;
  memberName: string | null;
};

export type LoyaltyTestRequest = {
  program: LoyaltyRules;
  locationId: string;
  channel: string;
  memberId: string | null;
  lifetimeSpend: number | null;
  progress: number | null;
  lines: { variantId: string; quantity: number; unitPriceIncTax: number | null }[];
};

export type LoyaltyMemberListItem = {
  id: string;
  memberNumber: string;
  customerId: string;
  customerName: string;
  contact: string | null;
  status: "active" | "left";
  statusLabel: string;
  tierId: string | null;
  tierName: string | null;
  points: number;
  lifetimeSpend: number;
  lastActivityAt: string | null;
  joinedAt: string;
};

export type LoyaltyActivity = {
  id: string;
  type: string;
  typeLabel: string;
  points: number;
  balanceAfter: number;
  saleValue: number;
  storeCreditId: string | null;
  storeCreditNumber: string | null;
  reason: string | null;
  note: string | null;
  reference: string | null;
  channel: string;
  locationName: string | null;
  userName: string | null;
  at: string;
};

export type LoyaltyMember = LoyaltyMemberListItem & {
  email: string | null;
  phone: string | null;
  marketingEmail: boolean;
  marketingSms: boolean;
  birthday: string | null;
  lifetimeEarned: number;
  lifetimeRedeemed: number;
  progress: number;
  lastVisitAt: string | null;
  preferredLocationId: string | null;
  preferredLocationName: string | null;
  currentTierName: string | null;
  nextTierName: string | null;
  nextTierSpend: number | null;
  pointsValue: number;
  storeCreditAvailable: number;
  qrValue: string;
  giftCards: { id: string; number: string; status: string; balance: number; expiresOn: string | null }[];
  activities: LoyaltyActivity[];
};

export type LoyaltySettings = {
  expireInactivePoints: boolean;
  inactiveMonths: number;
  allowRewardStacking: boolean;
  allowNegativePoints: boolean;
  reverseOnRefund: boolean;
  adjustmentApproval: string;
  adjustmentThreshold: number;
  joiningPoints: number;
  storeCreditExpiryMonths: number;
  storeCreditMax: number;
  updatedAt: string | null;
  updatedByName: string | null;
};

export type LoyaltyOverview = {
  members: number;
  joinedThisMonth: number;
  activeLast90Days: number;
  pointsOutstanding: number;
  pointsValue: number;
  storeCreditAvailable: number;
  giftCardOutstanding: number;
  programStatus: string;
  programStatusLabel: string;
  programName: string;
  programRule: string;
  tiers: LoyaltyTier[];
};

const member = (request: Promise<{ data: LoyaltyMember }>) => request.then((response) => response.data);
const program = (request: Promise<{ data: LoyaltyProgram }>) => request.then((response) => response.data);

export function getLoyaltyOverview() {
  return API.get<LoyaltyOverview>("/loyalty/overview").then((response) => response.data);
}

export function getLoyaltyProgram() {
  return program(API.get<LoyaltyProgram>("/loyalty/program"));
}

export function saveLoyaltyProgram(request: LoyaltyRules) {
  return program(API.put<LoyaltyProgram>("/loyalty/program", request));
}

export function activateLoyaltyProgram(request: LoyaltyRules) {
  return program(API.post<LoyaltyProgram>("/loyalty/program/activate", request));
}

export function pauseLoyaltyProgram() {
  return program(API.post<LoyaltyProgram>("/loyalty/program/pause"));
}

export function testLoyaltyProgram(request: LoyaltyTestRequest) {
  return API.post<LoyaltyTestResult>("/loyalty/program/test", request).then((response) => response.data);
}

export function saveLoyaltySettings(request: LoyaltySettings) {
  return API.put<LoyaltySettings>("/loyalty/settings", request).then((response) => response.data);
}

export function listLoyaltyMembers(filter: ListFilter & { status: string; tierId: string }) {
  const query = new URLSearchParams(listQuery(filter));
  if (filter.status) {
    query.set("status", filter.status);
  }
  if (filter.tierId) {
    query.set("tierId", filter.tierId);
  }
  return API.get<PagedResult<LoyaltyMemberListItem>>(`/loyalty-member?${query}`).then((response) => response.data);
}

export function getLoyaltyMember(id: string) {
  return member(API.get<LoyaltyMember>(`/loyalty-member/${id}`));
}

export function enrolLoyaltyMember(request: { customerId: string; tierId: string | null; joiningPoints: number | null; preferredLocationId: string | null }) {
  return member(API.post<LoyaltyMember>("/loyalty-member", request));
}

export function updateLoyaltyMember(id: string, request: { tierId: string | null; preferredLocationId: string | null }) {
  return member(API.put<LoyaltyMember>(`/loyalty-member/${id}`, request));
}

export function adjustLoyaltyPoints(id: string, request: { direction: string; points: number; reason: string; note: string | null }) {
  return member(API.post<LoyaltyMember>(`/loyalty-member/${id}/adjust`, request));
}

export function leaveLoyaltyProgram(id: string, reason: string | null) {
  return member(API.post<LoyaltyMember>(`/loyalty-member/${id}/leave`, { reason }));
}

export function rejoinLoyaltyProgram(id: string) {
  return member(API.post<LoyaltyMember>(`/loyalty-member/${id}/rejoin`));
}
