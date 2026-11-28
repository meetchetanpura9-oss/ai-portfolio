import { describe, expect, it } from "vitest";
import {
  activityFeed,
  attentionItems,
  firstName,
  greeting,
  heroPhrases,
  newsletterHealth,
  relativeTime,
  resample,
  smoothPath,
  topWithOther,
  trafficWindow,
} from "../model";

const day = (n, visitors) => ({ date: `2026-11-${String(n).padStart(2, "0")}`, views: visitors * 2, visitors });

describe("command center model", () => {
  it("greets by time of day and first name", () => {
    expect(greeting(new Date(2026, 10, 28, 9))).toBe("Good morning,");
    expect(greeting(new Date(2026, 10, 28, 15))).toBe("Good afternoon,");
    expect(greeting(new Date(2026, 10, 28, 20))).toBe("Good evening,");
    expect(greeting(new Date(2026, 10, 28, 2))).toBe("Working late,");
    expect(firstName("Meet Chetanpura")).toBe("Meet");
    expect(firstName("")).toBe("there");
  });

  it("builds hero phrases only from non-zero counts, with correct plurals", () => {
    expect(heroPhrases({ newInquiries: 1, scheduled: 2, activeSubscribers: 0, visitorsToday: 0 })).toEqual(["1 new inquiry", "2 campaigns scheduled"]);
    expect(heroPhrases({ newInquiries: 0, scheduled: 0, activeSubscribers: 0, visitorsToday: 0 })).toEqual(["a quiet day so far"]);
  });

  it("scores newsletter health only once Resend has reported deliveries", () => {
    expect(newsletterHealth({ events_recorded: false })).toBeNull();
    expect(newsletterHealth({ events_recorded: true, delivery_rate: null })).toBeNull();
    // 40% × 98 + 30% × (100 − 1×20) + 30% × min(100, 45×2) = 39.2 + 24 + 27 = 90.2
    expect(newsletterHealth({ events_recorded: true, delivery_rate: 98, bounce_rate: 1, open_rate: 45 })).toEqual({ score: 90, grade: "A" });
    // without open data the remaining weights are renormalised: (0.4 × 90 + 0.3 × 40) / 0.7 ≈ 69
    expect(newsletterHealth({ events_recorded: true, delivery_rate: 90, bounce_rate: 3, open_rate: null })).toEqual({ score: 69, grade: "D" });
  });

  it("compares a traffic window with the one before it when the data covers it", () => {
    const daily = [...Array.from({ length: 7 }, (_, i) => day(i + 1, 10)), ...Array.from({ length: 7 }, (_, i) => day(i + 8, 15))];
    const week = trafficWindow(daily, 7);
    expect(week.visitors).toBe(105);
    expect(week.change).toBe(50);
    expect(week.current).toHaveLength(7);
    const fortnight = trafficWindow(daily, 14);
    expect(fortnight.previous).toBeNull();
    expect(fortnight.change).toBeNull();
  });

  it("groups the long tail of countries as Other", () => {
    const rows = ["A", "B", "C", "D", "E", "F"].map((label, i) => ({ label, count: 10 - i }));
    const out = topWithOther(rows, 4);
    expect(out.map((r) => r.label)).toEqual(["A", "B", "C", "D", "Other"]);
    expect(out[4].count).toBe(6 + 5);
  });

  it("lists only real attention items", () => {
    expect(attentionItems({ newInquiries: 0, contacts: [], overview: null, security: null })).toEqual([]);
    const items = attentionItems({
      newInquiries: 3,
      contacts: [{ notification_status: "failed" }],
      overview: { campaigns: { draft: 0 }, integration: { pending_sync: 0, webhook_configured: false }, recent_campaigns: [] },
      security: { enrollment_open: false, totp_enabled: true },
    });
    expect(items.map((i) => i.id)).toEqual(["new", "failed", "webhook"]);
  });

  it("merges activity newest first without exposing email addresses", () => {
    const feed = activityFeed({
      contacts: [{ full_name: "Asha Client", created_at: "2026-11-02T10:00:00Z" }],
      overview: {
        recent_subscribers: [{ email: "x@example.org", activity: "confirmed", at: "2026-11-03T10:00:00Z" }],
        recent_events: [{ event_type: "opened", campaign: "November", email: "y@example.org", occurred_at: "2026-11-01T10:00:00Z" }],
      },
    });
    expect(feed.map((f) => f.text)).toEqual(["Subscriber confirmed", "Asha sent an inquiry", "Opened · November"]);
    expect(JSON.stringify(feed)).not.toMatch(/@example\.org/);
  });

  it("formats relative times", () => {
    const now = new Date("2026-11-28T12:00:00Z");
    expect(relativeTime("2026-11-28T11:59:30Z", now)).toBe("just now");
    expect(relativeTime("2026-11-28T11:48:00Z", now)).toBe("12 min ago");
    expect(relativeTime("2026-11-28T09:00:00Z", now)).toBe("3 h ago");
    expect(relativeTime("2026-11-27T10:00:00Z", now)).toBe("yesterday");
    expect(relativeTime(null, now)).toBe("");
  });

  it("produces morphable paths: same command count for any input length", () => {
    const count = (d) => (d.match(/C/g) || []).length;
    const a = smoothPath(resample([1, 5, 3], 24).map((v, i) => [i, v]));
    const b = smoothPath(resample([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14], 24).map((v, i) => [i, v]));
    expect(count(a)).toBe(23);
    expect(count(b)).toBe(23);
  });
});
