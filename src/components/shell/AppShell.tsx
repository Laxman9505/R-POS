import { useEffect, useRef, useState, type ReactNode } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { FEATURE_MAP } from "../../constants/featureMap";
import { readWorkingLocation, saveWorkingLocation, WORKING_LOCATION_KEY } from "../../helpers/workingLocation";
import { useFeatureAccess } from "../../hooks/useFeatureAccess";
import { usePermissions } from "../../hooks/usePermissions";
import { ACCOUNT_STORAGE_KEY, accountSynced, loadAccountRequest, logout, readAccount } from "../../Redux/reducers/authenticationReducer";
import { useAppDispatch, useAppSelector } from "../../Redux/hooks";
import { NavIcon } from "./NavIcon";
import { RememberedDevices } from "./RememberedDevices";
import { ALL_MY_STORES, StoreSwitcher } from "./StoreSwitcher";
import { WORKSPACE_NAV } from "./nav";
import { useLocationAccess } from "../../hooks/useLocationAccess";

const REFRESH_GAP_MS = 30_000;

export function AppShell({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const account = useAppSelector((state) => state.authenticationReducer.account);
  const [open, setOpen] = useState(false);
  const [working, setWorking] = useState(readWorkingLocation);
  const access = useFeatureAccess();
  const lastRefresh = useRef(0);
  const { pathname } = useLocation();
  const permissions = usePermissions();
  const locationAccess = useLocationAccess();
  const stores = account?.locations || [];
  const nav = WORKSPACE_NAV.filter((item) => access.can(FEATURE_MAP.modules[item.id]) && permissions.canAny(item.permissions) && (!("everyStore" in item && item.everyStore) || locationAccess.all));

  useEffect(() => {
    if (account?.locations && working && !account.locations.some((store) => store.id === working)) {
      saveWorkingLocation(ALL_MY_STORES);
      setWorking(ALL_MY_STORES);
    }
  }, [account?.locations, working]);

  useEffect(() => {
    function refresh() {
      const now = Date.now();
      if (now - lastRefresh.current < REFRESH_GAP_MS) {
        return;
      }
      lastRefresh.current = now;
      dispatch(loadAccountRequest());
    }

    function onStorage(event: StorageEvent) {
      if (event.key === ACCOUNT_STORAGE_KEY) {
        dispatch(accountSynced(readAccount()));
      }
      if (event.key === WORKING_LOCATION_KEY) {
        setWorking(readWorkingLocation());
      }
    }

    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", onStorage);
    };
  }, [dispatch]);
  const business = account?.businessName || "Your business";
  const person = account?.fullName || "Signed in";

  function chooseStore(locationId: string) {
    saveWorkingLocation(locationId);
    setWorking(locationId);
  }

  const [devicesOpen, setDevicesOpen] = useState(false);

  function signOut() {
    dispatch(logout());
    navigate("/login");
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      {open ? <button className="nav-shade" aria-label="Close menu" onClick={() => setOpen(false)} /> : null}
      <aside className={open ? "side open" : "side"} id="workspace-nav">
        <a className="side-brand" href="/" title={business}>
          <span className="side-mark" aria-hidden="true">
            {mark(business)}
          </span>
          <span className="side-business">{business}</span>
        </a>
        <nav aria-label="Workspace">
          {nav.map((item, index) => {
            const heading = item.group && item.group !== nav[index - 1]?.group ? item.group : null;
            const within = item.also.some((path) => pathname === path || pathname.startsWith(`${path}/`));
            return (
              <div key={item.to} className="nav-item">
                {heading ? <p className="nav-group">{heading}</p> : null}
                <NavLink to={item.to} end={item.end} className={({ isActive }) => (isActive || within ? "nav-link active" : "nav-link")} onClick={() => setOpen(false)}>
                  <span className="nav-mark">
                    <NavIcon name={item.label} />
                  </span>
                  {item.label}
                </NavLink>
              </div>
            );
          })}
        </nav>
        <div className="side-foot">
          <StoreSwitcher locations={stores} value={working} onChange={chooseStore} />
          <div className="side-person">
            <button type="button" className="side-person-open" title="Remembered devices" onClick={() => setDevicesOpen(true)}>
              <span aria-hidden="true">{mark(person)}</span>
              <b title={person}>{person}</b>
            </button>
            <button type="button" className="side-signout" aria-label="Logout" title="Logout" onClick={signOut}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4" />
                <path d="M8 8l-4 4 4 4M4 12h12" />
              </svg>
            </button>
          </div>
        </div>
      </aside>
      <RememberedDevices open={devicesOpen} onClose={() => setDevicesOpen(false)} />
      <div className="workspace">
        <button className="menu-button" type="button" aria-expanded={open} aria-controls="workspace-nav" onClick={() => setOpen((value) => !value)}>
          Menu
        </button>
        <main id="main-content" className="workspace-main" tabIndex={-1} key={working}>
          {children}
        </main>
      </div>
    </div>
  );
}

function mark(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.slice(0, 2).map((word) => word[0]?.toUpperCase() ?? "");
  return letters.join("") || "B";
}
