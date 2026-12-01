import { Link } from "react-router-dom";
import { TableLoader } from "../../components/ui";
import type { PlatformAudit } from "../../services/platformApi";
import { whenText } from "./model";

export function AuditTable({ rows, empty, loading = false }: { rows: PlatformAudit[]; empty: string; loading?: boolean }) {
  return (
    <div className={loading ? "table-wrap is-loading" : "table-wrap"}>
      {loading ? <TableLoader loading /> : null}
      <table className="record-table">
        <thead>
          <tr>
            <th>When</th>
            <th>What</th>
            <th>Business</th>
            <th>Person</th>
            <th>By</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td className="empty-cell" colSpan={5}>
                {empty}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={row.id}>
                <td>{whenText(row.createdAt)}</td>
                <td>
                  <span className="cell-strong">{row.actionLabel}</span>
                  {row.detail ? <span className="cell-sub">{row.detail}</span> : null}
                </td>
                <td>{row.businessId ? <Link to={`/platform/businesses/${row.businessId}`}>{row.businessName}</Link> : "—"}</td>
                <td>{row.targetName ?? "—"}</td>
                <td>
                  {row.userName}
                  <span className="cell-sub">{row.userEmail}</span>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
