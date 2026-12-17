import { useEffect } from "react";

/** Client-side navigation (App listens to pushState). */
export function navigate(href) {
  window.history.pushState(null, "", href);
  window.scrollTo(0, 0);
}

const RETURN_KEY = "portfolio:return-to";

/** Call before leaving the home page for a project page, so coming back lands on that section. */
export function rememberReturnSection(id) {
  try {
    sessionStorage.setItem(RETURN_KEY, id);
  } catch {
    /* storage blocked: the visitor just lands at the top */
  }
}

/** Reads and clears the section to return to (null when there is none). */
export function takeReturnSection() {
  try {
    const id = sessionStorage.getItem(RETURN_KEY);
    sessionStorage.removeItem(RETURN_KEY);
    return id;
  } catch {
    return null;
  }
}

/** Sets <title> and the meta description while a page is shown. */
export function usePageMeta(title, description) {
  useEffect(() => {
    if (!title) return undefined;
    const previousTitle = document.title;
    const meta = document.querySelector('meta[name="description"]');
    const previousDescription = meta?.getAttribute("content");
    document.title = title;
    if (meta && description) meta.setAttribute("content", description);
    return () => {
      document.title = previousTitle;
      if (meta && previousDescription != null) meta.setAttribute("content", previousDescription);
    };
  }, [title, description]);
}
