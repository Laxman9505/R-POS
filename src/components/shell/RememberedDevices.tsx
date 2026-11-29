import { useEffect, useState } from "react";
import { readApiError } from "../../helpers/apiError";
import { forgetRememberedDeviceById, rememberedDeviceIds } from "../../helpers/rememberedDevice";
import { forgetAllTrustedDevices, forgetTrustedDevice, listTrustedDevices, type TrustedDevice } from "../../services/accountApi";
import { Button } from "../form-items";
import { PageLoader, Sheet, useToast } from "../ui";

function dateText(value: string) {
  return new Date(value).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });
}

export function RememberedDevices({ open, onClose }: { open: boolean; onClose: () => void }) {
  const toast = useToast();
  const [devices, setDevices] = useState<TrustedDevice[] | null>(null);
  const [busy, setBusy] = useState("");
  const mine = rememberedDeviceIds();

  useEffect(() => {
    if (!open) {
      return;
    }
    let live = true;
    setDevices(null);
    listTrustedDevices()
      .then((result) => live && setDevices(result))
      .catch((error) => {
        if (live) {
          toast.error(readApiError(error));
          setDevices([]);
        }
      });
    return () => {
      live = false;
    };
  }, [open, toast]);

  async function forget(device: TrustedDevice) {
    setBusy(device.id);
    try {
      await forgetTrustedDevice(device.id);
      forgetRememberedDeviceById(device.id);
      setDevices((current) => (current ?? []).filter((item) => item.id !== device.id));
      toast.success(`${device.name} will need a code next time.`);
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setBusy("");
    }
  }

  async function forgetAll() {
    setBusy("all");
    try {
      await forgetAllTrustedDevices();
      (devices ?? []).forEach((device) => forgetRememberedDeviceById(device.id));
      setDevices([]);
      toast.success("Every device will need a code next time.");
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setBusy("");
    }
  }

  return (
    <Sheet
      open={open}
      title="Remembered devices"
      description="Devices where you ticked Remember this device. They skip the email code for 30 days, but still need your password."
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button variant="primary" loading={busy === "all"} disabled={!devices || devices.length === 0} onClick={forgetAll}>
            Forget all devices
          </Button>
        </>
      }
    >
      {devices === null ? <PageLoader /> : null}
      {devices && devices.length === 0 ? <p className="calc-line">No devices are remembered. Tick Remember this device when you enter a sign-in code.</p> : null}
      {devices && devices.length > 0 ? (
        <ul className="device-list">
          {devices.map((device) => (
            <li key={device.id}>
              <span>
                <strong>
                  {device.name}
                  {mine.includes(device.id) ? <span className="pill">This device</span> : null}
                </strong>
                <span className="cell-sub">
                  Remembered {dateText(device.createdAt)} · last used {dateText(device.lastUsedAt)} · until {dateText(device.expiresAt)}
                </span>
              </span>
              <Button variant="secondary" loading={busy === device.id} onClick={() => forget(device)}>
                Forget
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="calc-line">Changing your password forgets every device.</p>
    </Sheet>
  );
}
