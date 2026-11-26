import type { ReactNode } from "react";

type PanelProps = {
  title?: string;
  note?: string;
  action?: ReactNode;
  children: ReactNode;
};

export function Panel({ title, note, action, children }: PanelProps) {
  const showHead = Boolean(title || note || action);

  return (
    <section className="panel">
      {showHead ? (
        <header className="panel-head">
          <div>
            {title ? <h2>{title}</h2> : null}
            {note ? <p>{note}</p> : null}
          </div>
          {action}
        </header>
      ) : null}
      {children}
    </section>
  );
}
