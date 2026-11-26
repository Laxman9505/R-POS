import type { ReactNode } from "react";

type ListToolbarProps = {
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  action?: ReactNode;
};

export function ListToolbar({ value, placeholder, onChange, action }: ListToolbarProps) {
  return (
    <div className="list-tools">
      <label className="search-field">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
        </svg>
        <input value={value} placeholder={placeholder} aria-label={placeholder} onChange={(event) => onChange(event.target.value)} />
      </label>
      {action}
    </div>
  );
}
