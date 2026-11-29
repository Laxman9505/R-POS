const PREFIX = "posapt-device:";

export type RememberedDevice = { id: string; token: string };

function keyFor(email: string) {
  return `${PREFIX}${email.trim().toLowerCase()}`;
}

export function readRememberedDevice(email: string): RememberedDevice | null {
  try {
    const raw = localStorage.getItem(keyFor(email));
    return raw ? (JSON.parse(raw) as RememberedDevice) : null;
  } catch {
    return null;
  }
}

export function saveRememberedDevice(email: string, device: RememberedDevice) {
  try {
    localStorage.setItem(keyFor(email), JSON.stringify(device));
  } catch {
    return;
  }
}

export function forgetRememberedDevice(email: string) {
  try {
    localStorage.removeItem(keyFor(email));
  } catch {
    return;
  }
}

export function forgetRememberedDeviceById(id: string) {
  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith(PREFIX))
      .forEach((key) => {
        const raw = localStorage.getItem(key);
        if (raw && (JSON.parse(raw) as RememberedDevice).id === id) {
          localStorage.removeItem(key);
        }
      });
  } catch {
    return;
  }
}

export function rememberedDeviceIds() {
  try {
    return Object.keys(localStorage)
      .filter((key) => key.startsWith(PREFIX))
      .map((key) => (JSON.parse(localStorage.getItem(key) || "{}") as RememberedDevice).id)
      .filter(Boolean);
  } catch {
    return [];
  }
}

export function deviceName() {
  const agent = navigator.userAgent;
  const browser = /Edg\//.test(agent)
    ? "Edge"
    : /OPR\//.test(agent)
      ? "Opera"
      : /Chrome\//.test(agent)
        ? "Chrome"
        : /Firefox\//.test(agent)
          ? "Firefox"
          : /Safari\//.test(agent)
            ? "Safari"
            : "Browser";
  const system = /iPhone/.test(agent)
    ? "iPhone"
    : /iPad/.test(agent)
      ? "iPad"
      : /Android/.test(agent)
        ? "Android"
        : /Mac OS X/.test(agent)
          ? "Mac"
          : /Windows/.test(agent)
            ? "Windows"
            : /Linux/.test(agent)
              ? "Linux"
              : "a device";
  return `${browser} on ${system}`;
}
