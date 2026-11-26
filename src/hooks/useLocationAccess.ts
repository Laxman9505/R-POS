import { useMemo } from "react";
import { useAppSelector } from "../Redux/hooks";

export function useLocationAccess() {
  const allLocations = useAppSelector((state) => state.authenticationReducer.account?.allLocations);
  return useMemo(() => ({ all: allLocations !== false }), [allLocations]);
}
