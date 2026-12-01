import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useToast } from "../components/ui";
import { saveWorkingLocation } from "../helpers/workingLocation";
import { switchBusinessRequest } from "../Redux/reducers/authenticationReducer";
import { useAppDispatch } from "../Redux/hooks";

export function useSwitchBusiness() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const toast = useToast();
  const [switching, setSwitching] = useState("");

  const switchTo = useCallback(
    async (businessId: string | null) => {
      setSwitching(businessId ?? "platform");
      const result = await dispatch(switchBusinessRequest(businessId));
      setSwitching("");
      if (switchBusinessRequest.rejected.match(result)) {
        toast.error(String(result.payload || "Something went wrong."));
        return false;
      }
      saveWorkingLocation("");
      const account = result.payload.account;
      toast.success(account.businessId ? `You are now in ${account.businessName}.` : "You are back on Platform.");
      navigate(account.businessId ? "/" : "/platform");
      return true;
    },
    [dispatch, navigate, toast],
  );

  return { switchTo, switching };
}
