import { useLocation, useNavigate } from "react-router-dom";
import { FEATURE_MAP, filterById } from "../../constants/featureMap";
import { useFeatureAccess } from "../../hooks/useFeatureAccess";
import { PageHeading, Tabs } from "../../components/ui";
import { RoleList } from "./RoleList";
import { StaffList } from "./StaffList";
import { MODULE_TABS, TAB_PATH, tabFromPath } from "./model";

export default function Staffs() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const tab = tabFromPath(pathname);
  const access = useFeatureAccess();
  const moduleTabs = filterById(access, FEATURE_MAP.staffs.tabs, MODULE_TABS);

  return (
    <>
      <div className="module-bar">
        <PageHeading title="Staffs" />
        <Tabs tabs={moduleTabs} value={tab} onChange={(id) => navigate(TAB_PATH[id as keyof typeof TAB_PATH])} />
      </div>
      {tab === "staff" ? <StaffList /> : null}
      {tab === "roles" ? <RoleList /> : null}
    </>
  );
}
