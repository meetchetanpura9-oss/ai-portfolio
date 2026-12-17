import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, KeyRound, Laptop, Loader2, Lock, Mail, ShieldCheck } from "lucide-react";
import { api, apiErrorMessage } from "../../lib/api";
import { saveAdminSession } from "../../lib/adminSession";
import { useToast } from "../../hooks/useToast";
import NeuralCanvas from "../hero/NeuralCanvas";
import ThemeToggle from "../ui/ThemeToggle";
import { Monogram, PRIMARY_FILL } from "./ui";
import { RevealHeading } from "./motion";
import { EASE } from "./motionPresets";
import "./admin.css";

/**
 * Admin sign-in, styled like the public portfolio (same tokens, neural backdrop, theme toggle).
 * The server decides which steps apply and answers with `step`:
 *   "totp"   -> ask for the authenticator-app code
 *   "enroll" -> this browser is not a trusted device yet; ask for the one-time enrollment code
 */
const inputClass =
  "peer w-full rounded-xl border border-line bg-bg-elevated py-3 pl-11 pr-4 text-sm text-ink outline-none transition-[border-color,box-shadow] duration-300 placeholder:text-subtle/70 focus:border-brand-blue/60 focus:shadow-[0_0_0_4px_color-mix(in_srgb,var(--brand-blue)_14%,transparent)] disabled:opacity-60";

function guessDeviceName() {
  const ua = navigator.userAgent;
  const os = /Windows/.test(ua) ? "Windows" : /Mac OS X/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : "Device";
  const browser = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Browser";
  return `${os} · ${browser}`;
}

function useNoIndex() {
  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);
}

function IconInput({ icon: Icon, ...props }) {
  return (
    <div className="relative">
      <input {...props} className={inputClass} />
      <Icon size={17} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-subtle transition-[color,transform] duration-300 peer-focus:scale-110 peer-focus:text-brand-blue" />
    </div>
  );
}

const STEP_COPY = {
  credentials: { title: "Sign in to the console", body: "Private workspace for inquiries, newsletter and site content." },
  totp: { title: "Two-factor check", body: "Open your authenticator app and enter the current code." },
  enroll: { title: "Trust this device", body: "Only enrolled devices can open the console. Use your one-time enrollment code." },
};

