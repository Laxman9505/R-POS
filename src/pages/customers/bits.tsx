import { useEffect, useState } from "react";
import { TextField } from "../../components/form-items";
import { listCustomers, type CustomerListItem } from "../../services/customerApi";

export function CustomerSearch({
  onPick,
}: {
  onPick: (customer: CustomerListItem) => void;
}) {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<CustomerListItem[]>([]);

  useEffect(() => {
    const text = query.trim();
    if (text.length < 1) {
      setHits([]);
      return;
    }
    let live = true;
    const timer = window.setTimeout(() => {
      listCustomers({ page: 1, pageSize: 8, searchKeywords: text, sort: "" })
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
      <TextField label="Find customer" placeholder="Name, number, phone, or email" tip="Search by name, number, phone, or email. A customer can have one on-account profile." value={query} onChange={setQuery} />
      {hits.length > 0 ? (
        <ul className="sku-hits">
          {hits.map((customer) => (
            <li key={customer.id}>
              <button
                type="button"
                onClick={() => {
                  onPick(customer);
                  setQuery("");
                  setHits([]);
                }}
              >
                {customer.displayName} · {customer.customerNumber}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
