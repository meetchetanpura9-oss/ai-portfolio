/**
 * Admin session state kept in this browser.
 *
 * - The admin lives at a private path set by VITE_ADMIN_PATH (e.g. /studio-7fk2q9).
 *   In development it defaults to /admin; in a production build without it, the admin
 *   has no route at all. The path only hides the page; the server's device lock,
 *   password and 2FA are what actually keep others out.
 * - adminDeviceKey is issued once when this browser is enrolled as a trusted device.
 *   It is sent as X-Admin-Device with every admin call and survives sign-out.
 */
const TOKEN = "adminToken";
const NAME = "adminName";
const DEVICE = "adminDeviceKey";

function normalisePath(value) {
  const trimmed = (value || "").trim().replace(/\/+$/, "");
  if (!trimmed) return null;
  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}

export const ADMIN_PATH = normalisePath(import.meta.env.VITE_ADMIN_PATH) || (import.meta.env.DEV ? "/admin" : null);

export const isAdminPath = (pathname) =>
  Boolean(ADMIN_PATH) && (pathname.replace(/\/+$/, "") || "/") === ADMIN_PATH;

const read = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key, value) => {
  try {
    if (value == null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* storage unavailable: the session simply won't persist */
  }
};

/** Fired when this browser signs in or out, so the app re-renders the admin route. */
export const ADMIN_SESSION_EVENT = "admin-session-change";
const announce = () => window.dispatchEvent(new Event(ADMIN_SESSION_EVENT));

export const getAdminToken = () => read(TOKEN);
export const getAdminName = () => read(NAME);
export const getDeviceKey = () => read(DEVICE);

export function saveAdminSession({ access_token, user_name, device_key }) {
  write(TOKEN, access_token);
  write(NAME, user_name);
  if (device_key) write(DEVICE, device_key);
  announce();
}

/** Sign out (the device stays trusted) and return to the admin sign-in screen. */
export function clearAdminSession() {
  write(TOKEN, null);
  write(NAME, null);
  if (ADMIN_PATH && window.location.pathname !== ADMIN_PATH) window.history.pushState(null, "", ADMIN_PATH);
  announce();
}
