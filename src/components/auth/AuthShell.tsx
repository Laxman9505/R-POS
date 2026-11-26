import type { ReactNode } from "react";

type AuthShellProps = {
  children: ReactNode;
  banner?: boolean;
};

export function AuthShell({ children, banner = true }: AuthShellProps) {
  return (
    <div className={banner ? "auth" : "auth auth-center"}>
      <section className="auth-panel">
        <a className="auth-brand" href="/login">
          <img src="/posapt-logo.png" alt="POSApt" />
          <span>Retail</span>
        </a>
        <div className="auth-body">{children}</div>
      </section>
      {banner ? (
        <aside className="auth-aside">
          <img src="/posapt-login-3d.png" alt="" />
          <div className="auth-banner-shade" />
          <div className="auth-banner-copy">
            <p className="auth-banner-kicker">POSApt Retail</p>
            <h2>
              One platform.
              <br />
              Every retail moment.
            </h2>
            <p>Sell in store and online, and keep stock, staff, and orders in one place.</p>
          </div>
        </aside>
      ) : null}
    </div>
  );
}
