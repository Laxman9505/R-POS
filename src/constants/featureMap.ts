
export const CAPABILITY_CODES = [
  "plu",
  "weighted_items",
  "scale_prepack",
  "food_info",
  "substitutions",
  "batch_expiry",
  "storage_conditions",
  "container_deposit",
  "pallet_layout",
  "serial",
  "rfid",
  "warranty",
  "customs",
  "units_of_measure",
  "variants",
] as const;

export const INDUSTRY_CODES = [
  "general_retail",
  "grocery",
  "convenience",
  "fashion",
  "jewellery",
  "hardware",
  "furniture",
  "electronics",
  "automotive",
  "liquor",
  "pharmacy",
  "pet",
  "second_hand",
  "florist",
  "rental",
] as const;

export type CapabilityCode = (typeof CAPABILITY_CODES)[number];
export type IndustryCode = (typeof INDUSTRY_CODES)[number];

export type FeatureRule = {
  capabilities?: readonly CapabilityCode[];
  industries?: readonly IndustryCode[];
};

export type FeatureAccess = {
  known: boolean;
  industryId: string | null;
  industryCode: string | null;
  industryName: string | null;
  capabilities: readonly string[];
};

const OPEN: FeatureRule = {};
const need = (...capabilities: CapabilityCode[]): FeatureRule => ({ capabilities });
const onlyFor = (...industries: IndustryCode[]): FeatureRule => ({ industries });

export const NAV_IDS = [
  "overview",
  "sales",
  "products",
  "suppliers",
  "inventory",
  "customers",
  "loyalty",
  "promotions",
  "labels",
  "price-changes",
  "staffs",
  "head-office",
  "settings",
  "reports",
  "platform",
] as const;

export type NavId = (typeof NAV_IDS)[number];

