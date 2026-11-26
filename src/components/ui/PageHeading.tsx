import type { ReactNode } from "react";
import { Link } from "react-router-dom";

type PageHeadingProps = {
  title: string;
  description?: string;
  context?: string;
  action?: ReactNode;
  backTo?: string;
  backLabel?: string;
};

export function PageHeading({ title, description, context, action, backTo, backLabel }: PageHeadingProps) {
  return (
    <header className="page-heading">
      {backTo && backLabel ? (
        <Link className="back-link" to={backTo}>
          {backLabel}
        </Link>
      ) : null}
      <div className="page-heading-row">
        <div className="page-heading-copy">
          <h1>{title}</h1>
          {context ? <p className="page-heading-context">{context}</p> : null}
          {description ? <p>{description}</p> : null}
        </div>
        {action ? <div className="heading-actions">{action}</div> : null}
      </div>
    </header>
  );
}
