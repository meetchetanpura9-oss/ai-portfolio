/**
 * Visual building blocks of the Command Center, in the public site's motion language:
 * masked word rises, serif-italic accents, lines that draw in, and values that settle
 * with the portfolio's ease. All of them keep their final state readable for screen
 * readers and respect reduced motion.
 */
import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "framer-motion";
import { easePremium as EASE } from "../../../lib/motionVariants";
import Reveal from "../../ui/Reveal";
import { RiseWords } from "../../ui/TextEffects";
import { GRADE_WORDS, resample, smoothPath, toPoints } from "./model";

const VIEW = { once: true, margin: "-40px" };

/**
 * In-view flag for an HTML wrapper. SVG children are animated from this rather than from
 * their own whileInView, because intersection observers do not report reliably on SVG
 * shapes (a path with pathLength 0 has nothing to intersect).
 */
function useSeen() {
  const ref = useRef(null);
  return [ref, useInView(ref, VIEW)];
}

/** Serif-italic phrase that rolls to the next one every few seconds (hero). */
export function RotatingWord({ words, className = "" }) {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const word = words[index % words.length];

  useEffect(() => {
    if (reduce || words.length < 2) return undefined;
    const id = setInterval(() => setIndex((i) => (i + 1) % words.length), 2800);
    return () => clearInterval(id);
  }, [reduce, words.length]);

  return (
    <span className={`relative block h-[1.25em] overflow-hidden ${className}`}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={word}
          className="serif-accent absolute inset-x-0 top-0 whitespace-nowrap text-[1.12em] leading-[1.1]"
          initial={{ y: "100%", opacity: 0, filter: "blur(4px)" }}
          animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
          exit={{ y: "-100%", opacity: 0, filter: "blur(4px)" }}
          transition={{ duration: 0.55, ease: EASE }}
        >
          {word}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** "(01) overview" label, a title whose words rise in, and an optional serif accent. */
export function SectionIntro({ index, label, title, accent, id, children }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-5">
      <div className="max-w-3xl">
        <Reveal>
          <p className="eyebrow">
            <span className="text-subtle">({index})</span> {label}
          </p>
        </Reveal>
        <h2 id={id} className="mt-3 text-3xl font-semibold leading-[1.1] tracking-[-0.03em] text-ink sm:text-[2.6rem]">
          <RiseWords text={title} />{" "}
          {accent && <RiseWords text={accent} delay={0.12} className="serif-accent text-[1.12em]" />}
        </h2>
      </div>
      {children}
    </header>
  );
}

/** Mono caption strip used at the top of diagram-style cards. */
export function CardCaption({ title, children }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
      <span className="font-mono text-[0.68rem] uppercase tracking-[0.18em] text-subtle">{title}</span>
      {children && <span className="flex items-center gap-3">{children}</span>}
    </div>
  );
}

export function LegendDot({ tone, label, dashed }) {
  return (
    <span className="inline-flex items-center gap-1.5 font-mono text-[0.62rem] text-subtle">
      {dashed ? (
        <span className="w-3 border-t-2 border-dashed" style={{ borderColor: tone }} />
      ) : (
        <span className="h-1.5 w-1.5 rounded-full" style={{ background: tone }} />
      )}
      {label}
    </span>
  );
}

/** Tiny trend line that draws itself when scrolled into view. */
export function Sparkline({ values, tone }) {
  const [ref, seen] = useSeen();
  const empty = !values?.length || values.every((v) => v === 0);
  const line = empty ? "" : smoothPath(toPoints(values, 200, 48, Math.max(...values) * 1.1, 6, 2));
  return (
    <div ref={ref} className="h-12" aria-hidden>
      {!empty && (
        <svg viewBox="0 0 200 48" preserveAspectRatio="none" className="block h-12 w-full">
          <motion.path d={`${line} L200,48 L0,48 Z`} style={{ fill: tone }} fillOpacity={0.1} initial={{ opacity: 0 }} animate={{ opacity: seen ? 1 : 0 }} transition={{ duration: 1, delay: 0.3, ease: EASE }} />
          <motion.path
            d={line}
            fill="none"
            style={{ stroke: tone }}
            strokeWidth={2}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: seen ? 1 : 0 }}
            transition={{ duration: 1.4, ease: EASE }}
          />
        </svg>
      )}
    </div>
  );
}

const CHART_POINTS = 24;
const CW = 640;
const CH = 220;

