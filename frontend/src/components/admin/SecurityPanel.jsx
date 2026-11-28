import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, CircleAlert, Laptop, RefreshCw } from "lucide-react";
import { adminDelete, adminError, adminGet } from "../../lib/adminApi";
import { clearAdminSession } from "../../lib/adminSession";
import { useToast } from "../../hooks/useToast";
import { formatDate } from "./helpers";
import { Badge, Button, ConfirmDialog, EmptyState, Notice, Panel, SkeletonRows } from "./ui";

const code = "rounded border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-ink";

function Setting({ ok, label, children }) {
  const Icon = ok ? CheckCircle2 : CircleAlert;
  return (
    <li className="flex items-start gap-3 px-5 py-3.5">
      <Icon size={17} aria-hidden className={`mt-0.5 shrink-0 ${ok ? "text-brand-emerald" : "text-brand-amber"}`} />
      <div className="min-w-0">
        <p className="text-sm font-semibold text-ink">{label}</p>
        <div className="mt-0.5 text-xs leading-relaxed text-subtle">{children}</div>
      </div>
    </li>
  );
}

/** Trusted devices and the server's sign-in protections. Secrets are never returned by the API. */
export default function SecurityPanel() {
  const { toast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [revoking, setRevoking] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await adminGet("/auth/devices"));
    } catch (err) {
      toast(adminError(err, "Could not load security settings."), "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    const timer = setTimeout(load, 0);
    return () => clearTimeout(timer);
  }, [load]);

  const revoke = async () => {
    setBusy(true);
    try {
      await adminDelete(`/auth/devices/${revoking.id}`);
      toast(`"${revoking.name}" can no longer access the admin.`, "success");
      const wasCurrent = revoking.current;
      setRevoking(null);
      if (wasCurrent && data?.device_lock) clearAdminSession();
      else load();
    } catch (err) {
      toast(adminError(err, "Could not revoke the device."), "error");
    } finally {
      setBusy(false);
    }
  };

  const devices = data?.devices || [];
  const active = devices.filter((d) => !d.revoked_at);

  return (
    <div className="mt-8 space-y-6">
      <Panel
        title="Sign-in protection"
        description="Configured on the server (Render → Environment)."
        actions={<Button icon={RefreshCw} onClick={load} loading={loading}>Refresh</Button>}
      >
        {loading && !data ? (
          <SkeletonRows rows={3} columns={1} />
        ) : data ? (
          <ul className="divide-y divide-line/70">
            <Setting ok={data.device_lock} label={data.device_lock ? "Device lock is on" : "Device lock is off"}>
              {data.device_lock
                ? "Admin sessions only work from the trusted devices listed below."
                : <>Any device with the password can sign in. It is on automatically in production; set <span className={code}>ADMIN_DEVICE_LOCK=true</span> to force it.</>}
            </Setting>
            <Setting ok={data.totp_enabled} label={data.totp_enabled ? "Two-factor sign-in is on" : "Two-factor sign-in is off"}>
              {data.totp_enabled
                ? "Every sign-in needs the 6-digit code from your authenticator app."
                : <>Run <span className={code}>python -m app.admin_security_cli totp-secret</span>, add the secret to your authenticator app and set <span className={code}>ADMIN_TOTP_SECRET</span>.</>}
            </Setting>
            <Setting ok={!data.enrollment_open} label={data.enrollment_open ? "Device enrollment is open" : "Device enrollment is closed"}>
              {data.enrollment_open
                ? <>An unused <span className={code}>ADMIN_ENROLLMENT_CODE</span> is set. Once your devices are enrolled, clear it so no one else can try.</>
                : <>To add a device, set a new <span className={code}>ADMIN_ENROLLMENT_CODE</span> (each code works once).</>}
            </Setting>
            <Setting ok label={`Sessions last ${data.session_hours} hours`}>
              After that you sign in again. Change it with <span className={code}>ADMIN_SESSION_HOURS</span>.
            </Setting>
          </ul>
        ) : null}
      </Panel>

      <Panel title="Trusted devices" description={`${active.length} active. Revoking a device signs it out immediately.`}>
        {loading && !data ? (
          <SkeletonRows rows={2} columns={3} />
        ) : devices.length === 0 ? (
          <div className="p-5">
            <EmptyState icon={Laptop} title="No trusted devices yet">
              Sign in from the admin page with your enrollment code to trust this browser.
            </EmptyState>
          </div>
        ) : (
          <ul className="divide-y divide-line/70">
            {devices.map((device) => (
              <li key={device.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <Laptop size={18} aria-hidden className="mt-0.5 shrink-0 text-brand-cyan" />
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
                      <span className="truncate">{device.name}</span>
                      {device.current && <Badge tone="cyan">This device</Badge>}
                      {device.revoked_at && <Badge tone="rose">Revoked</Badge>}
                    </p>
                    <p className="mt-0.5 text-xs text-subtle">
                      Added {formatDate(device.created_at, true)} · Last used {device.last_used_at ? formatDate(device.last_used_at, true) : "never"}
                      {device.revoked_at && <> · Revoked {formatDate(device.revoked_at, true)}</>}
                    </p>
                  </div>
                </div>
                {!device.revoked_at && (
                  <Button variant="danger" onClick={() => setRevoking(device)}>Revoke</Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {data?.device_lock && active.length === 1 && (
        <Notice>
          Only one trusted device. If you lose it, set a new <span className={code}>ADMIN_ENROLLMENT_CODE</span> on Render and enroll a replacement.
        </Notice>
      )}

      <ConfirmDialog
        open={Boolean(revoking)}
        onClose={() => setRevoking(null)}
        onConfirm={revoke}
        loading={busy}
        danger
        title="Revoke this device?"
        confirmLabel="Revoke device"
      >
        <strong className="text-ink">{revoking?.name}</strong> will be signed out and can no longer open the admin.
        {revoking?.current && data?.device_lock && " This is the device you are using now, so you will be signed out too."}
      </ConfirmDialog>
    </div>
  );
}
