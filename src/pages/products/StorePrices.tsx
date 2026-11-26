import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PageLoader } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { getSkuLocationPrices, type LocationPrice } from "../../services/priceBookApi";
import { moneyText } from "./model";

export function StorePrices({ variantId }: { variantId?: string }) {
  const [rows, setRows] = useState<LocationPrice[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!variantId) {
      return;
    }
    let live = true;
    getSkuLocationPrices(variantId)
      .then((result) => {
        if (live) {
          setRows(result);
        }
      })
      .catch((reason) => {
        if (live) {
          setError(readApiError(reason));
        }
      });
    return () => {
      live = false;
    };
  }, [variantId]);

  if (!variantId) {
    return <p className="calc-line">Save this SKU first, then see its price at each location.</p>;
  }
  if (error) {
    return <p className="calc-line">{error}</p>;
  }
  if (!rows) {
    return <PageLoader label="Loading prices by location" />;
  }

  return (
    <div className="form">
      <p className="calc-line">
        A location uses its own price, then its price zone's price, then the head office price above. Saved prices only. Change them in{" "}
        <Link to="/head-office/price-books">Head office › Price books</Link>.
      </p>
      <div className="table-wrap">
        <table className="record-table">
          <thead>
            <tr>
              <th>Location</th>
              <th>Price</th>
              <th>From</th>
              <th>Sold here</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td className="empty-cell" colSpan={4}>
                  No locations yet.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.locationId}>
                  <td>{row.locationName}</td>
                  <td>{moneyText(row.priceIncTax)}</td>
                  <td>{row.source === "head_office" ? row.sourceName : <span className="pill pill-zone">{row.sourceName}</span>}</td>
                  <td>{row.isSold ? "Yes" : <span className="pill pill-warn">Not sold</span>}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