/**
 * Visitors per day for the chosen window, with the previous window dashed behind it.
 * Both curves are resampled to the same number of points, so switching the range morphs
 * the line instead of redrawing it.
 */
export function TrafficChart({ windowData, label }) {
  const [ref, seen] = useSeen();
  const gradientId = useId().replace(/:/g, "");
  const current = windowData.current.map((d) => d.visitors);
  const previous = windowData.previous?.map((d) => d.visitors) || null;
  const cur = resample(current, CHART_POINTS);
  const prev = previous ? resample(previous, CHART_POINTS) : null;
  const max = Math.max(1, ...cur, ...(prev || [])) * 1.15;
  const cp = toPoints(cur, CW, CH, max, 16, 16);
  const line = smoothPath(cp);
  const area = `${line} L${CW},${CH} L0,${CH} Z`;
  const prevLine = prev ? smoothPath(toPoints(prev, CW, CH, max, 16, 16)) : null;

  const peakValue = Math.max(...current);
  const peakDay = current.indexOf(peakValue);
  const peakIndex = Math.round((peakDay / Math.max(1, current.length - 1)) * (CHART_POINTS - 1));
  const morph = { duration: 0.9, ease: EASE };

  return (
    <div ref={ref}>
      <div className="relative h-[220px] bg-neural-grid">
        <svg viewBox={`0 0 ${CW} ${CH}`} preserveAspectRatio="none" role="img" aria-label={label} className="absolute inset-0 h-full w-full overflow-visible">
          <defs>
            <linearGradient id={`${gradientId}-fill`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--brand-violet)" stopOpacity="0.22" />
              <stop offset="100%" stopColor="var(--brand-blue)" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`${gradientId}-line`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="var(--brand-blue)" />
              <stop offset="100%" stopColor="var(--brand-violet)" />
            </linearGradient>
          </defs>
          {prevLine && (
            <motion.path animate={{ d: prevLine }} initial={false} transition={morph} fill="none" strokeWidth={2} strokeDasharray="5 6" vectorEffect="non-scaling-stroke" style={{ stroke: "var(--line-strong)" }} />
          )}
          <motion.path initial={{ opacity: 0, d: area }} animate={{ d: area, opacity: seen ? 1 : 0 }} transition={{ ...morph, opacity: { duration: 1.2, delay: 0.5 } }} fill={`url(#${gradientId}-fill)`} />
          <motion.path
            initial={{ pathLength: 0, d: line }}
            animate={{ d: line, pathLength: seen ? 1 : 0 }}
            transition={{ ...morph, pathLength: { duration: 1.6, ease: EASE } }}
            fill="none"
            stroke={`url(#${gradientId}-line)`}
            strokeWidth={2.6}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {peakValue > 0 && (
          <motion.div
            aria-hidden
            className="absolute -translate-x-1/2 -translate-y-1/2"
            initial={false}
            animate={{ left: `${(peakIndex / (CHART_POINTS - 1)) * 100}%`, top: cp[peakIndex][1] }}
            transition={morph}
          >
            <span className="block h-3 w-3 rounded-full border-[3px] border-brand-violet bg-surface shadow-[0_0_0_6px_color-mix(in_srgb,var(--brand-violet)_18%,transparent)]" />
            <span className="absolute bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-ink px-2.5 py-1 text-[11px] font-semibold text-bg">
              Peak · {peakValue.toLocaleString()}
            </span>
          </motion.div>
        )}
      </div>
      <div className="mt-2 flex justify-between font-mono text-[11px] text-subtle" aria-hidden>
        {windowData.current
          .filter((_, i, all) => all.length <= 7 || i % 2 === 0 || i === all.length - 1)
          .map((d) => (
            <span key={d.date}>{new Date(`${d.date}T00:00:00`).toLocaleDateString(undefined, windowData.current.length <= 7 ? { weekday: "short" } : { day: "numeric", month: "short" })}</span>
          ))}
      </div>
    </div>
  );
}

const GRADE_BANDS = [
  { grade: "F", span: 60, tone: "var(--brand-rose)" },
  { grade: "D", span: 10, tone: "#ea580c" },
  { grade: "C", span: 10, tone: "var(--brand-amber)" },
  { grade: "B", span: 10, tone: "var(--brand-blue)" },
  { grade: "A", span: 10, tone: "var(--brand-emerald)" },
];

