import { useEffect, useState } from "react";
import { TextField } from "../form-items";
import { listCustomers, type CustomerListItem } from "../../services/customerApi";

type CustomerSearchProps = {
  label?: string;
  error?: string;
  onPick: (customer: CustomerListItem) => void;
};

export function CustomerSearch({ label = "Find a customer", error, onPick }: CustomerSearchProps) {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<CustomerListItem[]>([]);

  useEffect(() => {
    const text = query.trim();
    if (!text) {
      setHits([]);
      return;
    }
    let live = true;
    const timer = window.setTimeout(() => {
      listCustomers({ page: 1, pageSize: 8, searchKeywords: text, sort: "", isActive: "true" })
        .then((result) => {
          if (live) {
            setHits(result.data);
          }
        })
        .catch(() => {
          if (live) {
            setHits([]);
          }
        });
    }, 300);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [query]);

  return (
    <div className="sku-search">
      <TextField label={label} placeholder="Search by name, email or phone" value={query} error={error} onChange={setQuery} />
      {hits.length > 0 ? (
        <ul className="sku-hits">
          {hits.map((hit) => (
            <li key={hit.id}>
              <button
                type="button"
                onClick={() => {
                  onPick(hit);
                  setQuery("");
                  setHits([]);
                }}
              >
                {hit.displayName}
                {hit.email ? ` · ${hit.email}` : hit.phone ? ` · ${hit.phone}` : ""}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
