import { useEffect, useRef, useState } from "react";
import {
  animate,
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import {
  ArrowUpRight,
  BadgeCheck,
  Building2,
  CalendarClock,
  Quote,
  BellRing,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Hospital,
  Smartphone,
  Stethoscope,
  User,
} from "lucide-react";
import Reveal from "./ui/Reveal";
import { RiseWords } from "./ui/TextEffects";
import useActiveStep from "../hooks/useActiveStep";
import { useScrollTo } from "../hooks/useSmoothScroll";
import { PROFILE } from "../data/profile";
import { HOOK, JOURNEY, OPD_FACTS, PAIN_POINTS, SOLUTION, SOURCES, YDOCTOR } from "../data/ydoctor";

/*
 * Founder — the Ydoctors story, told as a reveal.
 * 1. Cold open (scroll-scrubbed): a real OPD wait, minute by minute. No brand yet.
 * 2. The numbers: published OPD studies, each with its source.
 * 3. Two sides of the waiting room: patient vs doctor.
 * 4. The reveal: Ydoctors, live since launch day.
 * 5. Journey timeline → live-queue preview → call to action.
 */

const STAGE = "bg-[#070b16] text-white";

/* ---------- 1. cold open ---------- */

function ColdOpenStatic() {
  return (
    <div className={`${STAGE} rounded-[2rem] px-6 py-16 text-center sm:px-10`}>
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-white/50">(02) founder</p>
      <p className="mx-auto mt-6 max-w-2xl font-display text-3xl font-semibold leading-tight sm:text-5xl">
        In an Indian hospital OPD, a patient waits about {HOOK.waitMinutes} minutes&hellip;
      </p>
      <p className="mx-auto mt-4 max-w-2xl text-xl text-white/70 sm:text-2xl">
        &hellip;for {HOOK.consultMinutes} minutes with the doctor. {HOOK.waitingShare}% of the visit is waiting.
      </p>
      <p className="mt-8 font-serif text-3xl italic text-[#5eead4] sm:text-4xl">I decided to fix that.</p>
    </div>
  );
}

/*
 * How visible a layer is at scroll progress p, for range [a, b, c, d]:
 * fades in a→b, holds b→c, fades out c→d. `a === null` = visible from the start,
 * `d === null` = stays visible to the end. Returns 0..1, and -1..1 for direction.
 */
function layerState(p, [a, b, c, d]) {
  if (a !== null && p <= a) return { o: 0, dir: 1 };
  if (a !== null && p < b) return { o: (p - a) / (b - a), dir: 1 };
  if (d === null || p <= c) return { o: 1, dir: 0 };
  if (p < d) return { o: 1 - (p - c) / (d - c), dir: -1 };
  return { o: 0, dir: -1 };
}

function Layer({ progress, range, children, className = "" }) {
  // Function transforms on purpose: an array-mapped transform lets framer hand opacity to
  // the browser's native scroll-timeline, which mis-plays these ranges in Chrome and let
  // the first layer fade back in underneath the later ones.
  const opacity = useTransform(progress, (p) => layerState(p, range).o);
  const y = useTransform(progress, (p) => {
    const { o, dir } = layerState(p, range);
    return dir * (1 - o) * 40; // rises in from below, drifts out upward
  });
  const hidden = useTransform(opacity, (o) => (o < 0.01 ? "hidden" : "visible"));
  return (
    <motion.div style={{ opacity, y, visibility: hidden }} className={`absolute inset-0 flex flex-col items-center justify-center px-6 text-center ${className}`}>
      {children}
    </motion.div>
  );
}

function ColdOpen() {
  const ref = useRef(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end end"] });

  const minutes = useTransform(p, [0.14, 0.5], [0, HOOK.waitMinutes], { clamp: true });
  const minutesText = useTransform(minutes, (v) => String(Math.round(v)).padStart(2, "0"));
  const ring = useTransform(minutes, [0, HOOK.waitMinutes], [0, 1]);
  const waitBar = useTransform(p, [0.56, 0.66], ["0%", `${HOOK.waitingShare}%`]);
  const consultBar = useTransform(p, [0.62, 0.7], ["0%", `${100 - HOOK.waitingShare}%`]);
  const glow = useTransform(p, (v) => {
    // 0.15 → 0.55 → 0.3 → 0.7 across the scroll; a function keeps it off the native timeline.
    const pts = [[0, 0.15], [0.5, 0.55], [0.8, 0.3], [1, 0.7]];
    const x = Math.min(1, Math.max(0, v));
    const i = Math.max(1, pts.findIndex(([k]) => k >= x));
    const [[x0, y0], [x1, y1]] = [pts[i - 1], pts[i]];
    return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
  });

  return (
    <div ref={ref} className="relative h-[340vh]">
      <div className="sticky top-0 flex h-[100svh] items-center py-3">
        <div className={`${STAGE} relative h-full w-full overflow-hidden rounded-[2rem]`}>
          {/* ambient glow */}
          <motion.div
            aria-hidden
            style={{ opacity: glow }}
            className="pointer-events-none absolute left-1/2 top-1/2 h-[70vmin] w-[70vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(239,68,68,0.35),rgba(124,58,237,0.15)_45%,transparent_70%)] blur-2xl"
          />
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:22px_22px]" />

          <p className="absolute left-6 top-6 font-mono text-xs uppercase tracking-[0.2em] text-white/50 sm:left-8 sm:top-8">
            (02) founder
          </p>

          {/* A — setup */}
          <Layer progress={p} range={[null, 0, 0.1, 0.15]}>
            <p className="font-mono text-xs uppercase tracking-[0.25em] text-white/50">A story in numbers</p>
            <p className="mt-6 max-w-3xl font-display text-4xl [text-wrap:balance] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-6xl">
              You&apos;re unwell.
              <br />
              <span className="text-white/60">You walk into a hospital OPD.</span>
            </p>
            <p className="mt-10 animate-pulse font-mono text-xs text-white/40">scroll ↓</p>
          </Layer>

          {/* B — the clock */}
          <Layer progress={p} range={[0.12, 0.17, 0.5, 0.55]}>
            <div className="relative flex h-[min(52vmin,320px)] w-[min(52vmin,320px)] items-center justify-center">
              <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden>
                <circle cx="50" cy="50" r="46" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3" />
                <motion.circle cx="50" cy="50" r="46" fill="none" stroke="#f87171" strokeWidth="3" strokeLinecap="round" style={{ pathLength: ring }} />
              </svg>
              <div>
                <motion.p className="font-display text-7xl font-semibold tabular-nums tracking-[-0.04em] sm:text-8xl">{minutesText}</motion.p>
                <p className="mt-1 font-mono text-xs uppercase tracking-[0.2em] text-white/50">minutes waiting</p>
              </div>
            </div>
            <p className="mt-8 max-w-xl [text-wrap:balance] text-lg text-white/70 sm:text-xl">
              No idea when your name will be called. So you wait.
            </p>
          </Layer>

          {/* C — the punchline */}
          <Layer progress={p} range={[0.52, 0.57, 0.76, 0.8]}>
            <p className="max-w-3xl [text-wrap:balance] font-display text-3xl font-semibold leading-[1.1] tracking-[-0.03em] sm:text-5xl">
              Then you get <span className="text-[#5eead4]">{HOOK.consultMinutes} minutes</span> with the doctor.
            </p>
            <div className="mt-10 w-full max-w-xl space-y-4 text-left">
              <div>
                <div className="mb-1.5 flex justify-between font-mono text-xs text-white/60">
                  <span>Waiting</span>
                  <span>{HOOK.waitingShare}%</span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-white/10">
                  <motion.div style={{ width: waitBar }} className="h-full rounded-full bg-gradient-to-r from-[#f87171] to-[#fb923c]" />
                </div>
              </div>
              <div>
                <div className="mb-1.5 flex justify-between font-mono text-xs text-white/60">
                  <span>With the doctor</span>
                  <span>{100 - HOOK.waitingShare}%</span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-white/10">
                  <motion.div style={{ width: consultBar }} className="h-full rounded-full bg-gradient-to-r from-[#2dd4bf] to-[#22d3ee]" />
                </div>
              </div>
            </div>
            <a href={SOURCES.jcdr.url} target="_blank" rel="noopener noreferrer" className="mt-6 font-mono text-[0.7rem] text-white/40 underline-offset-4 hover:text-white/70 hover:underline">
              Source: {SOURCES.jcdr.label}
            </a>
          </Layer>

          {/* D — the turn */}
          <Layer progress={p} range={[0.78, 0.84, 1, null]}>
            <p className="max-w-3xl [text-wrap:balance] font-display text-3xl font-semibold leading-[1.1] tracking-[-0.03em] text-white/70 sm:text-5xl">
              And it happens every day, in every city.
            </p>
            <p className="mt-6 [text-wrap:balance] font-serif text-5xl italic text-[#5eead4] sm:text-7xl">I decided to fix that.</p>
          </Layer>
        </div>
      </div>
    </div>
  );
}

/* ---------- 2. the numbers ---------- */

function CountUp({ value, prefix = "", suffix = "" }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduce = useReducedMotion();
  const [n, setN] = useState(reduce ? value : 0);

  useEffect(() => {
    if (!inView || reduce) return undefined;
    const controls = animate(0, value, { duration: 1.6, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => setN(Math.round(v)) });
    return () => controls.stop();
  }, [inView, reduce, value]);

  return (
    <span ref={ref} aria-label={`${prefix}${value}${suffix}`}>
      <span aria-hidden>
        {prefix && <span className="text-[0.5em] font-medium text-muted">{prefix}</span>}
        {n}
        <span className="text-[0.55em]">{suffix}</span>
      </span>
    </span>
  );
}

function Numbers() {
  return (
    <div className="mt-20 sm:mt-28">
      <Reveal>
        <p className="eyebrow">the problem, measured</p>
      </Reveal>
      <h3 className="mt-3 max-w-3xl text-3xl font-semibold leading-[1.1] tracking-[-0.03em] text-ink sm:text-4xl">
        <RiseWords text="This isn't one bad day." />{" "}
        <RiseWords text="It's the system." delay={0.12} className="serif-accent text-[1.12em]" />
      </h3>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {OPD_FACTS.map((f, i) => (
          <Reveal key={f.label} delay={i * 0.08} className="card flex flex-col p-6">
            <p className="font-display text-5xl font-semibold tracking-[-0.04em] text-ink">
              <CountUp value={f.value} prefix={f.prefix} suffix={f.suffix} />
            </p>
            <p className="mt-3 flex-1 text-sm leading-relaxed text-muted">{f.label}</p>
            <a
              href={f.source.url}
              target="_blank"
              rel="noopener noreferrer"
              title={f.source.detail}
              className="mt-5 border-t border-line pt-3 font-mono text-[0.68rem] leading-snug text-subtle hover:text-brand-blue"
            >
              {f.source.label} ↗
            </a>
          </Reveal>
        ))}
      </div>
    </div>
  );
}

/* ---------- 3. two sides ---------- */

function TwoSides() {
  const sides = [
    { ...PAIN_POINTS.patient, icon: User, tone: "var(--brand-rose)" },
    { ...PAIN_POINTS.doctor, icon: Stethoscope, tone: "var(--brand-amber)" },
  ];
  return (
    <div className="mt-20 sm:mt-28">
      <Reveal>
        <p className="eyebrow">two sides of the same waiting room</p>
      </Reveal>
      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        {sides.map(({ title, points, icon: Icon, tone }, i) => (
          <Reveal key={title} delay={i * 0.1} className="card p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl" style={{ background: `color-mix(in srgb, ${tone} 12%, transparent)`, color: tone }}>
                <Icon size={19} aria-hidden />
              </span>
              <h4 className="font-display text-xl font-semibold text-ink">{title}</h4>
            </div>
            <ul className="mt-5 space-y-3">
              {points.map((pt) => (
                <li key={pt} className="flex gap-3 text-[0.95rem] leading-relaxed text-muted">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: tone }} aria-hidden />
                  {pt}
                </li>
              ))}
            </ul>
          </Reveal>
        ))}
      </div>
      <Reveal delay={0.15}>
        <p className="mx-auto mt-10 max-w-2xl text-center text-lg text-muted sm:text-xl">
          Patients lose time. Doctors lose patients. <span className="font-semibold text-ink">Nobody wins in the waiting room.</span>
        </p>
      </Reveal>
    </div>
  );
}

