import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { PageHeading, ScreenLoader, Tabs, useToast } from "../../components/ui";
import { FEATURE_MAP, filterById } from "../../constants/featureMap";
import { readApiError } from "../../helpers/apiError";
import { useFeatureAccess } from "../../hooks/useFeatureAccess";
import { usePermissions } from "../../hooks/usePermissions";
import { getGiftCardFormData, getLoyaltyFormData, type GiftCardFormData, type LoyaltyFormData } from "../../services/formDataApi";
import { DesignList } from "./DesignList";
import { GiftCardList } from "./GiftCardList";
import { LoyaltyOverview } from "./LoyaltyOverview";
import { MemberList } from "./MemberList";
import { GIFT_TABS, LOYALTY_TABS, MODULE_TABS, TAB_PATH, TAB_PERMISSIONS, tabFromPath, type LoyaltyTab } from "./model";
import { ProgramBuilder } from "./ProgramBuilder";
import { SettingsTab } from "./SettingsTab";
import { StoreCreditList } from "./StoreCreditList";

export default function Loyalty() {
  const navigate = useNavigate();
  const toast = useToast();
  const { pathname } = useLocation();
  const tab = tabFromPath(pathname);
  const access = useFeatureAccess();
  const permissions = usePermissions();
  const tabs = filterById(access, FEATURE_MAP.loyalty.tabs, [...MODULE_TABS]).filter((item) => permissions.canAny(TAB_PERMISSIONS[item.id]));
  const [giftData, setGiftData] = useState<GiftCardFormData | null>(null);
  const [loyaltyData, setLoyaltyData] = useState<LoyaltyFormData | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const needsGift = GIFT_TABS.includes(tab);
  const needsLoyalty = LOYALTY_TABS.includes(tab);

  const loadGift = useCallback(() => {
    getGiftCardFormData()
      .then(setGiftData)
      .catch((error) => {
        if (tab !== "settings") {
          setFailed(readApiError(error));
        }
      });
  }, [tab]);

  const loadLoyalty = useCallback(() => {
    getLoyaltyFormData()
      .then(setLoyaltyData)
      .catch((error) => {
        if (tab !== "settings") {
          setFailed(readApiError(error));
        }
      });
  }, [tab]);

  const allowed = tabs.some((item) => item.id === tab);

  useEffect(() => {
    if (!allowed && tabs.length > 0) {
      navigate(TAB_PATH[tabs[0].id as LoyaltyTab], { replace: true });
    }
  }, [allowed, navigate, tabs]);

  useEffect(() => {
    if (!allowed) {
      return;
    }
    setFailed(null);
    if (needsGift && !giftData) {
      loadGift();
    }
    if (needsLoyalty && !loyaltyData) {
      loadLoyalty();
    }
  }, [allowed, giftData, loadGift, loadLoyalty, loyaltyData, needsGift, needsLoyalty]);

  useEffect(() => {
    if (failed) {
      toast.error(failed);
    }
  }, [failed, toast]);

  function content() {
    if (tab === "settings") {
      return giftData || loyaltyData ? <SettingsTab giftData={giftData} loyaltyData={loyaltyData} onGiftSaved={loadGift} onLoyaltySaved={loadLoyalty} /> : null;
    }
    if (needsGift) {
      if (!giftData) {
        return null;
      }
      return tab === "designs" ? <DesignList data={giftData} onChanged={loadGift} /> : <GiftCardList data={giftData} onChanged={loadGift} />;
    }
    if (!loyaltyData) {
      return null;
    }
    switch (tab) {
      case "program":
        return <ProgramBuilder data={loyaltyData} />;
      case "members":
        return <MemberList data={loyaltyData} />;
      case "store-credit":
        return <StoreCreditList data={loyaltyData} />;
      default:
        return <LoyaltyOverview data={loyaltyData} />;
    }
  }

  const ready = tab === "settings" ? giftData || loyaltyData || failed : needsGift ? giftData || failed : loyaltyData || failed;

  return (
    <>
      <div className="module-bar">
        <PageHeading title="Loyalty & gift cards" description="Points, store credit and gift cards for every store and channel." />
        <Tabs tabs={tabs} value={tab} onChange={(id) => navigate(TAB_PATH[id as LoyaltyTab])} />
      </div>
      {ready ? content() : <ScreenLoader label="Loading loyalty" />}
    </>
  );
}
