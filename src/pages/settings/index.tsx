import { useState, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { FEATURE_MAP, filterById } from "../../constants/featureMap";
import { useFeatureAccess } from "../../hooks/useFeatureAccess";
import { PageHeading } from "../../components/ui";
import { listRefundReasons, listReportingGroups, saveRefundReasons, saveReportingGroups } from "../../services/settingsApi";
import { NamedList } from "./NamedList";
import { OrderTypes } from "./OrderTypes";
import { ServiceCharges } from "./ServiceCharges";
import { StockAreas } from "./StockAreas";
import { Units } from "./Units";
import { ItemFields } from "./ItemFields";
import { TaxSettings } from "./TaxSettings";
import { PosDeviceList } from "../devices/PosDeviceList";
import { PrinterList } from "../devices/PrinterList";
import { ReceiptTemplateList } from "../devices/ReceiptTemplateList";
import { RegisterList } from "../devices/RegisterList";
import { SETTINGS_GROUPS, settingsMatch, tabFromPath, type SettingsItem, type SettingsTab } from "./model";

function useSettingsGroups() {
  const access = useFeatureAccess();
  return SETTINGS_GROUPS.map((group) => ({ ...group, items: filterById(access, FEATURE_MAP.settings.tabs, group.items) })).filter(
    (group) => group.items.length > 0,
  );
}

function SettingsSearch({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <label className="search-field settings-search">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
      </svg>
      <input value={value} placeholder="Search settings" aria-label="Search settings" onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function SettingsHome() {
  const groups = useSettingsGroups();
  const [search, setSearch] = useState("");
  const shown = groups.map((group) => ({ ...group, items: group.items.filter((item) => settingsMatch(item, search)) })).filter((group) => group.items.length > 0);

  return (
    <>
      <div className="module-bar">
        <PageHeading title="Settings" description="How your business, stock and tills are set up." action={<SettingsSearch value={search} onChange={setSearch} />} />
      </div>
      <div className="settings-home">
        {shown.length === 0 ? <p className="settings-empty">No settings match that search.</p> : null}
        {shown.map((group) => (
          <section key={group.id} className="settings-group">
            <h2>{group.title}</h2>
            <div className="settings-cards">
              {group.items.map((item) => (
                <Link key={item.id} className="settings-card" to={item.path}>
                  <strong>{item.label}</strong>
                  <span>{item.description}</span>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}

function SettingsShell({ current, children }: { current: SettingsItem; children: ReactNode }) {
  const groups = useSettingsGroups();
  const [search, setSearch] = useState("");

  return (
    <div className="settings-layout">
      <aside className="settings-nav" aria-label="Settings">
        <Link className="settings-nav-home" to="/settings">
          Settings
        </Link>
        <SettingsSearch value={search} onChange={setSearch} />
        {groups.map((group) => {
          const items = group.items.filter((item) => settingsMatch(item, search));
          if (items.length === 0) {
            return null;
          }
          return (
            <div key={group.id} className="settings-nav-group">
              <p>{group.title}</p>
              {items.map((item) => (
                <NavLink key={item.id} to={item.path} end className={() => (item.id === current.id ? "is-active" : undefined)}>
                  {item.label}
                </NavLink>
              ))}
            </div>
          );
        })}
      </aside>
      <div className="settings-page">
        <PageHeading title={current.label} description={current.description} backTo="/settings" backLabel="Settings" />
        {children}
      </div>
    </div>
  );
}

function SettingsContent({ tab }: { tab: SettingsTab }) {
  switch (tab) {
    case "reporting-groups":
      return (
        <NamedList
          intro="Group products for reports. This is not a category, and the list can be empty."
          addLabel="Add reporting group"
          namePlaceholder="Reporting group"
          emptyName="Reporting group name is required."
          longName="Reporting group name is too long."
          duplicateName="Each reporting group must be unique."
          savedMessage="Reporting groups saved."
          loadingLabel="Loading reporting groups"
          load={listReportingGroups}
          save={saveReportingGroups}
        />
      );
    case "service-charges":
      return <ServiceCharges />;
    case "refund-reasons":
      return (
        <NamedList
          intro="Reasons staff can pick when they refund a sale. The list can be empty."
          addLabel="Add refund reason"
          namePlaceholder="Refund reason"
          emptyName="Refund reason name is required."
          longName="Refund reason name is too long."
          duplicateName="Each refund reason must be unique."
          savedMessage="Refund reasons saved."
          loadingLabel="Loading refund reasons"
          load={listRefundReasons}
          save={saveRefundReasons}
        />
      );
    case "order-types":
      return <OrderTypes />;
    case "stock-areas":
      return <StockAreas />;
    case "units":
      return <Units />;
    case "item-fields":
      return <ItemFields />;
    case "tax":
      return <TaxSettings />;
    case "printers":
      return <PrinterList />;
    case "registers":
      return <RegisterList />;
    case "pos-devices":
      return <PosDeviceList />;
    case "receipt-templates":
      return <ReceiptTemplateList />;
  }
}

export default function Settings() {
  const { pathname } = useLocation();
  const groups = useSettingsGroups();
  const tab = tabFromPath(pathname);
  const current = tab === "home" ? null : groups.flatMap((group) => group.items).find((item) => item.id === tab);

  if (!current) {
    return <SettingsHome />;
  }

  return (
    <SettingsShell current={current}>
      <SettingsContent tab={current.id} />
    </SettingsShell>
  );
}
