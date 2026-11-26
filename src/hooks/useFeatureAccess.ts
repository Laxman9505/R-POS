import { useMemo } from "react";
import { allows, OPEN_ACCESS, type FeatureAccess, type FeatureRule } from "../constants/featureMap";
import { useAppSelector } from "../Redux/hooks";

export function useFeatureAccess(): FeatureAccess & { can: (rule: FeatureRule | undefined) => boolean } {
  const industry = useAppSelector((state) => state.authenticationReducer.account?.industry);
  return useMemo(() => {
    const access: FeatureAccess = industry
      ? { known: true, industryId: industry.id, industryCode: industry.code, industryName: industry.name, capabilities: industry.capabilities }
      : OPEN_ACCESS;
    return { ...access, can: (rule: FeatureRule | undefined) => allows(access, rule) };
  }, [industry]);
}
