/**
 * Small UI kit for the admin panels, built on the portfolio's design tokens
 * (src/styles/theme.css), so it follows the light / dark theme like the public site.
 */
import { useEffect, useId } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, ChevronLeft, ChevronRight, Loader2, X } from "lucide-react";
import { PROFILE } from "../../data/profile";
import { STATUS_TONES } from "./helpers";
import { CountUp } from "./motion";
import { EASE, staggerItem, useSpotlight } from "./motionPresets";

const TONES = {
  emerald: "border-brand-emerald/30 bg-brand-emerald/10 text-brand-emerald",
  amber: "border-brand-amber/30 bg-brand-amber/10 text-brand-amber",
  rose: "border-brand-rose/30 bg-brand-rose/10 text-brand-rose",
  cyan: "border-brand-cyan/30 bg-brand-cyan/10 text-brand-cyan",
  violet: "border-brand-violet/30 bg-brand-violet/10 text-brand-violet",
  blue: "border-brand-blue/30 bg-brand-blue/10 text-brand-blue",
  gray: "border-line-strong bg-surface-2 text-ink/80",
};

/** The portfolio navbar's monogram, so the console reads as part of the same site. */
export function Monogram({ size = "h-9 w-9", ring = "border-bg-elevated" }) {
  return (
    <span aria-hidden className={`relative flex ${size} shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563eb] via-[#4f46e5] to-[#7c3aed] font-display text-sm font-bold text-white shadow-[0_6px_18px_-6px_rgb(79_70_229/0.7)]`}>
      {PROFILE.initials}
      <span className={`ac-ping absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 ${ring} bg-brand-emerald`} />
    </span>
  );
}

export function Badge({ tone = "gray", children }) {
  return (
    <span className={`inline-flex w-max items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${TONES[tone] || TONES.gray}`}>
      {children}
    </span>
  );
}

export function StatusBadge({ status }) {
  return <Badge tone={STATUS_TONES[status] || "gray"}>{status || "unknown"}</Badge>;
}

export function Panel({ title, description, actions, children, className = "" }) {
  const spotlight = useSpotlight();
  return (
    <motion.section
      onMouseMove={spotlight}
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.6, ease: EASE }}
      className={`ac-card rounded-[1.25rem] border border-line bg-surface shadow-[var(--shadow-card)] transition-[border-color,box-shadow] duration-300 hover:border-line-strong ${className}`}
    >
      {(title || actions) && (
        <header className="flex flex-col gap-3 border-b border-line/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            {title && <h2 className="font-display text-sm font-bold text-ink">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-subtle">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      {children}
    </motion.section>
  );
}

/** "text-brand-emerald" -> "var(--brand-emerald)": the card's glow follows its accent colour. */
const toneFromAccent = (accent) => `var(--${accent.replace(/^text-/, "")})`;

export function KpiCard({ label, value, hint, icon: Icon, accent = "text-brand-blue", loading }) {
  const spotlight = useSpotlight();
  return (
    <motion.div
      data-kpi={label}
      variants={staggerItem}
      whileHover={{ y: -3 }}
      transition={{ type: "spring", stiffness: 320, damping: 24 }}
      onMouseMove={spotlight}
      style={{ "--tone": toneFromAccent(accent) }}
      className="ac-card ac-orbit group rounded-[1.25rem] border border-line bg-surface p-5 shadow-[var(--shadow-card)] transition-[box-shadow] duration-300 hover:shadow-[var(--shadow-card-hover)]"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-subtle">{label}</span>
        {Icon && (
          <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-line bg-surface-2 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110">
            <Icon size={16} className={accent} aria-hidden />
          </span>
        )}
      </div>
      {loading ? (
        <div className="ac-shimmer mt-3 h-8 w-20 rounded-md" />
      ) : (
        <p className="mt-2 font-display text-[1.7rem] font-bold leading-tight tracking-tight tabular-nums text-ink">
          <CountUp value={value} />
        </p>
      )}
      {hint && <p className="mt-1 text-[11px] leading-snug text-subtle">{hint}</p>}
      <span aria-hidden className="absolute inset-x-5 bottom-0 h-px origin-left scale-x-0 bg-[linear-gradient(90deg,var(--tone),var(--brand-cyan),transparent)] transition-transform duration-500 group-hover:scale-x-100" />
    </motion.div>
  );
}

/** The portfolio's primary-button gradient (.btn-primary). Fixed colours, so white text works in both themes. */
export const PRIMARY_FILL =
  "border-transparent bg-[linear-gradient(100deg,#2563eb_0%,#4f46e5_55%,#7c3aed_100%)] text-white shadow-[0_8px_24px_-12px_rgb(37_99_235/0.65)] hover:brightness-110";

const BUTTONS = {
  primary: `${PRIMARY_FILL} ac-shine`,
  secondary: "border-line-strong bg-surface text-ink hover:border-brand-blue hover:text-brand-blue",
  danger: "border-brand-rose/40 bg-brand-rose/20 text-brand-rose hover:bg-brand-rose/35",
  ghost: "border-transparent text-muted hover:bg-surface-2 hover:text-ink",
};

