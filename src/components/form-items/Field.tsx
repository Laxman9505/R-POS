import type { ReactNode } from "react";

type FieldProps = {
  label: string;
  htmlFor?: string;
  hint?: string;
  tip?: string;
  error?: string;
  isNew?: boolean;
  children: ReactNode;
};

export function FieldTip({ text }: { text: string }) {
  return (
    <span className="field-tip">
      <button type="button" className="field-tip-button" aria-label={text} onMouseDown={(event) => event.preventDefault()} onClick={(event) => event.stopPropagation()}>
        i
      </button>
      <span className="field-tip-bubble" role="tooltip">
        {text}
      </span>
    </span>
  );
}

export function NewTag() {
  return <span className="new-tag">New</span>;
}

export function Field({ label, htmlFor, hint, tip, error, isNew, children }: FieldProps) {
  return (
    <div className={isNew ? "field field-added" : "field"}>
      <div className="field-label-row">
        <label className="field-label" htmlFor={htmlFor}>
          {label}
        </label>
        {isNew ? <NewTag /> : null}
        {tip ? <FieldTip text={tip} /> : null}
      </div>
      {children}
      {error ? <p className="field-error">{error}</p> : null}
      {!error && hint ? <p className="field-hint">{hint}</p> : null}
    </div>
  );
}
