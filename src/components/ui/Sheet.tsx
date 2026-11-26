import { useEffect, type ReactNode } from "react";

type SheetProps = {
  open: boolean;
  title: string;
  description?: string;
  wide?: boolean;
  onClose: () => void;
  children: ReactNode;
  footer: ReactNode;
};

export function Sheet({ open, title, description, wide = false, onClose, children, footer }: SheetProps) {
  useEffect(() => {
    if (!open) {
      return;
    }

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div className="sheet-root">
      <button className="sheet-shade" type="button" aria-label="Close" onClick={onClose} />
      <aside className={wide ? "sheet sheet-wide" : "sheet"} role="dialog" aria-modal="true" aria-labelledby="sheet-title">
        <header className="sheet-head">
          <div>
            <h2 id="sheet-title">{title}</h2>
            {description ? <p>{description}</p> : null}
          </div>
          <button className="sheet-close" type="button" aria-label="Close" onClick={onClose}>
            Close
          </button>
        </header>
        <div className="sheet-body">{children}</div>
        <footer className="sheet-foot">{footer}</footer>
      </aside>
    </div>
  );
}
