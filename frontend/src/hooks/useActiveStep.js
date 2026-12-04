import { useEffect, useState } from "react";
import { useInView, useReducedMotion } from "framer-motion";

/**
 * Cycles an index 0 → count-1 while `ref` is on screen, so workflow diagrams can
 * "trace" one step at a time. Stays at 0 off-screen and for reduced motion.
 */
export default function useActiveStep(count, ref, interval = 1300) {
  const inView = useInView(ref, { margin: "-10% 0px" });
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const running = inView && !reduce && count > 1;

  useEffect(() => {
    if (!running) return undefined;
    const timer = window.setInterval(() => setStep((s) => (s + 1) % count), interval);
    return () => window.clearInterval(timer);
  }, [running, count, interval]);

  return { step, running };
}
