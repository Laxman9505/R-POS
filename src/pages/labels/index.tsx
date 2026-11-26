import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { PageHeading, ScreenLoader, Tabs, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { getLabelFormData, type LabelFormData } from "../../services/formDataApi";
import { LabelHistory } from "./LabelHistory";
import { LabelMaker } from "./LabelMaker";
import { MODULE_TABS, TAB_PATH, tabFromPath } from "./model";

export default function Labels() {
  const navigate = useNavigate();
  const toast = useToast();
  const { pathname } = useLocation();
  const tab = tabFromPath(pathname);
  const [data, setData] = useState<LabelFormData | null>(null);

  useEffect(() => {
    getLabelFormData()
      .then(setData)
      .catch((error) => toast.error(readApiError(error)));
  }, [toast]);

  return (
    <>
      <div className="module-bar">
        <PageHeading title="Labels & barcodes" description="Create price, product, shelf, weighted-item and batch labels for every store." />
        <Tabs tabs={[...MODULE_TABS]} value={tab} onChange={(id) => navigate(TAB_PATH[id as keyof typeof TAB_PATH])} />
      </div>
      {!data ? <ScreenLoader label="Loading labels" /> : tab === "history" ? <LabelHistory locations={data.locations} /> : <LabelMaker data={data} />}
    </>
  );
}
