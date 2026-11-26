import { useCallback, useEffect, useState } from "react";
import { useToast } from "../components/ui/Toast";
import { readApiError } from "../helpers/apiError";
import type { ListFilter, PagedResult } from "../services/listApi";

const PAGE_SIZE = 10;

export const PAGE_SIZES = [10, 25, 50, 100];

export type PagedList<T> = ReturnType<typeof usePagedList<T>>;

export function usePagedList<T>(load: (filter: ListFilter) => Promise<PagedResult<T>>, initialPageSize = PAGE_SIZE) {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSizeState] = useState(initialPageSize);
  const [search, setSearch] = useState("");
  const [keywords, setKeywords] = useState("");
  const [sort, setSort] = useState("");
  const [result, setResult] = useState<PagedResult<T>>({ page: 1, pageSize: initialPageSize, total: 0, data: [] });
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(1);
      setKeywords(search.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let live = true;
    setLoading(true);
    load({ page, pageSize, searchKeywords: keywords, sort })
      .then((data) => {
        if (live) {
          setResult(data);
        }
      })
      .catch((error) => {
        if (live) {
          toast.error(readApiError(error));
        }
      })
      .finally(() => {
        if (live) {
          setLoading(false);
          setReady(true);
        }
      });
    return () => {
      live = false;
    };
  }, [load, page, pageSize, keywords, sort, version, toast]);

  const reload = useCallback(() => {
    setVersion((value) => value + 1);
  }, []);

  function changeSearch(value: string) {
    setSearch(value);
  }

  const setPageSize = useCallback((value: number) => {
    setPageSizeState(value);
    setPage(1);
  }, []);

  return {
    page,
    setPage,
    search,
    setSearch: changeSearch,
    sort,
    setSort,
    result,
    loading,
    ready,
    reload,
    pageSize,
    setPageSize,
  };
}