/* ---------- 4. the reveal ---------- */

const BRAND_TEAL = "#1A9BA8";
const BRAND_NAVY = "#0B2D57";

const BRAND_PILLARS = [
  { icon: BadgeCheck, label: "Verified doctors & clinics" },
  { icon: CalendarClock, label: "Real-time free slots" },
  { icon: Building2, label: "One staff portal for clinics" },
];

const BRAND_FACTS = [
  { k: "Founded", v: "2026" },
  { k: "Idea to launch", v: "4 months" },
  { k: "Built for", v: "Patients & clinics" },
  { k: "Status", v: "Live", live: true },
];

function BrandReveal() {
  return (
    <div className="mt-20 sm:mt-28">
      <Reveal className="relative rounded-[2.25rem] bg-gradient-to-br from-[#1A9BA8]/70 via-white/10 to-[#2563eb]/60 p-px shadow-[0_40px_90px_-40px_rgba(11,45,87,0.75)]">
        <div className={`${STAGE} relative overflow-hidden rounded-[calc(2.25rem-1px)]`}>
          {/* backdrop: brand glow, fine grid, logo watermark */}
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(26,155,168,0.28),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(37,99,235,0.22),transparent_55%)]" />
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.035)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
          <img aria-hidden src={YDOCTOR.logoMark} alt="" width="520" height="520" className="pointer-events-none absolute -right-28 -top-20 hidden h-[30rem] w-[30rem] select-none opacity-[0.05] grayscale invert lg:block" />

          <div className="relative grid gap-12 p-7 sm:p-12 lg:grid-cols-[1.25fr_0.9fr] lg:gap-16 lg:p-16">
            {/* the brand */}
            <div className="flex flex-col">
              <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 font-mono text-[0.68rem] uppercase tracking-[0.22em] text-white/60">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: BRAND_TEAL }} />
                So I built
              </span>

              <div className="mt-7 flex items-center gap-5">
                <span className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-[1.15rem] bg-white p-2.5 shadow-[0_12px_40px_-8px_rgba(26,155,168,0.65)] sm:h-[5.5rem] sm:w-[5.5rem] sm:rounded-[1.4rem]">
                  <img src={YDOCTOR.logoMark} alt={`${YDOCTOR.name} logo`} width="72" height="72" className="h-full w-full object-contain" />
                </span>
                <h3 style={{ fontFamily: "var(--font-sans)" }} className="text-5xl font-bold leading-none tracking-[-0.035em] sm:text-7xl">{YDOCTOR.name}</h3>
              </div>

              <p className="mt-6 bg-gradient-to-r from-[#5eead4] to-[#7dd3fc] bg-clip-text font-serif text-[1.7rem] italic leading-tight text-transparent sm:text-4xl">
                {YDOCTOR.promise}.
              </p>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-white/65 sm:text-lg">
                One place that connects patients with the right doctor nearby, and turns the clinic queue into something
                you can see, plan around and book.
              </p>

              <ul className="mt-7 flex flex-wrap gap-2.5">
                {BRAND_PILLARS.map(({ icon: Icon, label }) => (
                  <li key={label} className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-sm text-white/80">
                    <Icon size={15} style={{ color: "#5eead4" }} aria-hidden />
                    {label}
                  </li>
                ))}
              </ul>

              <div className="mt-9 flex flex-wrap items-center gap-3 lg:mt-auto lg:pt-10">
                <a
                  href={YDOCTOR.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group btn !rounded-xl !px-6 !py-3.5 !text-white shadow-[0_14px_34px_-12px_rgba(26,155,168,0.9)] transition-transform hover:-translate-y-0.5"
                  style={{ background: `linear-gradient(135deg, ${BRAND_TEAL}, ${BRAND_NAVY})` }}
                >
                  Visit {YDOCTOR.domain}
                  <ArrowUpRight size={17} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
                </a>
                <span className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm text-white/75">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                  </span>
                  Live since {YDOCTOR.launchDate}
                </span>
              </div>
            </div>

            {/* the founder */}
            <figure className="relative mx-auto w-full max-w-sm lg:max-w-none">
              <div className="overflow-hidden rounded-[1.6rem] border border-white/10 bg-white/[0.04] backdrop-blur-sm">
                <div className="relative aspect-[4/3.6] overflow-hidden">
                  <picture>
                    <source srcSet="/portrait.webp" type="image/webp" />
                    <img
                      src="/portrait.jpg"
                      alt={`${PROFILE.name}, ${YDOCTOR.role} of ${YDOCTOR.name}`}
                      width="640"
                      height="800"
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover object-[50%_18%]"
                    />
                  </picture>
                  <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#070b16] via-[#070b16]/25 to-transparent" />
                  <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-black/45 px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-md">
                    <BadgeCheck size={13} style={{ color: "#5eead4" }} aria-hidden /> {YDOCTOR.role}
                  </span>
                  <figcaption className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                    <p className="font-display text-2xl font-semibold leading-tight">{PROFILE.name}</p>
                    <p className="mt-1 text-sm font-medium text-[#5eead4]">
                      {YDOCTOR.role}, {YDOCTOR.name}
                    </p>
                  </figcaption>
                </div>
                <blockquote className="relative border-t border-white/10 p-5 sm:p-6">
                  <Quote size={22} className="absolute right-5 top-5 text-white/10" aria-hidden />
                  <p className="pr-6 text-[0.95rem] leading-relaxed text-white/75">
                    &ldquo;A five-minute consultation shouldn&apos;t cost a patient half a day. Ydoctors is how I&apos;m
                    fixing that.&rdquo;
                  </p>
                  <p className="mt-4 text-xs leading-relaxed text-white/45">
                    From the first question in {YDOCTOR.ideaDate} to a live product in four months: product, design and
                    engineering, end to end.
                  </p>
                </blockquote>
              </div>
            </figure>
          </div>

          {/* key facts */}
          <dl className="relative grid grid-cols-2 border-t border-white/10 bg-white/[0.02] sm:grid-cols-4">
            {BRAND_FACTS.map(({ k, v, live }, i) => (
              <div
                key={k}
                className={`px-6 py-5 sm:px-8 sm:py-6 ${i % 2 ? "border-l border-white/10" : ""} ${i > 1 ? "border-t border-white/10 sm:border-t-0" : ""} ${i === 2 ? "sm:border-l" : ""}`}
              >
                <dt className="font-mono text-[0.66rem] uppercase tracking-[0.2em] text-white/40">{k}</dt>
                <dd className="mt-1.5 flex items-center gap-2 font-display text-lg font-semibold sm:text-xl">
                  {live && <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.9)]" />}
                  {v}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </Reveal>
    </div>
  );
}

/* ---------- 5a. journey ---------- */

function Journey() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.8", "end 0.6"] });
  const line = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <div className="mt-20 sm:mt-28">
      <Reveal>
        <p className="eyebrow">the journey so far</p>
      </Reveal>
      <h3 className="mt-3 max-w-3xl text-3xl font-semibold leading-[1.1] tracking-[-0.03em] text-ink sm:text-4xl">
        <RiseWords text="From a question" /> <RiseWords text="to a live product." delay={0.12} className="serif-accent text-[1.12em]" />
      </h3>

      <ol ref={ref} className="relative mt-10 space-y-8 pl-10 sm:pl-14">
        <span aria-hidden className="absolute bottom-2 left-[15px] top-2 w-px bg-line sm:left-[23px]" />
        <motion.span
          aria-hidden
          style={{ scaleY: line }}
          className="absolute bottom-2 left-[15px] top-2 w-px origin-top bg-gradient-to-b from-[#2dd4bf] via-brand-blue to-brand-violet sm:left-[23px]"
        />
        {JOURNEY.map((step, i) => {
          const next = step.state === "next";
          return (
            <Reveal as="li" key={step.title} delay={i * 0.05} className="relative">
              <span
                aria-hidden
                className={`absolute -left-10 top-1 flex h-8 w-8 items-center justify-center rounded-full border-2 sm:-left-14 sm:h-12 sm:w-12 ${
                  next ? "border-dashed border-brand-violet bg-bg text-brand-violet" : "border-transparent bg-gradient-to-br from-[#2dd4bf] to-brand-blue text-white"
                }`}
              >
                {next ? <Smartphone size={16} /> : <CheckCircle2 size={16} />}
              </span>
              <div className={`card p-5 sm:p-6 ${next ? "border-dashed" : ""}`}>
                <p className={`font-mono text-xs uppercase tracking-wider ${next ? "text-brand-violet" : "text-subtle"}`}>{step.date}</p>
                <p className="mt-1.5 font-display text-xl font-semibold text-ink">{step.title}</p>
                <p className="mt-2 max-w-2xl text-[0.95rem] leading-relaxed text-muted">{step.text}</p>
              </div>
            </Reveal>
          );
        })}
      </ol>
    </div>
  );
}

