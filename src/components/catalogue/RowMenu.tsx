import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { ActionMenuItem } from "./ActionMenu";

type RowMenuProps = {
  label: string;
  items: ActionMenuItem[];
  onPick: (id: string) => void;
};

const GAP = 6;
const EDGE = 12;

export function RowMenu({ label, items, onPick }: RowMenuProps) {
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState<{ top: number; right: number } | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);

  useLayoutEffect(() => {
    if (!open || !button.current || !list.current) {
      return;
    }
    const anchor = button.current.getBoundingClientRect();
    const height = list.current.offsetHeight;
    const below = anchor.bottom + GAP + height <= window.innerHeight - EDGE;
    setPlace({
      top: below ? anchor.bottom + GAP : Math.max(EDGE, anchor.top - GAP - height),
      right: Math.max(EDGE, window.innerWidth - anchor.right),
    });
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    function close() {
      setOpen(false);
      setPlace(null);
    }

    function onDown(event: MouseEvent) {
      const target = event.target as Node;
      if (!button.current?.contains(target) && !list.current?.contains(target)) {
        close();
      }
    }

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        close();
        button.current?.focus();
      }
    }

    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [open]);

  return (
    <>
      <button
        ref={button}
        type="button"
        className={open ? "icon-btn row-menu-button is-open" : "icon-btn row-menu-button"}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => {
          setPlace(null);
          setOpen((value) => !value);
        }}
      >
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="12" cy="5" r="1.7" />
          <circle cx="12" cy="12" r="1.7" />
          <circle cx="12" cy="19" r="1.7" />
        </svg>
      </button>
      {open
        ? createPortal(
            <ul ref={list} className="action-menu-list row-menu-list" role="menu" style={place ? { top: place.top, right: place.right } : { visibility: "hidden" }}>
              {items.map((item) => (
                <li key={item.id} role="none" className={item.divided ? "is-divided" : undefined}>
                  <button
                    type="button"
                    role="menuitem"
                    className={item.danger ? "is-danger" : undefined}
                    onClick={() => {
                      setOpen(false);
                      setPlace(null);
                      onPick(item.id);
                    }}
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>,
            document.body,
          )
        : null}
    </>
  );
}
