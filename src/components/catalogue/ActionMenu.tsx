import { useEffect, useRef, useState } from "react";

export type ActionMenuItem = {
  id: string;
  label: string;
  danger?: boolean;
  divided?: boolean;
};

type ActionMenuProps = {
  label: string;
  items: ActionMenuItem[];
  disabled?: boolean;
  onPick: (id: string) => void;
};

export function ActionMenu({ label, items, disabled = false, onPick }: ActionMenuProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    function onDown(event: MouseEvent) {
      if (root.current && !root.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="action-menu" ref={root}>
      <button type="button" className="btn btn-primary action-menu-button" disabled={disabled} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        {label}
        <svg className="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {open ? (
        <ul className="action-menu-list" role="menu">
          {items.map((item) => (
            <li key={item.id} role="none" className={item.divided ? "is-divided" : undefined}>
              <button
                type="button"
                role="menuitem"
                className={item.danger ? "is-danger" : undefined}
                onClick={() => {
                  setOpen(false);
                  onPick(item.id);
                }}
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