/* ---------- 5b. how it works (live queue preview) ---------- */

const QUEUE_START = 12;
const YOUR_TOKEN = 17;
const MIN_PER_PATIENT = 6;

function QueuePhone() {
  const ref = useRef(null);
  const { step } = useActiveStep(YOUR_TOKEN - QUEUE_START + 1, ref, 1700);
  const serving = QUEUE_START + step;
  const ahead = YOUR_TOKEN - serving;
  const yourTurn = ahead === 0;

  return (
    <div ref={ref} className="mx-auto w-full max-w-[300px]">
      <div className="rounded-[2.5rem] border border-line-strong bg-surface p-3 shadow-[var(--shadow-card-hover)]">
        <div className="overflow-hidden rounded-[2rem] bg-[#070b16] p-5 text-white">
          <div className="mx-auto mb-5 h-1.5 w-16 rounded-full bg-white/15" aria-hidden />
          <p className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-white/50">Your doctor · General physician</p>
          <p className="mt-1 text-sm text-white/70">Today · Evening OPD</p>

          <div className="mt-5 rounded-2xl bg-white/[0.06] p-4 text-center">
            <p className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-white/50">Now serving</p>
            <motion.p
              key={serving}
              initial={{ y: 12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="font-display text-6xl font-semibold tabular-nums"
              aria-live="polite"
            >
              {String(serving).padStart(2, "0")}
            </motion.p>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white/[0.06] p-3">
              <p className="font-mono text-[0.6rem] uppercase tracking-wider text-white/50">Your token</p>
              <p className="font-display text-2xl font-semibold text-[#5eead4]">{YOUR_TOKEN}</p>
            </div>
            <div className="rounded-2xl bg-white/[0.06] p-3">
              <p className="font-mono text-[0.6rem] uppercase tracking-wider text-white/50">Est. wait</p>
              <p className="font-display text-2xl font-semibold tabular-nums">{yourTurn ? "0" : ahead * MIN_PER_PATIENT}<span className="text-sm text-white/60"> min</span></p>
            </div>
          </div>

          <div className="mt-4 flex gap-1" aria-hidden>
            {Array.from({ length: YOUR_TOKEN - QUEUE_START + 1 }, (_, i) => (
              <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${i <= step ? "bg-[#5eead4]" : "bg-white/15"}`} />
            ))}
          </div>

          <div className={`mt-4 flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm transition-colors duration-500 ${yourTurn ? "bg-[#5eead4] text-[#070b16]" : "bg-white/[0.06] text-white/70"}`}>
            <BellRing size={15} aria-hidden />
            {yourTurn ? "It's your turn — please go in." : ahead <= 2 ? "Leave now — you're almost up." : `${ahead} patients ahead of you`}
          </div>
        </div>
      </div>
      <p className="mt-3 text-center font-mono text-[0.68rem] text-subtle">Preview · live token tracking arrives with the app</p>
    </div>
  );
}

function HowItWorks() {
  const cols = [
    { title: "For patients", icon: User, items: SOLUTION.patient, tone: "#14b8a6" },
    { title: "For doctors & clinics", icon: Hospital, items: SOLUTION.doctor, tone: "var(--brand-blue)" },
  ];
  return (
    <div className="mt-20 sm:mt-28">
      <Reveal>
        <p className="eyebrow">how {YDOCTOR.name} fixes it</p>
      </Reveal>
      <h3 className="mt-3 max-w-3xl text-3xl font-semibold leading-[1.1] tracking-[-0.03em] text-ink sm:text-4xl">
        <RiseWords text="Wait at home," /> <RiseWords text="not in the hallway." delay={0.12} className="serif-accent text-[1.12em]" />
      </h3>

      <div className="mt-10 grid items-center gap-10 lg:grid-cols-[1fr_auto_1fr]">
        {cols.map(({ title, icon: Icon, items, tone }, i) => (
          <Reveal key={title} delay={i * 0.1} className={`card p-6 sm:p-7 ${i === 1 ? "lg:order-3" : ""}`}>
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl" style={{ background: `color-mix(in srgb, ${tone} 14%, transparent)`, color: tone }}>
                <Icon size={19} aria-hidden />
              </span>
              <h4 className="font-display text-lg font-semibold text-ink">{title}</h4>
            </div>
            <ul className="mt-5 space-y-3.5">
              {items.map((it) => (
                <li key={it} className="flex gap-3 text-[0.95rem] leading-relaxed text-muted">
                  <CheckCircle2 size={18} className="mt-0.5 shrink-0" style={{ color: tone }} aria-hidden />
                  {it}
                </li>
              ))}
            </ul>
          </Reveal>
        ))}
        <Reveal delay={0.05} className="lg:order-2">
          <QueuePhone />
        </Reveal>
      </div>
    </div>
  );
}

/* ---------- 5c. call to action ---------- */

function WhatsNext() {
  const scrollTo = useScrollTo();
  return (
    <Reveal className="card mt-20 flex flex-col items-start gap-6 p-6 sm:mt-28 sm:flex-row sm:items-center sm:justify-between sm:p-8">
      <div className="flex items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-violet/10 text-brand-violet">
          <Smartphone size={22} aria-hidden />
        </span>
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-brand-violet">What&apos;s next</p>
          <p className="mt-1 font-display text-xl font-semibold text-ink">{YDOCTOR.appStatus}</p>
          <p className="mt-1 max-w-lg text-sm leading-relaxed text-muted">
            Live token tracking and appointment reminders in your pocket. Building in public. Want to follow along or
            partner with us?
          </p>
        </div>
      </div>
      <div className="flex w-full flex-wrap gap-3 sm:w-auto">
        <a href={YDOCTOR.url} target="_blank" rel="noopener noreferrer" className="btn btn-primary flex-1 sm:flex-none">
          <CalendarCheck size={16} aria-hidden /> Book on {YDOCTOR.name}
        </a>
        <a
          href="#contact"
          onClick={(e) => {
            e.preventDefault();
            scrollTo("#contact", { offset: -72 });
          }}
          className="btn btn-ghost flex-1 sm:flex-none"
        >
          <Clock size={16} aria-hidden /> Get in touch
        </a>
      </div>
    </Reveal>
  );
}

export default function Founder() {
  const reduce = useReducedMotion();
  return (
    <section id="founder" aria-label={`Founder of ${YDOCTOR.name}`} className="section !pt-6">
      <div className="container-x">
        {reduce ? <ColdOpenStatic /> : <ColdOpen />}
        <Numbers />
        <TwoSides />
        <BrandReveal />
        <Journey />
        <HowItWorks />
        <WhatsNext />
      </div>
    </section>
  );
}
