import { PageHeading } from "../../components/ui";

type RecordPageProps = {
  title: string;
  columns: string[];
  rows: string[][];
};

function tone(value: string) {
  const name = value.toLowerCase();
  if (name === "refund" || name === "out") return "bad";
  if (name === "open" || name === "low" || name === "new") return "warn";
  return "good";
}

export function RecordPage({ title, columns, rows }: RecordPageProps) {
  return (
    <>
      <PageHeading title={title} />
      <div className="list-sheet">
        <div className="table-wrap">
        <table className="record-table">
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column}>{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row[0]}>
                {row.slice(0, -1).map((cell, index) => (
                  <td key={`${row[0]}-${index}`}>{cell}</td>
                ))}
                <td>
                  <span className={`pill pill-${tone(row[row.length - 1])}`}>{row[row.length - 1]}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>
    </>
  );
}
