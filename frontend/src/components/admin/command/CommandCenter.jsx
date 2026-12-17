/**
 * Command Center — the admin's landing page.
 *
 * Layout and motion follow the public portfolio (letter-by-letter greeting, rolling serif
 * line, architecture-style pipeline, marquee, arched sections, rising section titles,
 * scroll-lit closing line). The content is the admin's own: every number is read live
 * from the backend, and anything not reported yet is shown as such, never as a fake zero.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Download,
  Eye,
  Inbox,
  MailOpen,
  PenLine,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
} from "lucide-react";
import { api } from "../../../lib/api";
import { adminDownload, adminError, adminGet, adminPatch } from "../../../lib/adminApi";
import { getAdminName } from "../../../lib/adminSession";
import { easePremium as EASE } from "../../../lib/motionVariants";
import { useToast } from "../../../hooks/useToast";
import { ArchSection, ScrollLitText, SplitChars } from "../../ui/TextEffects";
import Reveal from "../../ui/Reveal";
import { CountUp } from "../motion";
import { formatDate, formatMetric } from "../helpers";
import { StatusBadge } from "../ui";
import PipelineDiagram from "./PipelineDiagram";
import InquiryDrawer, { InquiryStatus } from "./InquiryDrawer";
import { CardCaption, HealthGrade, LegendDot, RotatingWord, SectionIntro, SegmentDonut, Sparkline, TrafficChart } from "./widgets";
import {
  activityFeed,
  attentionItems,
  firstName,
  greeting,
  heroPhrases,
  newsletterHealth,
  relativeTime,
  shortNumber,
  topWithOther,
  trafficWindow,
} from "./model";

const RANGES = [
  { days: 7, label: "7 days" },
  { days: 14, label: "14 days" },
];
const TONE_DOT = {
  blue: "bg-brand-blue",
  violet: "bg-brand-violet",
  amber: "bg-brand-amber",
  rose: "bg-brand-rose",
  gray: "bg-subtle",
};
const FEED_ICON = { inquiry: Inbox, subscriber: UserPlus, email: Send };
const value = (result) => (result.status === "fulfilled" ? result.value : null);

function useCommandData() {
  const { toast } = useToast();
  const [state, setState] = useState({ loading: true, failed: false });

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true }));
    const results = await Promise.allSettled([
      adminGet("/admin/contacts", { limit: 6 }),
      adminGet("/admin/contacts", { limit: 1, status_filter: "new" }),
      adminGet("/analytics/summary"),
      adminGet("/admin/newsletter/overview", { days: 30 }),
      adminGet("/auth/devices"),
      api.get("/health").then((r) => r.data),
    ]);
    const [contacts, newOnes, analytics, overview, security, health] = results.map(value);
    const failed = results.slice(0, 4).every((r) => r.status === "rejected");
    if (failed) toast(adminError(results[0].reason, "The Command Center could not be loaded."), "error");
    setState({
      loading: false,
      failed,
      contacts: contacts?.contacts || [],
      totalContacts: contacts?.total ?? null,
      newInquiries: newOnes?.total ?? null,
      analytics,
      overview,
      security,
      health,
    });
  }, [toast]);

  useEffect(() => {
    const timer = setTimeout(load, 0);
    return () => clearTimeout(timer);
  }, [load]);

  return [state, load, setState];
}

function KpiTile({ index, label, value: shown, delta, deltaUp, icon: Icon, tone, note, spark, onView }) {
  return (
    <motion.article
      data-kpi
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, delay: index * 0.08, ease: EASE }}
      className="card card-interactive flex flex-col overflow-hidden"
    >
      <div className="flex justify-between gap-3 px-5 pt-5">
        <div className="min-w-0">
          <h3 className="font-mono text-[0.65rem] font-normal uppercase tracking-[0.18em] text-subtle">{label}</h3>
          <div className="mt-2.5 flex flex-wrap items-baseline gap-2.5">
            <CountUp value={shown} className="font-display text-[32px] font-bold leading-none tracking-[-0.03em] text-ink tabular-nums" />
            {delta && (
              <span className={`inline-flex h-[22px] items-center rounded-full px-2.5 text-[11px] font-semibold ${deltaUp ? "bg-brand-emerald/10 text-brand-emerald" : "bg-brand-rose/10 text-brand-rose"}`}>{delta}</span>
            )}
          </div>
        </div>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ color: tone, background: `color-mix(in srgb, ${tone} 14%, transparent)` }}>
          <Icon size={19} aria-hidden />
        </span>
      </div>
      <div className="mt-3.5">
        <Sparkline values={spark} tone={tone} />
      </div>
      <div className="mt-auto flex items-center justify-between border-t border-line px-5">
        <span className="serif-accent truncate text-sm !text-subtle">{note}</span>
        <button type="button" onClick={onView} className="group inline-flex min-h-[44px] items-center gap-1.5 text-[12.5px] font-semibold text-brand-blue">
          View <ArrowRight size={14} aria-hidden className="transition-transform duration-300 group-hover:translate-x-1" />
        </button>
      </div>
    </motion.article>
  );
}

function Unavailable({ children }) {
  return <p className="px-6 py-12 text-center font-mono text-xs text-subtle">{children}</p>;
}

export default function CommandCenter({ onNavigate }) {
  const { toast } = useToast();
  const [data, reload, setData] = useCommandData();
  const [range, setRange] = useState(7);
  const [openId, setOpenId] = useState(null);
  const [savingStatus, setSavingStatus] = useState(false);

  const { loading, failed, contacts = [], analytics, overview, security, health } = data;
  const daily = useMemo(() => analytics?.daily || [], [analytics]);
  const visitorsToday = daily.length ? daily[daily.length - 1].visitors : null;
  const traffic = useMemo(() => trafficWindow(daily, range), [daily, range]);
  const healthScore = newsletterHealth(overview?.email);
  const scheduled = overview?.campaigns?.scheduled || 0;
  const phrases = heroPhrases({
    newInquiries: data.newInquiries || 0,
    scheduled,
    activeSubscribers: overview?.subscribers?.active || 0,
    visitorsToday: visitorsToday || 0,
  });
  const attention = attentionItems({ newInquiries: data.newInquiries || 0, contacts, overview, security });
  const feed = activityFeed({ contacts, overview });
  const countries = topWithOther(analytics?.countries || []);
  const openInquiry = contacts.find((c) => c.id === openId) || null;
  const name = firstName(getAdminName());

  const changeStatus = useCallback(
    async (id, status) => {
      setSavingStatus(true);
      try {
        await adminPatch(`/admin/contacts/${id}`, { status });
        setData((s) => {
          const before = s.contacts.find((c) => c.id === id)?.status;
          const delta = (before === "new" ? -1 : 0) + (status === "new" ? 1 : 0);
          return {
            ...s,
            contacts: s.contacts.map((c) => (c.id === id ? { ...c, status } : c)),
            newInquiries: s.newInquiries == null ? s.newInquiries : Math.max(0, s.newInquiries + delta),
          };
        });
        toast("Inquiry status updated.", "success");
      } catch (err) {
        toast(adminError(err, "The status could not be updated."), "error");
      } finally {
        setSavingStatus(false);
      }
    },
    [setData, toast]
  );

  const exportInquiries = async () => {
    try {
      await adminDownload("/admin/export/csv", undefined, `contact_submissions_${new Date().toISOString().slice(0, 10)}.csv`);
    } catch (err) {
      toast(adminError(err, "The export failed."), "error");
    }
  };

  const fade = (delay) => ({ initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.8, delay, ease: EASE } });
  const afterName = 0.25 + name.length * 0.035;
  const apiOk = health ? health.status === "ok" : loading ? null : false;
  const dbOk = health ? health.database === "connected" : loading ? null : false;
  const allClear = !loading && attention.length === 0;

  return (
    <div className="relative">
      {/* ---------------- hero ---------------- */}
      <section aria-labelledby="cc-hello" className="relative pb-4 pt-2">
        <div className="grid grid-cols-1 items-center gap-12 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <div>
            <motion.div {...fade(0.05)} className="inline-flex items-center gap-2.5 rounded-full border border-line bg-surface/80 px-3.5 py-1.5 shadow-[var(--shadow-card)] backdrop-blur-sm">
              <span className="relative flex h-2 w-2">
                {apiOk && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-emerald opacity-60 motion-reduce:animate-none" />}
                <span className={`relative inline-flex h-2 w-2 rounded-full ${apiOk ? "bg-brand-emerald" : apiOk === false ? "bg-brand-amber" : "bg-subtle"}`} />
              </span>
              <span className="text-xs font-medium text-muted sm:text-[0.8rem]">
                {apiOk == null ? "Checking systems…" : apiOk && dbOk ? "All systems online" : apiOk ? "API online · database unreachable" : "API unreachable"}
              </span>
            </motion.div>

            <motion.p {...fade(0.12)} className="mt-7 text-lg font-medium text-muted">
              {greeting()}
            </motion.p>
            <h1 id="cc-hello" className="mt-1 font-sans text-[clamp(3rem,7vw,5.4rem)] font-bold leading-[0.98] tracking-[-0.045em] text-ink">
              <SplitChars
                text={name}
                delay={0.2}
                stagger={0.035}
                suffix={
                  <motion.span
                    className="inline-block text-brand-violet"
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 420, damping: 14, delay: afterName }}
                  >
                    .
                  </motion.span>
                }
              />
            </h1>
            <motion.div {...fade(afterName + 0.05)} className="mt-4 max-w-xl text-[clamp(1.45rem,3vw,2.3rem)] font-semibold leading-[1.15] tracking-[-0.03em] text-ink">
              {loading ? "Gathering today’s numbers" : "Today you have"}
              {!loading && <RotatingWord words={phrases} />}
            </motion.div>
            <motion.p {...fade(afterName + 0.15)} className="mt-4 max-w-lg text-[0.98rem] leading-relaxed text-muted">
              Inquiries, traffic, subscribers and campaigns from your site, read live from the database.
            </motion.p>
            <motion.div {...fade(afterName + 0.25)} className="mt-7 flex flex-wrap gap-3">
              <button type="button" onClick={() => onNavigate("submissions")} className="pill pill-dark">
                Open inquiries <ArrowRight size={17} aria-hidden />
              </button>
              <button type="button" onClick={() => onNavigate("create-newsletter")} className="pill pill-brand">
                <PenLine size={17} aria-hidden /> Write newsletter
              </button>
            </motion.div>
            <motion.dl {...fade(afterName + 0.35)} className="mt-9 grid grid-cols-3 gap-x-4 border-t border-line pt-6 sm:flex sm:flex-wrap sm:gap-x-10">
              {[
                ["Device lock", security ? (security.device_lock ? "On" : "Off") : "—"],
                ["Two-factor", security ? (security.totp_enabled ? "On" : "Off") : "—"],
                ["Sessions", security ? `${security.session_hours} h` : "—"],
              ].map(([label, shown]) => (
                <div key={label}>
                  <dt className="font-mono text-[0.65rem] uppercase tracking-[0.18em] text-subtle">{label}</dt>
                  <dd className="mt-1.5 text-sm font-medium text-ink">{shown}</dd>
                </div>
              ))}
            </motion.dl>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 1.1, delay: afterName, ease: EASE }}
            className="relative mx-auto w-full max-w-[470px]"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute -inset-8 -z-10 rounded-full opacity-70 blur-3xl"
              style={{ background: "radial-gradient(closest-side, color-mix(in srgb, var(--brand-blue) 20%, transparent), color-mix(in srgb, var(--brand-violet) 10%, transparent) 65%, transparent)" }}
            />
            <figure className="card m-0 overflow-hidden !rounded-2xl">
              <CardCaption title="Live pipeline">
                <LegendDot tone="var(--brand-blue)" label="request" />
                <LegendDot tone="var(--brand-cyan)" label="store" />
                <LegendDot tone="var(--brand-violet)" label="email" />
              </CardCaption>
              <div className="bg-neural-grid px-2 py-4 sm:px-5">
                <PipelineDiagram
                  apiOk={apiOk}
                  dbOk={dbOk}
                  integration={overview?.integration ?? null}
                  visitorsToday={visitorsToday}
                  lastWebhook={relativeTime(overview?.integration?.last_webhook_at)}
                />
              </div>
            </figure>
            <div className="relative mx-auto mt-3 grid w-full grid-cols-2 divide-x divide-line rounded-xl border border-line bg-surface/95 shadow-[var(--shadow-card)] backdrop-blur-md sm:-mt-4 sm:w-[88%]">
              {[
                [Inbox, data.newInquiries, "New inquiries", "var(--brand-blue)"],
                [Users, overview?.subscribers?.active, "Active subscribers", "var(--brand-emerald)"],
              ].map(([Icon, n, label, tone]) => (
                <div key={label} className="flex items-center justify-center gap-2.5 px-3 py-3">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg" style={{ color: tone, background: `color-mix(in srgb, ${tone} 14%, transparent)` }}>
                    <Icon size={16} aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-base font-semibold leading-none text-ink">{n == null ? "—" : n.toLocaleString()}</p>
                    <p className="mt-1 truncate text-[0.7rem] text-subtle">{label}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* activity strip, styled like the site's focus marquee */}
        {feed.length > 0 && (
          <motion.div {...fade(afterName + 0.5)} className="relative mt-14 py-5" aria-label="Recent activity">
            <div className="ac-marquee overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
              <ul className="animate-marquee flex w-max gap-14 pr-14 motion-reduce:animate-none">
                {[...feed, ...feed].map((item, i) => {
                  const Icon = FEED_ICON[item.kind];
                  return (
                    <li key={`${item.text}-${i}`} aria-hidden={i >= feed.length} className="flex items-center gap-2.5 whitespace-nowrap text-base font-semibold tracking-[-0.01em] text-subtle transition-colors hover:text-ink">
                      <Icon size={16} className="text-brand-violet" aria-hidden />
                      {item.text}
                      <span className="font-mono text-[11px] font-normal">{relativeTime(item.at)}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </motion.div>
        )}
      </section>

      {failed && (
        <div className="card my-8 flex flex-wrap items-center justify-between gap-4 px-6 py-5">
          <p className="text-sm text-muted">Live data could not be loaded. Check that the API is running, then try again.</p>
          <button type="button" onClick={reload} className="pill pill-dark">
            <RefreshCw size={16} aria-hidden /> Try again
          </button>
        </div>
      )}

      {/* ---------------- (01) overview ---------------- */}
      <ArchSection className="section" aria-labelledby="cc-overview">
        <SectionIntro index="01" label="overview" title="Your studio" accent="at a glance." id="cc-overview">
          <Reveal>
            <div role="group" aria-label="Traffic range" className="flex gap-1 rounded-full border border-line bg-surface-2 p-1">
              {RANGES.map((r) => (
                <button
                  key={r.days}
                  type="button"
                  aria-pressed={range === r.days}
                  onClick={() => setRange(r.days)}
                  className={`min-h-[36px] rounded-full px-4 text-xs font-semibold transition-colors duration-300 ${range === r.days ? "bg-ink text-bg" : "text-muted hover:text-ink"}`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </Reveal>
        </SectionIntro>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiTile
            index={0}
            label="New inquiries"
            value={data.newInquiries == null ? "—" : data.newInquiries.toLocaleString()}
            icon={Inbox}
            tone="var(--brand-blue)"
            note={data.totalContacts == null ? "contact form" : `${data.totalContacts.toLocaleString()} all time`}
            onView={() => onNavigate("submissions")}
          />
          <KpiTile
            index={1}
            label={`Visitors · ${range} days`}
            value={analytics ? traffic.visitors.toLocaleString() : "—"}
            delta={traffic.change == null ? null : `${traffic.change >= 0 ? "+" : "−"}${Math.abs(traffic.change)}%`}
            deltaUp={traffic.change >= 0}
            icon={Eye}
            tone="var(--brand-cyan)"
            note={analytics ? `${traffic.views.toLocaleString()} page views` : "public site"}
            spark={traffic.current.map((d) => d.visitors)}
            onView={() => onNavigate("analytics")}
          />
          <KpiTile
            index={2}
            label="Active subscribers"
            value={overview ? overview.subscribers.active.toLocaleString() : "—"}
            icon={Users}
            tone="var(--brand-violet)"
            note={overview ? `${overview.subscribers.pending.toLocaleString()} awaiting confirmation` : "newsletter"}
            spark={(overview?.growth || []).slice(-14).map((d) => d.confirmed)}
            onView={() => onNavigate("subscribers")}
          />
          <KpiTile
            index={3}
            label="Open rate"
            value={formatMetric(overview?.email?.open_rate, "%")}
            icon={MailOpen}
            tone="var(--brand-emerald)"
            note={overview?.email?.events_recorded ? "reported by Resend" : "not reported yet"}
            onView={() => onNavigate("email-analytics")}
          />
        </div>
      </ArchSection>

      {/* ---------------- (02) traffic & health ---------------- */}
      <ArchSection className="section" aria-labelledby="cc-traffic">
        <SectionIntro index="02" label="traffic & health" title="Who's visiting," accent="and how it's landing." id="cc-traffic" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <Reveal className="card card-interactive overflow-hidden">
            <CardCaption title="Unique visitors">
              <LegendDot tone="var(--brand-violet)" label={`last ${range} days`} />
              {traffic.previous && <LegendDot tone="var(--line-strong)" label="previous" dashed />}
            </CardCaption>
            {analytics && daily.length ? (
              <div className="px-6 pb-5 pt-5">
                <div className="mb-5 flex flex-wrap items-baseline gap-3">
                  <CountUp value={traffic.visitors.toLocaleString()} className="font-display text-[36px] font-bold leading-none tracking-[-0.03em] text-ink tabular-nums" />
                  {traffic.change != null && (
                    <span className={`inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-semibold ${traffic.change >= 0 ? "bg-brand-emerald/10 text-brand-emerald" : "bg-brand-rose/10 text-brand-rose"}`}>
                      {traffic.change >= 0 ? "+" : "−"}
                      {Math.abs(traffic.change)}% vs previous {range} days
                    </span>
                  )}
                </div>
                <TrafficChart windowData={traffic} label={`Unique visitors per day for the last ${range} days, ${traffic.visitors} in total`} />
              </div>
            ) : (
              <Unavailable>{loading ? "Loading traffic…" : "No traffic recorded yet."}</Unavailable>
            )}
          </Reveal>

          <Reveal delay={0.1} className="card card-interactive overflow-hidden">
            <CardCaption title="Newsletter health" />
            <div className="px-6 py-6">
              {healthScore ? (
                <>
                  <HealthGrade health={healthScore} />
                  <dl className="grid grid-cols-3 gap-3 border-t border-line pt-4">
                    {[
                      ["Delivered", overview.email.delivery_rate],
                      ["Bounced", overview.email.bounce_rate],
                      ["Clicked", overview.email.click_rate],
                    ].map(([label, rate]) => (
                      <div key={label}>
                        <dt className="font-mono text-[0.62rem] uppercase tracking-[0.16em] text-subtle">{label}</dt>
                        <dd className="mt-1 font-display text-[15px] font-semibold text-ink">{formatMetric(rate, "%")}</dd>
                      </div>
                    ))}
                  </dl>
                </>
              ) : (
                <div className="py-6 text-center">
                  <Sparkles size={22} className="mx-auto text-brand-violet" aria-hidden />
                  <p className="mt-3 text-sm font-semibold text-ink">No score yet</p>
                  <p className="serif-accent mt-1 text-[15px]">appears once Resend reports deliveries</p>
                  <button type="button" onClick={() => onNavigate("email-analytics")} className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 text-[12.5px] font-semibold text-brand-blue">
                    Email analytics <ArrowRight size={14} aria-hidden />
                  </button>
                </div>
              )}
            </div>
          </Reveal>
        </div>
      </ArchSection>

      {/* ---------------- (03) inquiries ---------------- */}
      <ArchSection className="section" aria-labelledby="cc-inquiries">
        <SectionIntro index="03" label="inquiries" title="People who" accent="want to work with you." id="cc-inquiries" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <Reveal className="card overflow-hidden">
            <CardCaption title="Queue · newest first">
              {data.newInquiries > 0 && <span className="inline-flex h-6 items-center rounded-full bg-brand-blue/10 px-2.5 text-[11px] font-semibold text-brand-blue">{data.newInquiries} new</span>}
            </CardCaption>
            {contacts.length ? (
              <ul>
                {contacts.map((c) => (
                  <li key={c.id} className="border-t border-line first:border-t-0">
                    <button
                      type="button"
                      onClick={() => setOpenId(c.id)}
                      aria-haspopup="dialog"
                      className="grid min-h-[64px] w-full grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-3.5 px-5 py-2.5 text-left transition-[background-color,padding] duration-300 hover:bg-surface-2 hover:pl-6"
                    >
                      <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-blue/10 font-display text-[13px] font-bold uppercase text-brand-blue">
                        {(c.full_name || "?").split(/\s+/).map((p) => p[0]).slice(0, 2).join("")}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[13.5px] font-semibold text-ink">{c.service || "General inquiry"}</span>
                        <span className="mt-0.5 block truncate font-mono text-[11px] text-subtle">
                          {c.full_name} · {relativeTime(c.created_at)}
                        </span>
                      </span>
                      <InquiryStatus status={c.status} />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <Unavailable>{loading ? "Loading inquiries…" : "No inquiries yet. Messages from your contact form will appear here."}</Unavailable>
            )}
          </Reveal>

          <Reveal delay={0.08} className="card card-interactive overflow-hidden">
            <CardCaption title="Visitors by country" />
            <div className="px-6 py-6">
              {countries.length ? (
                <SegmentDonut rows={countries} centre={shortNumber(analytics.unique_visitors)} centreLabel="visitors" label="Visitors by country, all time" />
              ) : (
                <Unavailable>{loading ? "Loading…" : "No visits logged yet."}</Unavailable>
              )}
            </div>
          </Reveal>

          <Reveal delay={0.16} className="card overflow-hidden">
            <CardCaption title="Needs attention" />
            {allClear ? (
              <div className="px-6 py-12 text-center">
                <ShieldCheck size={22} className="mx-auto text-brand-emerald" aria-hidden />
                <p className="mt-3 text-sm font-semibold text-ink">All clear</p>
                <p className="serif-accent mt-1 text-[15px]">nothing is waiting on you</p>
              </div>
            ) : (
              <ul className="flex flex-col gap-2.5 p-4">
                {attention.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onNavigate(item.target)}
                      className="card-interactive flex w-full items-start gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-left"
                    >
                      <span aria-hidden className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${TONE_DOT[item.tone]}`} />
                      <span className="min-w-0">
                        <span className="block text-[13px] font-semibold text-ink">{item.title}</span>
                        <span className="serif-accent block text-sm !text-subtle">{item.detail}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Reveal>
        </div>
      </ArchSection>

      {/* ---------------- (04) newsletter ---------------- */}
      <ArchSection className="section" aria-labelledby="cc-newsletter">
        <SectionIntro index="04" label="newsletter" title="What you've sent," accent="and what's next." id="cc-newsletter" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <Reveal className="card overflow-hidden">
            <CardCaption title="Recent campaigns">
              <button type="button" onClick={() => onNavigate("campaigns")} className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-brand-blue">
                All campaigns <ArrowRight size={14} aria-hidden />
              </button>
            </CardCaption>
            {overview?.recent_campaigns?.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] border-collapse text-[13px]">
                  <thead>
                    <tr className="text-left font-mono text-[0.65rem] uppercase tracking-[0.16em] text-subtle">
                      <th scope="col" className="px-6 py-3 font-normal">Campaign</th>
                      <th scope="col" className="px-3 py-3 font-normal">Status</th>
                      <th scope="col" className="px-3 py-3 font-normal">Recipients</th>
                      <th scope="col" className="px-6 py-3 font-normal">When</th>
                    </tr>
                  </thead>
                  <tbody>
                    {overview.recent_campaigns.map((c) => (
                      <tr key={c.id} className="border-t border-line">
                        <td className="px-6 py-3.5">
                          <p className="font-semibold text-ink">{c.title}</p>
                          {c.subject && <p className="mt-0.5 truncate text-xs text-subtle">{c.subject}</p>}
                        </td>
                        <td className="px-3 py-3.5"><StatusBadge status={c.status} /></td>
                        <td className="px-3 py-3.5 font-mono text-[12.5px]">{c.recipient_count == null ? "—" : c.recipient_count.toLocaleString()}</td>
                        <td className="px-6 py-3.5 font-mono text-[11.5px] text-subtle">{formatDate(c.sent_at || c.scheduled_at || c.updated_at, true)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Unavailable>{loading ? "Loading campaigns…" : "No campaigns yet. Your first newsletter will appear here."}</Unavailable>
            )}
          </Reveal>

          <Reveal delay={0.1} className="card flex flex-col gap-2.5 p-5">
            <h3 className="mb-1 text-base font-semibold text-ink">Quick actions</h3>
            {[
              [PenLine, "Write a newsletter", "var(--brand-violet)", () => onNavigate("create-newsletter")],
              [BookOpen, "Publish a case study", "var(--brand-blue)", () => onNavigate("case-studies")],
              [Download, "Export inquiries (CSV)", "var(--brand-cyan)", exportInquiries],
              [ShieldCheck, "Review trusted devices", "var(--brand-emerald)", () => onNavigate("security")],
            ].map(([Icon, label, tone, action]) => (
              <button key={label} type="button" onClick={action} className="card-interactive flex min-h-[54px] items-center gap-3 rounded-2xl border border-line bg-surface px-3.5 text-left text-[13px] font-semibold text-ink">
                <span className="grid h-8 w-8 place-items-center rounded-[10px]" style={{ color: tone, background: `color-mix(in srgb, ${tone} 14%, transparent)` }}>
                  <Icon size={16} aria-hidden />
                </span>
                <span className="flex-1">{label}</span>
                <ArrowUpRight size={14} className="text-subtle" aria-hidden />
              </button>
            ))}
          </Reveal>
        </div>

        <ScrollLitText className="mt-16 max-w-4xl text-[clamp(1.35rem,2.6vw,2.05rem)] font-semibold leading-[1.3] tracking-[-0.025em] text-ink">
          Every number on this page is read live from your database and Resend. Nothing is sent without your confirmation, and the backend checks every action.
        </ScrollLitText>
      </ArchSection>

      <InquiryDrawer
        inquiry={openInquiry}
        saving={savingStatus}
        onClose={() => setOpenId(null)}
        onStatusChange={changeStatus}
        onOpenQueue={() => {
          setOpenId(null);
          onNavigate("submissions");
        }}
      />
    </div>
  );
}
