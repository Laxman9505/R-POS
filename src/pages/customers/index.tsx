import { useLocation, useNavigate } from "react-router-dom";
import { FEATURE_MAP, filterById } from "../../constants/featureMap";
import { useFeatureAccess } from "../../hooks/useFeatureAccess";
import { PageHeading, Tabs } from "../../components/ui";
import { AccountList } from "./AccountList";
import { CustomerList } from "./CustomerList";
import { GroupList } from "./GroupList";
import { MODULE_TABS } from "./model";

export default function Customers() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const tab = pathname.startsWith("/customers/groups") ? "groups" : pathname.startsWith("/customers/accounts") ? "accounts" : "customers";
  const access = useFeatureAccess();
  const moduleTabs = filterById(access, FEATURE_MAP.customers.tabs, MODULE_TABS);

  function open(id: string) {
    if (id === "groups") {
      navigate("/customers/groups");
      return;
    }
    if (id === "accounts") {
      navigate("/customers/accounts");
      return;
    }
    navigate("/customers");
  }

  return (
    <>
      <div className="module-bar">
        <PageHeading title="Customers" />
        <Tabs tabs={moduleTabs} value={tab} onChange={open} />
      </div>
      {tab === "groups" ? <GroupList /> : null}
      {tab === "accounts" ? <AccountList /> : null}
      {tab === "customers" ? <CustomerList /> : null}
    </>
  );
}
