import { Link } from "react-router-dom";
import { HistoryPanel } from "../../components/catalogue/HistoryPanel";
import { PrintButton, PrintDocument } from "../../components/catalogue/PrintDocument";
import { MetricCard, PageHeading, Panel } from "../../components/ui";
import type { StocktakeFormData } from "../../services/formDataApi";
import type { Stocktake } from "../../services/stocktakeApi";
import { optionLabel, quantityText, RECOUNT_STATUS, signedMoney, signedText, STOCKTAKE_STATUS, STOCKTAKES } from "./model";

export function StocktakeView({ stocktake, data }: { stocktake: Stocktake; data: StocktakeFormData }) {
  const completed = stocktake.status === "completed";
  const when = completed ? stocktake.completedAt : stocktake.cancelledAt;
  const byArea = stocktake.lines.some((line) => line.areaName);
  return (
    <>
      <PageHeading
        backTo={STOCKTAKES}
        backLabel="Stocktakes"
        title={`${stocktake.number} · ${stocktake.name}`}
        context="View only · this record cannot be changed"
        action={<PrintButton />}
      />
      <PrintDocument
        business={data.business}
        title="Stocktake variance"
        number={stocktake.number}
        status={stocktake.statusLabel}
        parties={[
          { label: "Location", lines: [stocktake.locationName, stocktake.areaLabel || "Entire store"] },
          { label: "Count", lines: [stocktake.name, stocktake.kindLabel] },
        ]}
        details={[
          ["Started", stocktake.startedAt ? new Date(stocktake.startedAt).toLocaleString() : null],
          ["Completed", stocktake.completedAt ? new Date(stocktake.completedAt).toLocaleString() : null],
          ["Completed by", stocktake.completedByName],
          ["Transfers", stocktake.transferPolicyLabel],
        ]}
        columns={[
          ...(byArea ? [{ label: "Area" }] : []),
          { label: "SKU" },
          { label: "Item" },
          { label: "Batch" },
          { label: "Expected", end: true },
          { label: "Counted", end: true },
          { label: "Variance", end: true },
          { label: "Value", end: true },
        ]}
        rows={stocktake.lines.map((line) => [
          ...(byArea ? [line.areaName || ""] : []),
          line.sku,
          line.productName,
          line.lotCode || "",
          quantityText(line.expectedAtCount),
          line.countedQuantity == null ? "Not counted" : quantityText(line.countedQuantity),
          line.varianceQuantity == null ? "" : signedText(line.varianceQuantity),
          line.varianceQuantity == null ? "" : signedMoney(line.varianceValueExTax),
        ])}
        summary={[
          { label: "Items counted", value: `${stocktake.countedLines} of ${stocktake.lines.length}` },
          { label: "Total variance at cost", value: signedMoney(stocktake.varianceValueExTax), strong: true },
        ]}
        footer="Read-only audit record."
      />
      <div className="doc-case">
        <p className="calc-line">
          <span className={STOCKTAKE_STATUS[stocktake.status]}>{stocktake.statusLabel}</span>{" "}
          {completed ? "Inventory balances are up to date. Read-only audit record." : "Cancelled. No stock was changed."}
        </p>
        <section className="metric-grid">
          <MetricCard label="Location" value={stocktake.locationName} detail="Inventory location" />
          <MetricCard
            label={completed ? "Completed" : "Cancelled"}
            value={when ? new Date(when).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : "—"}
            detail={completed ? stocktake.completedByName || "—" : stocktake.frequencyLabel}
          />
          <MetricCard
            label="Scope"
            value={`${stocktake.lines.length} items`}
            detail={`${stocktake.kindLabel} · ${stocktake.areaLabel || "Entire store"}${stocktake.categoryName ? ` · ${stocktake.categoryName}` : ""}${stocktake.brandName ? ` · ${stocktake.brandName}` : ""}`}
          />
          <MetricCard label="Variance" value={completed ? signedMoney(stocktake.varianceValueExTax) : "—"} detail={completed ? "Posted to inventory" : "Not posted"} />
        </section>
        <Panel title="Items">
          <div className="table-wrap">
            <table className="record-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>SKU</th>
                  <th>Category</th>
                  <th>Batch</th>
                  {byArea ? <th>Area</th> : null}
                  <th>Expected</th>
                  <th>Counted</th>
                  <th>Variance</th>
                  <th>Value</th>
                  <th>Recount status</th>
                </tr>
              </thead>
              <tbody>
                {stocktake.lines.map((line) => (
                  <tr key={line.id}>
                    <td>
                      <Link to={`/products/${line.productId}/skus/${line.variantId}`} className="cell-strong">
                        {line.productName}
                      </Link>
                      {line.reason ? <span className="cell-sub">{optionLabel(data.reasons, line.reason)}</span> : null}
                    </td>
                    <td>{line.sku}</td>
                    <td>{line.categoryName}</td>
                    <td>{line.lotCode || "—"}</td>
                    {byArea ? <td>{line.areaName}</td> : null}
                    <td>
                      {quantityText(line.expectedAtCount)}
                      {line.movementsDuringCount ? <span className="cell-sub">{signedText(line.movementsDuringCount)} moved during count</span> : null}
                    </td>
                    <td>{line.countedQuantity == null ? "—" : quantityText(line.countedQuantity)}</td>
                    <td className="cell-strong">{line.varianceQuantity == null ? "—" : signedText(line.varianceQuantity)}</td>
                    <td>{line.varianceQuantity == null ? "—" : signedMoney(line.varianceValueExTax)}</td>
                    <td>
                      <span className={RECOUNT_STATUS[line.recountStatus] || "pill"}>{line.recountStatus}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Stocktake details">
          <dl className="detail-list">
            <dt>Count type</dt>
            <dd>{stocktake.kindLabel}</dd>
            <dt>Repeat</dt>
            <dd>{stocktake.frequencyLabel}</dd>
            <dt>Transfer handling</dt>
            <dd>{stocktake.transferPolicyLabel}</dd>
            <dt>Assigned to</dt>
            <dd>{stocktake.assignedToName || (stocktake.assignedToTeam ? "Store inventory team" : "Unassigned")}</dd>
            <dt>Scheduled for</dt>
            <dd>{stocktake.scheduledFor ? new Date(stocktake.scheduledFor).toLocaleString() : "Started straight away"}</dd>
            <dt>Started</dt>
            <dd>
              {stocktake.startedAt ? new Date(stocktake.startedAt).toLocaleString() : "—"}
              {stocktake.startedByName ? ` by ${stocktake.startedByName}` : ""}
            </dd>
            <dt>Created</dt>
            <dd>
              {new Date(stocktake.createdAt).toLocaleString()}
              {stocktake.createdByName ? ` by ${stocktake.createdByName}` : ""}
            </dd>
          </dl>
        </Panel>
        <HistoryPanel events={stocktake.events} />
      </div>
    </>
  );
}
