import { useLocation, useNavigate } from "react-router-dom";
import { FEATURE_MAP, filterById } from "../../constants/featureMap";
import { useFeatureAccess } from "../../hooks/useFeatureAccess";
import { PageHeading, Tabs } from "../../components/ui";
import { BusinessDetails } from "./BusinessDetails";
import { CompanyList } from "./CompanyList";
import { DistributionTab } from "./DistributionTab";
import { FranchiseeList } from "./FranchiseeList";
import { LocationList } from "./LocationList";
import { PriceBookList } from "./PriceBookList";
import { StoreGroupList } from "./StoreGroupList";
import { MODULE_TABS, TAB_PATH, tabFromPath } from "./model";

export default function HeadOffice() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const tab = tabFromPath(pathname);
  const access = useFeatureAccess();
  const moduleTabs = filterById(access, FEATURE_MAP.headOffice.tabs, MODULE_TABS);

  return (
    <>
      <div className="module-bar">
        <PageHeading title="Head office" />
        <Tabs tabs={moduleTabs} value={tab} onChange={(id) => navigate(TAB_PATH[id as keyof typeof TAB_PATH])} />
      </div>
      {tab === "business" ? <BusinessDetails /> : null}
      {tab === "locations" ? <LocationList /> : null}
      {tab === "companies" ? <CompanyList /> : null}
      {tab === "franchisees" ? <FranchiseeList /> : null}
      {tab === "store-groups" ? <StoreGroupList /> : null}
      {tab === "price-books" ? <PriceBookList /> : null}
      {tab === "distribution" ? <DistributionTab /> : null}
    </>
  );
}
