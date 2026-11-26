import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "../form-items";
import { PageHeading, Tabs, type TabItem } from "../ui";

type EditorScreenProps = {
  title: string;
  context?: string;
  backTo: string;
  backLabel: string;
  saving: boolean;
  saveLabel: string;
  onSubmit: () => void;
  onDelete?: () => void;
  secondaryAction?: ReactNode;
  tabs?: readonly TabItem[];
  tab?: string;
  onTab?: (id: string) => void;
  wide?: boolean;
  readOnly?: boolean;
  children: ReactNode;
};

export function EditorScreen({
  title,
  context,
  backTo,
  backLabel,
  saving,
  saveLabel,
  onSubmit,
  onDelete,
  secondaryAction,
  tabs,
  tab,
  onTab,
  wide = false,
  readOnly = false,
  children,
}: EditorScreenProps) {
  const navigate = useNavigate();
  const tabbed = Boolean(tabs && tabs.length > 0 && tab && onTab);
  const heading = (
    <PageHeading
      backTo={backTo}
      backLabel={backLabel}
      title={title}
      context={context}
      action={
        <>
          {onDelete && !readOnly ? (
            <Button variant="secondary" type="button" onClick={onDelete} disabled={saving}>
              Delete
            </Button>
          ) : null}
          <Button variant="secondary" type="button" onClick={() => navigate(backTo)} disabled={saving}>
            {readOnly ? "Close" : "Cancel"}
          </Button>
          {readOnly ? null : secondaryAction}
          {readOnly ? null : (
            <Button variant="primary" type="submit" loading={saving}>
              {saveLabel}
            </Button>
          )}
        </>
      }
    />
  );

  return (
    <form
      className={tabbed ? "editor editor-with-tabs" : "editor"}
      onSubmit={(event) => {
        event.preventDefault();
        if (!readOnly) {
          onSubmit();
        }
      }}
    >
      {tabbed ? (
        <div className="editor-bar">
          {heading}
          <Tabs tabs={tabs as readonly TabItem[]} value={tab as string} onChange={onTab as (id: string) => void} />
        </div>
      ) : (
        heading
      )}
      <section className={wide ? "editor-panel editor-panel-wide" : "editor-panel"}>{children}</section>
    </form>
  );
}