export default function AdminLogin() {
  useNoIndex();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [enrollmentCode, setEnrollmentCode] = useState("");
  const [deviceName, setDeviceName] = useState(guessDeviceName);
  const [step, setStep] = useState("credentials"); // credentials | totp | enroll
  const [needsTotp, setNeedsTotp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please fill out all fields.");
      return;
    }
    setLoading(true);
    setError("");

    const body = { email: email.trim(), password, totp_code: needsTotp ? totpCode.trim() : undefined };
    try {
      const { data } =
        step === "enroll"
          ? await api.post("/auth/devices/enroll", { ...body, enrollment_code: enrollmentCode.trim(), device_name: deviceName.trim() })
          : await api.post("/auth/login", body);
      if (data.device_key) toast("This device is now trusted for admin access.", "success");
      toast(`Welcome back, ${data.user_name}!`, "success");
      saveAdminSession(data);
    } catch (err) {
      const next = err.response?.data?.step;
      const detail = apiErrorMessage(err, "Authentication failed. Check credentials.");
      if (next === "totp") {
        // First time we hear 2FA is on, it is a prompt, not an error.
        if (needsTotp) setError(detail);
        else setInfo(detail);
        setNeedsTotp(true);
        setTotpCode("");
        if (step !== "enroll") setStep("totp");
      } else if (next === "enroll") {
        if (step === "enroll") setError(detail);
        else setInfo(detail);
        setStep("enroll");
      } else {
        setError(detail);
      }
    } finally {
      setLoading(false);
    }
  };

  const submitLabel = step === "enroll" ? "Trust this device & sign in" : step === "totp" ? "Verify & sign in" : "Sign In to Console";
  const copy = STEP_COPY[step];

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-bg px-4 py-16 font-sans text-ink">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-neural-grid" />
      <div aria-hidden className="ac-aurora !inset-0 !h-full"><span /><span /><span /></div>
      <NeuralCanvas className="pointer-events-none absolute inset-0 h-full w-full opacity-70" />

      <div className="absolute right-4 top-4 z-10 sm:right-6 sm:top-6">
        <ThemeToggle />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 28, scale: 0.98, filter: "blur(8px)" }}
        animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
        transition={{ duration: 0.8, ease: EASE }}
        className="ac-orbit ac-orbit-live relative w-full max-w-md rounded-[1.25rem] border border-line bg-surface/90 p-7 shadow-[var(--shadow-card-hover)] backdrop-blur-xl sm:p-8"
        style={{ "--tone": "var(--brand-violet)" }}
      >
        <div className="flex items-center gap-3">
          <Monogram ring="border-surface" />
          <div className="min-w-0">
            <p className="font-mono text-xs lowercase tracking-[0.14em] text-brand-blue">// control console</p>
            <p className="truncate font-display text-[0.95rem] font-semibold text-ink">Meet Chetanpura</p>
          </div>
        </div>

        <RevealHeading key={step} text={copy.title} className="mt-7 font-display text-[1.7rem] font-semibold leading-tight tracking-tight text-ink" />
        <motion.p key={`body-${step}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5, delay: 0.25 }} className="mt-1.5 text-sm leading-relaxed text-muted">
          {copy.body}
        </motion.p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
          {error && (
            <motion.div
              key={error}
              role="alert"
              initial={{ opacity: 0, x: 0 }}
              animate={{ opacity: 1, x: [0, -8, 7, -5, 3, 0] }}
              transition={{ duration: 0.45, ease: "easeOut" }}
              className="rounded-xl border border-brand-rose/30 bg-brand-rose/10 px-4 py-3 text-xs font-medium text-brand-rose"
            >
              {error}
            </motion.div>
          )}
          {info && !error && (
            <div role="status" className="rounded-xl border border-brand-blue/25 bg-brand-blue/10 px-4 py-3 text-xs font-medium text-brand-blue">
              {info}
            </div>
          )}

          <IconInput icon={Mail} type="email" required autoComplete="username" aria-label="Administrator email"
            value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Administrator email" disabled={step !== "credentials"} />
          <IconInput icon={Lock} type="password" required autoComplete="current-password" aria-label="Password"
            value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" disabled={step !== "credentials"} />

          <AnimatePresence initial={false}>
          {step === "enroll" && (
            <motion.div key="enroll" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.4, ease: EASE }} className="space-y-4 overflow-hidden">
              <IconInput icon={KeyRound} type="password" autoComplete="off" aria-label="Enrollment code"
                value={enrollmentCode} onChange={(e) => setEnrollmentCode(e.target.value)} placeholder="One-time enrollment code" />
              <IconInput icon={Laptop} aria-label="Device name" maxLength={120}
                value={deviceName} onChange={(e) => setDeviceName(e.target.value)} placeholder="Name this device" />
            </motion.div>
          )}

          {needsTotp && (
            <motion.div key="totp" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.4, ease: EASE }} className="overflow-hidden">
            <IconInput icon={ShieldCheck} inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus
              aria-label="Authenticator code" value={totpCode} onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ""))}
              placeholder="6-digit authenticator code" />
            </motion.div>
          )}
          </AnimatePresence>

          <button
            type="submit"
            disabled={loading}
            className={`ac-shine flex w-full items-center justify-center gap-2 rounded-xl border py-3 text-sm font-semibold transition-[filter,transform] duration-200 enabled:hover:-translate-y-0.5 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-70 ${PRIMARY_FILL}`}
          >
            {loading ? (
              <>
                <Loader2 size={16} aria-hidden className="animate-spin" />
                Authenticating…
              </>
            ) : (
              submitLabel
            )}
          </button>

          {step !== "credentials" && (
            <button type="button" onClick={() => { setStep("credentials"); setNeedsTotp(false); setError(""); setInfo(""); }}
              className="w-full text-xs text-subtle transition-colors hover:text-brand-blue">
              Use a different account
            </button>
          )}
        </form>

        <div className="mt-7 border-t border-line pt-5 text-center">
          <button
            type="button"
            onClick={() => window.history.pushState(null, "", "/")}
            className="group inline-flex items-center gap-1.5 text-xs font-medium text-subtle transition-colors hover:text-brand-blue"
          >
            <ArrowLeft size={14} aria-hidden className="transition-transform duration-300 group-hover:-translate-x-0.5" />
            Back to portfolio
          </button>
        </div>
      </motion.div>
    </div>
  );
}