/** Lettered score bar (F → A) whose bands fill in and whose marker slides to the score. */
export function HealthGrade({ health }) {
  const [ref, seen] = useSeen();
  return (
    <div ref={ref}>
      <div className="flex items-center gap-4">
        <span className="grid h-[52px] w-[52px] place-items-center rounded-2xl bg-ink font-display text-[22px] font-bold text-bg">{health.grade}</span>
        <div>
          <p className="font-display text-[32px] font-bold leading-none text-ink">{health.score}%</p>
          <p className="serif-accent mt-1 text-[15px]">{GRADE_WORDS[health.grade]}</p>
        </div>
      </div>
      <div className="relative mt-6 pb-8 pt-6" role="img" aria-label={`Newsletter health score ${health.score} out of 100, grade ${health.grade}`}>
        <div className="absolute inset-x-0 top-0 flex font-mono text-[10.5px] font-semibold text-subtle" aria-hidden>
          {GRADE_BANDS.map((b) => (
            <span key={b.grade} style={{ flex: b.span }}>{b.grade}</span>
          ))}
        </div>
        <div className="flex h-2 gap-1" aria-hidden>
          {GRADE_BANDS.map((b, i) => (
            <motion.span
              key={b.grade}
              className="origin-left rounded"
              style={{ flex: b.span, background: b.tone }}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: seen ? 1 : 0 }}
              transition={{ duration: 1.1, delay: 0.2 + i * 0.1, ease: EASE }}
            />
          ))}
        </div>
        <motion.div
          aria-hidden
          className="absolute top-5 flex -translate-x-1/2 flex-col items-center"
          initial={{ left: "0%", opacity: 0 }}
          animate={seen ? { left: `${health.score}%`, opacity: 1 } : { left: "0%", opacity: 0 }}
          transition={{ duration: 1.4, delay: 0.7, ease: EASE }}
        >
          <span className="h-[22px] w-0.5 rounded bg-brand-violet" />
          <span className="mt-1.5 font-mono text-[10px] font-bold text-brand-violet">now</span>
        </motion.div>
      </div>
    </div>
  );
}

const DONUT_TONES = ["var(--brand-blue)", "var(--brand-violet)", "var(--brand-cyan)", "var(--brand-emerald)", "var(--line-strong)"];

/** Donut whose segments draw in one after another, with the total in the centre. */
export function SegmentDonut({ rows, centre, centreLabel, label }) {
  const [ref, seen] = useSeen();
  const total = rows.reduce((s, r) => s + r.count, 0) || 1;
  const pcts = rows.map((r) => (r.count / total) * 100);
  const segments = rows.map((r, i) => ({
    ...r,
    pct: pcts[i],
    start: pcts.slice(0, i).reduce((s, p) => s + p, 0),
    tone: DONUT_TONES[i % DONUT_TONES.length],
  }));
  return (
    <div className="flex flex-col gap-5">
      <div ref={ref} className="relative mx-auto h-[170px] w-[170px]">
        <svg viewBox="0 0 140 140" className="h-full w-full" role="img" aria-label={`${label}: ${segments.map((s) => `${s.label} ${Math.round(s.pct)}%`).join(", ")}`}>
          <circle cx="70" cy="70" r="54" fill="none" strokeWidth="14" style={{ stroke: "var(--surface-2)" }} />
          {segments.map((s, i) => {
            const len = Math.max(0, s.pct - (segments.length > 1 ? 1.4 : 0));
            return (
              <motion.circle
                key={s.label}
                cx="70"
                cy="70"
                r="54"
                fill="none"
                strokeWidth="14"
                pathLength={100}
                style={{ stroke: s.tone }}
                transform={`rotate(${-90 + s.start * 3.6} 70 70)`}
                initial={{ strokeDasharray: "0 100" }}
                animate={{ strokeDasharray: seen ? `${len} 100` : "0 100" }}
                transition={{ duration: 1.2, delay: 0.25 + i * 0.14, ease: EASE }}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-[26px] font-bold leading-none text-ink">{centre}</span>
          <span className="serif-accent mt-1 text-sm">{centreLabel}</span>
        </div>
      </div>
      <ul className="flex flex-col gap-2.5">
        {segments.map((s) => (
          <li key={s.label} className="flex items-center gap-2.5 text-[12.5px]">
            <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: s.tone }} />
            <span className="flex-1 truncate text-muted">{s.label}</span>
            <span className="font-mono font-semibold text-ink">{Math.round(s.pct)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
