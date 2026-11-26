export type ListFilter = {
  page: number;
  pageSize: number;
  searchKeywords: string;
  sort: string;
};

export type PagedResult<T> = {
  page: number;
  pageSize: number;
  total: number;
  data: T[];
};

export function listQuery(filter: ListFilter) {
  const params = new URLSearchParams();
  params.set("page", String(filter.page));
  params.set("pageSize", String(filter.pageSize));
  if (filter.searchKeywords) {
    params.set("searchKeywords", filter.searchKeywords);
  }
  if (filter.sort) {
    params.set("sort", filter.sort);
  }
  return params.toString();
}

export type DocumentFilters = { status: string; supplierId: string; locationId: string; dateFrom: string; dateTo: string };

export type DocumentFilter = ListFilter & Partial<DocumentFilters> & { purchaseOrderId?: string };

export type DocumentEvent = {
  id: string;
  type: string;
  label: string;
  detail: string | null;
  createdAt: string;
  createdByName: string | null;
};

export type DocumentBusiness = {
  name: string;
  businessNumber: string;
  phone: string;
  currencyCode: string;
};

export function documentQuery(filter: DocumentFilter) {
  const query = new URLSearchParams(listQuery(filter));
  for (const key of ["status", "supplierId", "locationId", "dateFrom", "dateTo", "purchaseOrderId"] as const) {
    if (filter[key]) {
      query.set(key, filter[key] as string);
    }
  }
  return query;
}

export function exportQuery(filter: DocumentFilter) {
  const query = documentQuery({ ...filter, page: 1, pageSize: 10 });
  query.delete("page");
  query.delete("pageSize");
  return query;
}
