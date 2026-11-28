import "@testing-library/jest-dom/vitest";
import { afterEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";

// Safety net: a component test must never reach a real server. The API modules are
// mocked in each test; anything that slips through fails loudly here.
const blocked = (what) => () => {
  throw new Error(`Network access is blocked in tests (${what}). Mock the API module instead.`);
};
globalThis.fetch = vi.fn(blocked("fetch"));
globalThis.XMLHttpRequest = vi.fn(blocked("XMLHttpRequest"));

window.scrollTo = vi.fn();
// Tests run with reduced motion, so animated components (count-ups, reveals) render their final state.
window.matchMedia =
  window.matchMedia ||
  ((query) => ({ matches: /prefers-reduced-motion/.test(query), media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));

// jsdom has no IntersectionObserver; scroll-reveal animations treat every element as on screen.
globalThis.IntersectionObserver ??= class {
  constructor(callback) {
    this.callback = callback;
  }
  observe(target) {
    this.callback([{ target, isIntersecting: true, intersectionRatio: 1 }], this);
  }
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
};

afterEach(() => {
  cleanup();
  localStorage.clear();
  window.history.replaceState(null, "", "/admin");
});
