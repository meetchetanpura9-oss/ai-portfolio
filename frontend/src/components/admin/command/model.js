/**
 * Pure helpers for the Command Center. Everything here turns live API responses into
 * display values; nothing is invented. Missing data comes back as null so the UI can say
 * "not reported yet" instead of showing a made-up zero.
 */

export function greeting(date = new Date()) {
  const h = date.getHours();
  if (h < 5) return "Working late,";
  if (h < 12) return "Good morning,";
  if (h < 17) return "Good afternoon,";
  return "Good evening,";
}

export const firstName = (name) => (name || "").trim().split(/\s+/)[0] || "there";

export function isSameDay(iso, now = new Date()) {
  if (!iso) return false;
  const d = new Date(iso);
  return !Number.isNaN(d.getTime()) && d.toDateString() === now.toDateString();
}

export function relativeTime(iso, now = new Date()) {
  if (!iso) return "";
  const then = new Date(iso);
  if (Number.isNaN(then.getTime())) return "";
  const s = Math.round((now - then) / 1000);
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  if (d === 1) return "yesterday";
  if (d < 7) return `${d} days ago`;
  return then.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

const plural = (n, one, many) => `${n.toLocaleString()} ${n === 1 ? one : many}`;

/** Phrases for the hero's rolling serif line, from real counts only. */
export function heroPhrases({ newInquiries, scheduled, activeSubscribers, visitorsToday }) {
  const out = [];
  if (newInquiries > 0) out.push(plural(newInquiries, "new inquiry", "new inquiries"));
  if (scheduled > 0) out.push(plural(scheduled, "campaign scheduled", "campaigns scheduled"));
  if (visitorsToday > 0) out.push(plural(visitorsToday, "visitor today", "visitors today"));
  if (activeSubscribers > 0) out.push(plural(activeSubscribers, "active subscriber", "active subscribers"));
  return out.length ? out : ["a quiet day so far"];
}

/* ---------- newsletter health ---------- */

export const grade = (score) => (score >= 90 ? "A" : score >= 80 ? "B" : score >= 70 ? "C" : score >= 60 ? "D" : "F");
export const GRADE_WORDS = { A: "excellent", B: "healthy", C: "fair", D: "needs attention", F: "at risk" };

/**
 * One 0–100 score from the rates Resend reported: delivery (40%), bounce (30%, every 1%
 * bounced costs 20 points) and opens (30%, a 50% open rate counts as full marks).
 * Returns null until Resend has reported delivery events.
 */
export function newsletterHealth(email) {
  if (!email?.events_recorded || email.delivery_rate == null) return null;
  const parts = [[email.delivery_rate, 0.4]];
  if (email.bounce_rate != null) parts.push([Math.max(0, 100 - email.bounce_rate * 20), 0.3]);
  if (email.open_rate != null) parts.push([Math.min(100, email.open_rate * 2), 0.3]);
  const weight = parts.reduce((s, [, w]) => s + w, 0);
  const score = Math.round(parts.reduce((s, [v, w]) => s + v * w, 0) / weight);
  return { score, grade: grade(score) };
}

/* ---------- traffic ---------- */

/** Last `days` entries of the daily series plus the period before it, when the data covers it. */
export function trafficWindow(daily = [], days = 7) {
  const current = daily.slice(-days);
  const previous = daily.length >= days * 2 ? daily.slice(-days * 2, -days) : null;
  const sum = (rows, key) => rows.reduce((s, r) => s + (r[key] || 0), 0);
  const visitors = sum(current, "visitors");
  const prevVisitors = previous ? sum(previous, "visitors") : null;
  const change = prevVisitors ? Math.round((visitors / prevVisitors - 1) * 100) : null;
  return { current, previous, visitors, views: sum(current, "views"), change };
}

export function topWithOther(rows = [], n = 4) {
  const sorted = [...rows].sort((a, b) => b.count - a.count);
  const top = sorted.slice(0, n);
  const rest = sorted.slice(n).reduce((s, r) => s + r.count, 0);
  return rest > 0 ? [...top, { label: "Other", count: rest }] : top;
}

/* ---------- attention list & activity ---------- */

export function attentionItems({ newInquiries = 0, contacts = [], overview, security, now = new Date() }) {
  const items = [];
  if (newInquiries > 0) {
    items.push({ id: "new", tone: "blue", title: `Reply to ${plural(newInquiries, "new inquiry", "new inquiries")}`, detail: "Inquiry queue", target: "submissions" });
  }
  const failed = contacts.filter((c) => c.notification_status === "failed").length;
  if (failed > 0) {
    items.push({ id: "failed", tone: "rose", title: `${plural(failed, "inquiry alert", "inquiry alerts")} failed to send`, detail: "Check email delivery settings", target: "submissions" });
  }
  for (const c of overview?.recent_campaigns || []) {
    if (c.status === "scheduled" && c.scheduled_at) {
      const at = new Date(c.scheduled_at);
      const when = isSameDay(c.scheduled_at, now)
        ? `today · ${at.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}`
        : at.toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
      items.push({ id: `sched-${c.id}`, tone: "violet", title: c.title, detail: `Scheduled send · ${when}`, target: "campaigns" });
    }
  }
  const drafts = overview?.campaigns?.draft || 0;
  if (drafts > 0) items.push({ id: "drafts", tone: "gray", title: `${plural(drafts, "newsletter draft", "newsletter drafts")} in progress`, detail: "Campaigns", target: "campaigns" });
  const pending = overview?.integration?.pending_sync || 0;
  if (pending > 0) items.push({ id: "sync", tone: "amber", title: `${plural(pending, "subscriber", "subscribers")} waiting to sync`, detail: "Resend contacts", target: "subscribers" });
  if (overview?.integration && !overview.integration.webhook_configured) {
    items.push({ id: "webhook", tone: "amber", title: "Resend webhook not set up", detail: "Opens and clicks are not tracked", target: "settings" });
  }
  if (security?.enrollment_open) {
    items.push({ id: "enroll", tone: "rose", title: "Device enrollment code is still active", detail: "Clear ADMIN_ENROLLMENT_CODE once your devices are trusted", target: "security" });
  }
  if (security && !security.totp_enabled) {
    items.push({ id: "totp", tone: "amber", title: "Two-factor sign-in is off", detail: "Security", target: "security" });
  }
  return items;
}

const SUBSCRIBER_ACTIVITY = {
  signed_up: "New newsletter sign-up",
  confirmed: "Subscriber confirmed",
  unsubscribed: "Subscriber left the list",
  suppressed: "Address suppressed by Resend",
};
const EVENT_WORDS = { sent: "Sent", delivered: "Delivered", opened: "Opened", clicked: "Clicked", bounced: "Bounced", complained: "Marked as spam" };

/** Newest activity across inquiries, subscribers and email events. Never shows email addresses. */
export function activityFeed({ contacts = [], overview, limit = 10 }) {
  const rows = [
    ...contacts.map((c) => ({ kind: "inquiry", text: `${firstName(c.full_name)} sent an inquiry`, at: c.created_at })),
    ...(overview?.recent_subscribers || []).map((s) => ({ kind: "subscriber", text: SUBSCRIBER_ACTIVITY[s.activity] || "Subscriber update", at: s.at })),
    ...(overview?.recent_events || []).map((e) => ({ kind: "email", text: `${EVENT_WORDS[e.event_type] || e.event_type}${e.campaign ? ` · ${e.campaign}` : ""}`, at: e.occurred_at })),
  ];
  return rows
    .filter((r) => r.at)
    .sort((a, b) => new Date(b.at) - new Date(a.at))
    .slice(0, limit);
}

/* ---------- chart geometry ---------- */

export function resample(values, n) {
  if (!values.length) return Array(n).fill(0);
  if (values.length === 1) return Array(n).fill(values[0]);
  return Array.from({ length: n }, (_, i) => {
    const t = (i / (n - 1)) * (values.length - 1);
    const lo = Math.floor(t);
    const hi = Math.min(values.length - 1, lo + 1);
    return values[lo] + (values[hi] - values[lo]) * (t - lo);
  });
}

export function toPoints(values, width, height, max, padTop = 12, padBottom = 12) {
  const top = max > 0 ? max : 1;
  return values.map((v, i) => [(i / Math.max(1, values.length - 1)) * width, height - padBottom - (v / top) * (height - padTop - padBottom)]);
}

/** Smooth Catmull-Rom curve through the points (same command count for equal-length inputs, so it can morph). */
export function smoothPath(points) {
  if (!points.length) return "";
  const f = (n) => n.toFixed(1);
  let d = `M${f(points[0][0])},${f(points[0][1])}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] || points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;
    d += ` C${f(p1[0] + (p2[0] - p0[0]) / 6)},${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)},${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])},${f(p2[1])}`;
  }
  return d;
}

export const shortNumber = (n) => (n >= 10000 ? `${Math.round(n / 1000)}k` : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(Math.round(n)));
