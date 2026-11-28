import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Building2, Globe2, Mail, Phone, X } from "lucide-react";
import { easePremium as EASE } from "../../../lib/motionVariants";
import { relativeTime } from "./model";

const STATUS_BADGE = { new: "text-brand-blue bg-brand-blue/10", read: "text-subtle bg-surface-2", replied: "text-brand-emerald bg-brand-emerald/10" };

export function InquiryStatus({ status }) {
  return (
    <span className={`inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-semibold capitalize ${STATUS_BADGE[status] || STATUS_BADGE.read}`}>
      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" />
      {status || "new"}
    </span>
  );
}

/** Side panel with one inquiry in full (opens over the page, like a record view). */
export default function InquiryDrawer({ inquiry, onClose, onStatusChange, onOpenQueue, saving }) {
  const closeRef = useRef(null);

  useEffect(() => {
    if (!inquiry) return undefined;
    const opener = document.activeElement;
    closeRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, [inquiry, onClose]);

  const words = (inquiry?.service || "Inquiry").split(" ");
  const accent = words.length > 1 ? words.pop() : null;

  return (
    <AnimatePresence>
      {inquiry && (
        <>
          <motion.div
            key="scrim"
            className="fixed inset-0 z-40 bg-[rgb(7_11_22/0.35)] backdrop-blur-[3px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onClick={onClose}
            aria-hidden
          />
          <motion.aside
            key="panel"
            role="dialog"
            aria-modal="true"
            aria-label={`Inquiry from ${inquiry.full_name}`}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[440px] flex-col overflow-y-auto border-l border-line bg-surface shadow-[-24px_0_60px_-30px_rgb(11_21_48/0.45)]"
            initial={{ x: "104%" }}
            animate={{ x: 0 }}
            exit={{ x: "104%" }}
            transition={{ duration: 0.55, ease: EASE }}
          >
            <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
              <span className="font-mono text-[0.68rem] uppercase tracking-[0.18em] text-subtle">Inquiry · {relativeTime(inquiry.created_at)}</span>
              <button ref={closeRef} type="button" onClick={onClose} className="icon-btn" aria-label="Close inquiry">
                <X size={16} aria-hidden />
              </button>
            </div>

            <div className="border-b border-line bg-neural-grid px-6 pb-6 pt-7">
              <InquiryStatus status={inquiry.status} />
              <h2 className="mt-4 text-[26px] font-semibold leading-[1.15] tracking-[-0.03em] text-ink">
                {words.join(" ")} {accent && <span className="serif-accent text-[1.12em]">{accent}</span>}
              </h2>
              <p className="mt-4 text-sm font-semibold text-ink">{inquiry.full_name}</p>
              {inquiry.inquiry_type && <p className="mt-0.5 font-mono text-[11px] capitalize text-subtle">{inquiry.inquiry_type}</p>}
            </div>

            <div className="flex flex-1 flex-col gap-6 px-6 py-6">
              <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-muted">{inquiry.message}</p>

              <dl className="grid gap-3 text-sm">
                {[
                  [Mail, "Email", inquiry.email && <a href={`mailto:${inquiry.email}`} className="text-brand-blue hover:underline">{inquiry.email}</a>],
                  [Phone, "Phone", inquiry.phone],
                  [Building2, "Company", inquiry.company],
                  [Globe2, "Country", inquiry.country],
                ]
                  .filter(([, , value]) => value)
                  .map(([Icon, label, value]) => (
                    <div key={label} className="flex items-center gap-3">
                      <Icon size={15} className="shrink-0 text-subtle" aria-hidden />
                      <dt className="w-20 font-mono text-[0.65rem] uppercase tracking-[0.16em] text-subtle">{label}</dt>
                      <dd className="min-w-0 truncate font-medium text-ink">{value}</dd>
                    </div>
                  ))}
              </dl>

              <label className="flex items-center justify-between gap-3 border-t border-line pt-5 text-sm">
                <span className="font-mono text-[0.65rem] uppercase tracking-[0.16em] text-subtle">Status</span>
                <select
                  value={inquiry.status || "new"}
                  disabled={saving}
                  onChange={(e) => onStatusChange(inquiry.id, e.target.value)}
                  className="min-h-[40px] rounded-full border border-line bg-surface-2 px-4 text-sm font-semibold text-ink outline-none focus:border-brand-blue/40 disabled:opacity-60"
                >
                  <option value="new">New</option>
                  <option value="read">Read</option>
                  <option value="replied">Replied</option>
                </select>
              </label>

              <div className="mt-auto flex flex-wrap gap-3">
                {inquiry.email && (
                  <a href={`mailto:${inquiry.email}?subject=${encodeURIComponent(`Re: ${inquiry.service || "your inquiry"}`)}`} className="pill pill-dark flex-1">
                    Reply by email <ArrowRight size={16} aria-hidden />
                  </a>
                )}
                <button type="button" onClick={onOpenQueue} className="pill flex-1 bg-surface-2 text-ink">
                  Open queue
                </button>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
