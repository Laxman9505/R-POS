export const COUNTRIES = [
  "Australia",
  "United Kingdom",
  "New Zealand",
  "Canada",
  "Singapore",
  "Euro area",
] as const;

export type Country = (typeof COUNTRIES)[number];

export const CURRENCY: Record<Country, string> = {
  Australia: "AUD",
  "United Kingdom": "GBP",
  "New Zealand": "NZD",
  Canada: "CAD",
  Singapore: "SGD",
  "Euro area": "EUR",
};

export const INDUSTRIES = [
  "General Retail",
  "Grocery & Supermarket",
  "Fashion & Footwear",
  "Jewellery",
  "Hardware & Trade",
  "Furniture & Home Improvement",
  "Electronics & Mobile",
  "Automotive Parts",
  "Liquor",
  "Pharmacy",
  "Pet & Bulk Retail",
  "Second-hand & Consignment",
  "Flowers & Florist",
  "Rental & Hire",
] as const;

export type Industry = (typeof INDUSTRIES)[number];

export const BUSINESS_SIZES = [
  "One location",
  "1–5 locations",
  "6–50 locations",
  "50+ locations / enterprise",
] as const;

export function businessNumber(country: Country): { label: string; hint: string; digits?: number } {
  if (country === "Australia") return { label: "ABN", hint: "11 digits", digits: 11 };
  if (country === "New Zealand") return { label: "NZBN", hint: "13 digits", digits: 13 };
  if (country === "United Kingdom") return { label: "Company number", hint: "As registered with Companies House" };
  if (country === "Canada") return { label: "Business number", hint: "9 digits", digits: 9 };
  if (country === "Singapore") return { label: "UEN", hint: "Unique entity number" };
  return { label: "VAT number", hint: "As registered in your market" };
}

export const REGISTERS = [
  "Surry Hills · Register 01",
  "Newtown · Register 02",
  "Warehouse · Mobile device",
] as const;

export const STAFF = [
  { name: "Alex Lee", role: "Owner · Surry Hills" },
  { name: "Jamie King", role: "Cashier · Surry Hills" },
] as const;

export function industryNote(industry: Industry): [string, string] {
  if (industry === "Grocery & Supermarket") {
    return [
      "Grocery & produce flow",
      "Includes weighted produce, AI scale, PLUs, expiry, batches, waste and grocery fulfilment.",
    ];
  }
  if (industry === "Jewellery") {
    return [
      "Jewellery mode",
      "Activates jewellery POS, live metal pricing, serialised inventory, stones, repairs, custom work, trade-ins, lay-by, valuations and the jewellery online store.",
    ];
  }
  return [
    `${industry} flow`,
    "Includes POS, catalogue, inventory, customers, ecommerce and reporting set up for this industry, without grocery-only screens.",
  ];
}

export function featureList(industry: Industry): string[] {
  const base = [
    "In-store point of sale",
    "Online storefront",
    "Inventory & purchasing",
    "AI-assisted workflows",
  ];
  if (industry === "Grocery & Supermarket") {
    return [...base, "AI produce scale", "Freshness, batches & waste"];
  }
  return base;
}