export function Button({ variant = "secondary", icon: Icon, loading, children, className = "", ...props }) {
  return (
    <button
      type="button"
      {...props}
      disabled={props.disabled || loading}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-[color,background-color,border-color,filter,transform] duration-200 enabled:hover:-translate-y-px enabled:active:translate-y-0 enabled:active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/40 disabled:cursor-not-allowed disabled:opacity-50 ${BUTTONS[variant]} ${className}`}
    >
      {loading ? <Loader2 size={14} className="animate-spin" aria-hidden /> : Icon ? <Icon size={14} aria-hidden /> : null}
      {children}
    </button>
  );
}

const FIELD = "w-full rounded-xl border border-line bg-bg-elevated px-3.5 py-2.5 text-sm text-ink outline-none transition-colors placeholder:text-subtle/70 focus:border-brand-blue/60 focus:ring-2 focus:ring-brand-blue/15";

export function Field({ label, hint, error, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-muted">{label}</span>
      {children}
      {error ? <span className="mt-1 block text-[11px] text-brand-rose">{error}</span> : hint ? <span className="mt-1 block text-[11px] text-subtle">{hint}</span> : null}
    </label>
  );
}

export function TextInput(props) {
  return <input {...props} className={`${FIELD} ${props.className || ""}`} />;
}

export function TextArea({ mono, ...props }) {
  return <textarea {...props} className={`${FIELD} resize-y leading-relaxed ${mono ? "font-mono text-[13px]" : ""} ${props.className || ""}`} />;
}

export function Select({ children, ...props }) {
  return (
    <select {...props} className={`${FIELD} ${props.className || ""}`}>
      {children}
    </select>
  );
}

export function SkeletonRows({ rows = 5, columns = 4 }) {
  return (
    <div className="divide-y divide-line/70" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex items-center gap-4 px-5 py-4">
          {Array.from({ length: columns }).map((__, c) => (
            <div key={c} className="ac-shimmer h-3 flex-1 rounded" style={{ maxWidth: c === 0 ? "38%" : "18%", animationDelay: `${r * 0.08}s` }} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE }}
      className="flex flex-col items-center gap-3 px-6 py-14 text-center"
    >
      {Icon && (
        <span className="relative mb-1 flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-surface-2 text-brand-blue">
          <span aria-hidden className="ac-orbit-ring" />
          <Icon size={20} aria-hidden />
        </span>
      )}
      <p className="text-sm font-semibold text-ink">{title}</p>
      {children && <p className="max-w-md text-xs leading-relaxed text-subtle">{children}</p>}
      {action}
    </motion.div>
  );
}

export function Notice({ tone = "amber", children }) {
  return (
    <div className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs leading-relaxed ${TONES[tone]}`}>
      <AlertTriangle size={15} className="mt-0.5 shrink-0" aria-hidden />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function Pagination({ page, pageSize, total, onChange }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total <= pageSize) return null;
  return (
    <div className="flex items-center justify-between gap-3 border-t border-line/70 px-5 py-3 text-xs text-subtle">
      <span>
        {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total.toLocaleString()}
      </span>
      <div className="flex items-center gap-2">
        <Button variant="secondary" icon={ChevronLeft} disabled={page <= 1} onClick={() => onChange(page - 1)}>
          Prev
        </Button>
        <span className="tabular-nums">
          {page} / {pages}
        </span>
        <Button variant="secondary" disabled={page >= pages} onClick={() => onChange(page + 1)}>
          Next <ChevronRight size={14} aria-hidden />
        </Button>
      </div>
    </div>
  );
}

/** Modal used for editors, previews and confirmations. Escape and backdrop close it. */
export function Dialog({ open, onClose, title, children, footer, size = "md" }) {
  const titleId = useId();
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && onClose();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const widths = { sm: "max-w-md", md: "max-w-2xl", lg: "max-w-4xl", xl: "max-w-6xl" };
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-[color-mix(in_srgb,var(--bg)_55%,transparent)] backdrop-blur-md" onClick={onClose} aria-hidden />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            initial={{ y: 28, opacity: 0, scale: 0.97 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 16, opacity: 0, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 340, damping: 30 }}
            className={`relative flex max-h-[94vh] w-full ${widths[size]} flex-col overflow-hidden rounded-t-2xl border border-line bg-surface text-ink shadow-[0_30px_80px_-24px_rgb(0_0_0/0.45)] sm:rounded-2xl`}
          >
            <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
              <h3 id={titleId} className="truncate font-display text-base font-bold">
                {title}
              </h3>
              <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-muted transition-[color,background-color,transform] duration-200 hover:rotate-90 hover:bg-line hover:text-ink">
                <X size={17} aria-hidden />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">{children}</div>
            {footer && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-3.5">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

export function ConfirmDialog({ open, onClose, onConfirm, title, children, confirmLabel = "Confirm", danger, loading }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button variant={danger ? "danger" : "primary"} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="text-sm leading-relaxed text-ink/80">{children}</div>
    </Dialog>
  );
}

/** Renders server-built email HTML in a sandboxed frame: no scripts, no access to the admin session. */
export function EmailPreview({ html, className = "" }) {
  return (
    <iframe
      title="Email preview"
      sandbox=""
      srcDoc={html || ""}
      className={`w-full rounded-xl border border-line bg-white ${className}`}
    />
  );
}
