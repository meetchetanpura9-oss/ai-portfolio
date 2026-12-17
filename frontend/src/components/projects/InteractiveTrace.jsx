import { useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Pause, Play } from "lucide-react";
import useActiveStep from "../../hooks/useActiveStep";

const pad = (n) => String(n).padStart(2, "0");

/**
 * The project's architecture as an explorable system trace.
 * It walks through the steps on its own; selecting a step pins it and shows what that step does
 * and the tools behind it. "Resume" hands control back to the walk-through.
 */
export default function InteractiveTrace({ steps, details = {}, icon: Icon, tone }) {
  const ref = useRef(null);
  const panelId = useId();
  const { step: autoStep, running } = useActiveStep(steps.length, ref, 2600);
  const [pinned, setPinned] = useState(null);

  const current = pinned ?? autoStep;
  const playing = running && pinned === null;
  const info = details[steps[current]] ?? {};

  const select = (i) => setPinned(i);
  const onKeyDown = (e, i) => {
    const move = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (e.key === "Home" || e.key === "End" || move) {
      e.preventDefault();
      const nextIndex = e.key === "Home" ? 0 : e.key === "End" ? steps.length - 1 : (i + move + steps.length) % steps.length;
      setPinned(nextIndex);
      e.currentTarget.parentElement.parentElement.children[nextIndex]?.querySelector("button")?.focus();
    }
  };

  return (
    <div
      ref={ref}
      className="relative overflow-hidden rounded-2xl border border-line"
      style={{ background: `linear-gradient(150deg, color-mix(in srgb, ${tone} 12%, var(--surface-2)), var(--surface-2) 70%)` }}
    >
      <div className="bg-neural-grid absolute inset-0 opacity-60" aria-hidden />

      <div className="relative flex items-center gap-3 border-b border-line px-5 py-4 sm:px-6">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface shadow-[var(--shadow-card)]" style={{ color: tone }}>
          <Icon size={17} aria-hidden />
        </span>
        <p className="flex-1 font-mono text-[0.68rem] uppercase tracking-wider text-subtle">
          System trace · {steps.length} steps
          <span className="ml-2 hidden normal-case tracking-normal sm:inline">— select a step to inspect it</span>
        </p>
        {pinned !== null && running && (
          <button type="button" onClick={() => setPinned(null)} className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs text-muted hover:text-ink">
            <Play size={12} aria-hidden /> Resume
          </button>
        )}
        {playing && (
          <button type="button" onClick={() => setPinned(autoStep)} className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs text-muted hover:text-ink">
            <Pause size={12} aria-hidden /> Pause
          </button>
        )}
      </div>

      <div className="relative grid md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]">
        {/* Step list */}
        <ol className="p-5 sm:p-6" aria-label="Steps">
          {steps.map((s, i) => {
            const active = i === current;
            const done = i < current;
            return (
              <li key={s} className="relative">
                {i < steps.length - 1 && (
                  <span
                    className="absolute left-[0.9rem] top-1/2 h-full w-px transition-colors duration-500"
                    style={{ background: done ? tone : `color-mix(in srgb, ${tone} 25%, var(--line))` }}
                    aria-hidden
                  />
                )}
                <button
                  type="button"
                  onClick={() => select(i)}
                  onKeyDown={(e) => onKeyDown(e, i)}
                  aria-current={active ? "step" : undefined}
                  aria-controls={panelId}
                  tabIndex={active ? 0 : -1}
                  className="relative flex w-full items-center gap-3 rounded-lg py-2 text-left"
                >
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-mono text-[0.66rem] transition-all duration-500"
                    style={{
                      borderColor: active || done ? tone : "var(--line-strong)",
                      background: active ? tone : "var(--surface)",
                      color: active ? "var(--surface)" : done ? tone : "var(--subtle)",
                      boxShadow: active ? `0 0 0 5px color-mix(in srgb, ${tone} 18%, transparent)` : "none",
                    }}
                  >
                    {pad(i + 1)}
                  </span>
                  <span
                    className="rounded-lg border px-3 py-1.5 text-sm font-medium transition-all duration-500"
                    style={{
                      borderColor: active ? `color-mix(in srgb, ${tone} 45%, var(--line))` : "var(--line)",
                      background: active ? "var(--surface)" : "color-mix(in srgb, var(--surface) 60%, transparent)",
                      color: active ? "var(--ink)" : "var(--muted)",
                    }}
                  >
                    {s}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        {/* Detail panel */}
        <div className="border-t border-line p-5 sm:p-6 md:border-l md:border-t-0">
          <div id={panelId} aria-live={pinned !== null ? "polite" : "off"} className="min-h-[10rem]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={current}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
              >
                <p className="font-mono text-[0.68rem] uppercase tracking-wider" style={{ color: tone }}>
                  Step {pad(current + 1)} of {pad(steps.length)}
                </p>
                <h3 className="mt-2 font-display text-xl font-semibold text-ink">{steps[current]}</h3>
                {info.what && <p className="mt-3 leading-relaxed text-muted">{info.what}</p>}
                {info.tools?.length > 0 && (
                  <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Tools used in this step">
                    {info.tools.map((t) => (
                      <li key={t} className="chip !px-2.5 !py-1 !text-[0.72rem]">
                        {t}
                      </li>
                    ))}
                  </ul>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Progress through the walk-through */}
          <div className="mt-6 flex gap-1.5" aria-hidden>
            {steps.map((s, i) => (
              <span
                key={s}
                className="h-1 flex-1 rounded-full transition-colors duration-500"
                style={{ background: i <= current ? tone : "var(--line)" }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
