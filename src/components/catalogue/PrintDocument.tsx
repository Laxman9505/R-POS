import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button } from "../form-items";
import type { DocumentBusiness } from "../../services/listApi";

export type PrintParty = { label: string; lines: (string | null | undefined)[] };
export type PrintColumn = { label: string; end?: boolean };
export type PrintSummaryRow = { label: string; value: string; strong?: boolean };

type PrintDocumentProps = {
  business: DocumentBusiness;
  title: string;
  number: string;
  status: string;
  parties: PrintParty[];
  details: [string, string | null | undefined][];
  columns: PrintColumn[];
  rows: ReactNode[][];
  summary: PrintSummaryRow[];
  notes?: string | null;
  footer?: string;
};

export function PrintButton() {
  return (
    <Button icon="print" variant="secondary" onClick={() => window.print()}>
      Print or save PDF
    </Button>
  );
}

export function PrintDocument({ business, title, number, status, parties, details, columns, rows, summary, notes, footer }: PrintDocumentProps) {
  return createPortal(
    <section className="print-doc" aria-hidden="true">
      <header className="print-head">
        <div>
          <p className="print-business">{business.name}</p>
          {business.businessNumber ? <p>Business number {business.businessNumber}</p> : null}
          {business.phone ? <p>{business.phone}</p> : null}
        </div>
        <div className="print-title">
          <h1>{title}</h1>
          <p className="print-number">{number}</p>
          <p>{status}</p>
        </div>
      </header>
      <div className="print-parties">
        {parties.map((party) => (
          <div key={party.label}>
            <p className="print-label">{party.label}</p>
            {party.lines.filter(Boolean).map((line, index) => (
              <p key={index}>{line}</p>
            ))}
          </div>
        ))}
      </div>
      <dl className="print-details">
        {details
          .filter(([, value]) => Boolean(value))
          .map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
      </dl>
      <table className="print-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.label} className={column.end ? "print-end" : undefined}>
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} className={columns[cellIndex]?.end ? "print-end" : undefined}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="print-totals">
        {summary.map((row) => (
          <div key={row.label} className="print-total-row">
            <dt className={row.strong ? "print-grand" : undefined}>{row.label}</dt>
            <dd className={row.strong ? "print-grand" : undefined}>{row.value}</dd>
          </div>
        ))}
      </dl>
      {notes ? <p className="print-notes">{notes}</p> : null}
      {footer ? <p className="print-footer">{footer}</p> : null}
    </section>,
    document.body,
  );
}