export const FEATURE_MAP = {
  modules: {
    overview: OPEN,
    sales: OPEN,
    products: OPEN,
    suppliers: OPEN,
    inventory: OPEN,
    customers: OPEN,
    loyalty: OPEN,
    promotions: OPEN,
    labels: OPEN,
    "price-changes": OPEN,
    staffs: OPEN,
    "head-office": OPEN,
    settings: OPEN,
    reports: OPEN,
    platform: OPEN,
  } satisfies Record<NavId, FeatureRule>,

  products: {
    lists: {
      products: OPEN,
      categories: OPEN,
      brands: OPEN,
      missing: OPEN,
    },
    actions: {
      import: OPEN,
      export: OPEN,
      quickAdd: OPEN,
      addWithAi: OPEN,
      filters: OPEN,
      bulk: OPEN,
    },
    tabs: {
      details: OPEN,
      locations: OPEN,
      attributes: need("variants"),
      skus: need("variants"),
      kit: OPEN,
      item: OPEN,
      price: OPEN,
      cost: OPEN,
      stock: OPEN,
      industry: OPEN,
      traceability: OPEN,
      scale: need("scale_prepack"),
      online: OPEN,
      governance: OPEN,
    },
    sections: {
      identity: OPEN,
      "sku-pictures": OPEN,
      barcodes: OPEN,
      "till-price": OPEN,
      "unit-pricing": OPEN,
      tax: OPEN,
      "store-prices": OPEN,
      prices: OPEN,
      "unit-cost": OPEN,
      suppliers: OPEN,
      units: need("units_of_measure"),
      pallet: need("pallet_layout"),
      "pack-break": OPEN,
      "on-hand": OPEN,
      replenish: OPEN,
      shops: OPEN,
      "sku-industry": OPEN,
      serial: need("serial", "rfid"),
      batches: need("batch_expiry"),
      serials: need("serial"),
      size: OPEN,
      "kit-lines": OPEN,
      "product-industry": OPEN,
      "origin-recall": OPEN,
      "food-info": need("food_info", "storage_conditions"),
      compliance: OPEN,
      "scale-settings": need("scale_prepack"),
      "online-listing": OPEN,
      "online-stock": OPEN,
      channels: OPEN,
      customs: need("customs"),
      ownership: OPEN,
      "pricing-policy": OPEN,
      "sale-rules": OPEN,
      accounting: OPEN,
    },
    fields: {
      plu: need("plu"),
      catchWeight: need("weighted_items"),
      trackBatches: need("batch_expiry"),
      allowSubstitutions: need("substitutions"),
      warrantyMonths: need("warranty"),
      serialCapture: need("serial"),
      serialPattern: need("serial"),
      rfidTagged: need("rfid"),
      rfidScheme: need("rfid"),
      foodLabelling: need("food_info"),
      storage: need("storage_conditions"),
      containerDeposit: need("container_deposit"),
      poisonSchedule: onlyFor("pharmacy"),
      customs: need("customs"),
    },
    options: {
      classification: {
        standard: OPEN,
        variant: need("variants"),
        composite: OPEN,
      },
      itemType: {
        standard: OPEN,
        bundle_kit: OPEN,
        service: OPEN,
        gift_card: OPEN,
        packaged: need("food_info"),
        prepared_food: need("food_info"),
        bundle_multipack: need("food_info"),
        weighted: need("weighted_items"),
        variable_price_barcode: need("weighted_items"),
      },
    },
  },

  suppliers: {
    tabs: {
      suppliers: OPEN,
      orders: OPEN,
      receipts: OPEN,
      invoices: OPEN,
      credits: OPEN,
    },
  },

  inventory: {
    tabs: {
      adjustments: OPEN,
      movements: OPEN,
      transfers: OPEN,
      stocktakes: OPEN,
      recalls: OPEN,
      replenishment: OPEN,
      "stock-levels": OPEN,
    },
  },

  loyalty: {
    tabs: {
      overview: OPEN,
      program: OPEN,
      members: OPEN,
      "gift-cards": OPEN,
      "store-credit": OPEN,
      designs: OPEN,
      settings: OPEN,
    },
  },

  customers: {
    tabs: {
      customers: OPEN,
      groups: OPEN,
      accounts: OPEN,
    },
    customerTabs: {
      details: OPEN,
      address: OPEN,
      marketing: OPEN,
      jewellery: onlyFor("jewellery"),
    },
    accountTabs: {
      account: OPEN,
      billing: OPEN,
      invoices: OPEN,
      payments: OPEN,
    },
  },

  staffs: {
    tabs: {
      staff: OPEN,
      roles: OPEN,
    },
  },

  headOffice: {
    tabs: {
      business: OPEN,
      locations: OPEN,
      companies: OPEN,
      franchisees: OPEN,
      "store-groups": OPEN,
      "price-books": OPEN,
      distribution: OPEN,
    },
  },

  labels: {
    templates: {
      product: OPEN,
      shelf: OPEN,
      sale: OPEN,
      barcode: OPEN,
      weighted: need("weighted_items"),
      expiry: need("batch_expiry"),
      jewellery: onlyFor("jewellery"),
    },
  },

  settings: {
    tabs: {
      "reporting-groups": OPEN,
      "service-charges": OPEN,
      "refund-reasons": OPEN,
      "order-types": OPEN,
      "stock-areas": OPEN,
      units: OPEN,
      "item-fields": OPEN,
      tax: OPEN,
      printers: OPEN,
      registers: OPEN,
      "pos-devices": OPEN,
      "receipt-templates": OPEN,
    },
  },
} as const;

export function allows(access: FeatureAccess, rule: FeatureRule | undefined) {
  if (!rule || !access.known) {
    return true;
  }
  if (rule.industries && rule.industries.length > 0 && !rule.industries.some((code) => code === access.industryCode)) {
    return false;
  }
  if (rule.capabilities && rule.capabilities.length > 0 && !rule.capabilities.some((code) => access.capabilities.includes(code))) {
    return false;
  }
  return true;
}

export function allowsKey(access: FeatureAccess, map: Readonly<Record<string, FeatureRule>>, key: string) {
  return allows(access, map[key]);
}

export function filterById<T extends { id: string }>(access: FeatureAccess, map: Readonly<Record<string, FeatureRule>>, items: readonly T[]) {
  return items.filter((item) => allowsKey(access, map, item.id));
}

export function filterOptions<T extends { value: string }>(access: FeatureAccess, map: Readonly<Record<string, FeatureRule>>, options: readonly T[], current?: string) {
  return options.filter((option) => option.value === current || allowsKey(access, map, option.value));
}

export const OPEN_ACCESS: FeatureAccess = { known: false, industryId: null, industryCode: null, industryName: null, capabilities: [] };
