import { useMemo } from "react";
import { useAppSelector } from "../Redux/hooks";

export function usePermissions() {
  const codes = useAppSelector((state) => state.authenticationReducer.account?.permissions);
  return useMemo(() => {
    const held = codes ? new Set(codes) : null;
    return { canAny: (wanted: readonly string[]) => held === null || wanted.length === 0 || wanted.some((code) => held.has(code)) };
  }, [codes]);
}
