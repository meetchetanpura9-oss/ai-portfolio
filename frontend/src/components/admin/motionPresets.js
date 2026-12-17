/** Non-component motion helpers shared by the admin console (kept apart for fast refresh). */
import { useCallback } from "react";
import { easePremium } from "../../lib/motionVariants";

export const EASE = easePremium;

export const staggerParent = { hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } } };
export const staggerItem = {
  hidden: { opacity: 0, y: 18, scale: 0.98 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.6, ease: EASE } },
};

/** Mouse-follow spotlight: sets --mx / --my on the element for the `.ac-card` glow. */
export function useSpotlight() {
  return useCallback((e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
  }, []);
}
