type RowActionsProps = {
  onEdit: () => void;
  onDelete?: () => void;
};

export function RowActions({ onEdit, onDelete }: RowActionsProps) {
  return (
    <div className="row-actions">
      <button type="button" className="icon-btn" aria-label="Edit" onClick={onEdit}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M4.5 19.5h3.2L19 8.2a1.6 1.6 0 0 0 0-2.3l-.9-.9a1.6 1.6 0 0 0-2.3 0L4.5 16.3v3.2z" strokeLinejoin="round" />
          <path d="M13.8 6.2l4 4" strokeLinecap="round" />
        </svg>
      </button>
      {onDelete ? (
        <button type="button" className="icon-btn" aria-label="Delete" onClick={onDelete}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M4 7h16" strokeLinecap="round" />
            <path d="M9.5 7V5.2A1.2 1.2 0 0 1 10.7 4h2.6a1.2 1.2 0 0 1 1.2 1.2V7" strokeLinejoin="round" />
            <path d="M6.5 7l.8 12.2a1.2 1.2 0 0 0 1.2 1.1h7a1.2 1.2 0 0 0 1.2-1.1L17.5 7" strokeLinejoin="round" />
            <path d="M10 11v5.5M14 11v5.5" strokeLinecap="round" />
          </svg>
        </button>
      ) : null}
    </div>
  );
}
