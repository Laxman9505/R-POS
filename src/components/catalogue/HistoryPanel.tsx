import { Panel } from "../ui";
import type { DocumentEvent } from "../../services/listApi";

export function HistoryPanel({ events }: { events: DocumentEvent[] }) {
  return (
    <Panel title="History" note="Every step is kept, including who did it.">
      <div className="table-wrap">
        <table className="record-table">
          <thead>
            <tr>
              <th>When</th>
              <th>What happened</th>
            </tr>
          </thead>
          <tbody>
            {events.length === 0 ? (
              <tr>
                <td className="empty-cell" colSpan={2}>
                  No history yet.
                </td>
              </tr>
            ) : (
              events.map((event) => (
                <tr key={event.id}>
                  <td>
                    {new Date(event.createdAt).toLocaleString()}
                    {event.createdByName ? <span className="cell-sub">{event.createdByName}</span> : null}
                  </td>
                  <td>
                    <span className="cell-strong">{event.label}</span>
                    {event.detail ? <span className="cell-sub">{event.detail}</span> : null}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
