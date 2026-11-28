/**
 * Motion primitives for the admin console, built on the portfolio's easing and
 * editorial text effects. Every one renders final content for screen readers and
 * respects reduced motion (framer-motion's MotionConfig + useReducedMotion).
 */
import { useEffect, useRef } from "react";
import { animate, motion, useReducedMotion } from "framer-motion";
import { EASE, staggerParent } from "./motionPresets";

/** Entrance for a whole section when the admin switches pages. Entry-only, so navigation never waits on an exit. */
export function SectionTransition({ id, children, className = "" }) {
  return (
    <motion.div
      key={id}
      initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.55, ease: EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Grid / list whose `staggerItem` children rise in one after another. */
export function Stagger({ as = "div", className = "", children, ...rest }) {
  const Comp = motion[as] ?? motion.div;
  return (
    <Comp variants={staggerParent} initial="hidden" animate="show" className={className} {...rest}>
      {children}
    </Comp>
  );
}

/**
 * Headline whose words rise from behind a mask; the last word takes the portfolio's
 * serif-italic accent. The accessible name is the plain text.
 */
export function RevealHeading({ text = "", as: Tag = "h1", className = "", accent = true }) {
  const reduce = useReducedMotion();
  const words = text.split(" ").filter(Boolean);
  return (
    <Tag className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {words.map((word, i) => {
          const isAccent = accent && words.length > 1 && i === words.length - 1;
          return (
            <span key={`${text}-${i}`} className="inline-block overflow-hidden pb-[0.12em] align-bottom">
              <motion.span
                className={`inline-block ${isAccent ? "serif-accent pr-[0.06em] text-[1.08em]" : ""}`}
                initial={reduce ? false : { y: "110%", rotate: 4 }}
                animate={{ y: 0, rotate: 0 }}
                transition={{ duration: 0.75, delay: 0.04 + i * 0.07, ease: EASE }}
              >
                {word}
              </motion.span>
              {i < words.length - 1 && " "}
            </span>
          );
        })}
      </span>
    </Tag>
  );
}

/**
 * Counts a number up from zero when it first appears or changes. Accepts plain formatted
 * numbers ("1,204", "42.5%"); anything else ("—", dates) is shown as is. React always renders the
 * final text, the animation only rewrites it in between.
 */
export function CountUp({ value, className = "" }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const text = value == null ? "" : String(value);
  const match = text.match(/^([^\d\s]{0,2})([\d,]+(?:\.\d+)?)(%?)$/);

  useEffect(() => {
    const el = ref.current;
    if (!el || !match || reduce) return undefined;
    const [, prefix, num, suffix] = match;
    const target = Number(num.replace(/,/g, ""));
    if (!Number.isFinite(target) || target === 0) return undefined;
    const decimals = (num.split(".")[1] || "").length;
    const controls = animate(0, target, {
      duration: Math.min(1.4, 0.6 + Math.log10(target + 1) * 0.25),
      ease: EASE,
      onUpdate: (v) => {
        el.textContent = `${prefix}${v.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`;
      },
      onComplete: () => {
        el.textContent = text;
      },
    });
    return () => {
      controls.stop();
      el.textContent = text;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, reduce]);

  return (
    <span ref={ref} className={className}>
      {text}
    </span>
  );
}
