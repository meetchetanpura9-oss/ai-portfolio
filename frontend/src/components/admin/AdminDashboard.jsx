import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  HiOutlineDownload,
  HiOutlineSearch,
  HiOutlineTrash,
  HiOutlineMail,
  HiOutlinePhone,
  HiOutlineOfficeBuilding,
  HiOutlineCheckCircle,
  HiOutlineExclamationCircle,
  HiOutlineClock,
  HiOutlineSparkles,
} from "react-icons/hi";
import { Eye, Globe2, Inbox, LineChart, Percent } from "lucide-react";
import { api } from "../../lib/api";
import { ADMIN_PATH, clearAdminSession, getAdminName } from "../../lib/adminSession";
import { useToast } from "../../hooks/useToast";
import OverviewPanel from "./OverviewPanel";
import SubscribersPanel from "./SubscribersPanel";
import CampaignsPanel from "./CampaignsPanel";
import CaseStudiesPanel from "./CaseStudiesPanel";
import EmailAnalyticsPanel from "./EmailAnalyticsPanel";
import SettingsPanel from "./SettingsPanel";
import SecurityPanel from "./SecurityPanel";
import ThemeToggle from "../ui/ThemeToggle";
import NeuralCanvas from "../hero/NeuralCanvas";
import { EmptyState, KpiCard, Panel, PRIMARY_FILL, SkeletonRows } from "./ui";
import { DonutChart, Legend, TrendChart } from "./charts";
import { RevealHeading, SectionTransition, Stagger } from "./motion";
import { EASE } from "./motionPresets";
import "./admin.css";
import AdminSidebar from "./AdminSidebar";
import CommandCenter from "./command/CommandCenter";
import { ALL_SECTIONS, CONTACT_ITEMS, DEFAULT_SECTION, isNewsletterSection } from "./sections";

const CONTACT_TABS = CONTACT_ITEMS;
const ALL_TABS = ALL_SECTIONS.map((t) => t.id);
const tabFromHash = () => {
  const fromHash = window.location.hash.slice(1);
  return ALL_TABS.includes(fromHash) ? fromHash : DEFAULT_SECTION;
};
/** Small per-browser UI preferences (never anything sensitive). */
const readPref = (key, fallback) => {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : value === "1";
  } catch {
    return fallback;
  }
};
const writePref = (key, value) => {
  try {
    localStorage.setItem(key, value ? "1" : "0");
  } catch {
    /* storage unavailable: the preference just is not remembered */
  }
};

const TRAFFIC_SERIES = [
  { key: "views", label: "Page views" },
  { key: "visitors", label: "Unique visitors" },
];
const todayLabel = () => new Date().toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });

export default function AdminDashboard() {
  const { toast } = useToast();
  // The open section lives in the URL hash, so refresh, direct links and Back/Forward all work.
  const [activeTab, setActiveTabState] = useState(tabFromHash);
  const setActiveTab = useCallback((tab) => {
    setActiveTabState(tab);
    if (window.location.hash.slice(1) !== tab) window.history.pushState(null, "", `${ADMIN_PATH}#${tab}`);
    window.scrollTo({ top: 0 });
  }, []);
  useEffect(() => {
    const sync = () => setActiveTabState(tabFromHash());
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
    };
  }, []);

  // Sidebar state
  const [collapsed, setCollapsed] = useState(() => readPref("adminSidebarCollapsed", false));
  const [groupOpenPref, setGroupOpenPref] = useState(() => readPref("adminNewsletterNavOpen", true));
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const closeMobileNav = useCallback(() => setMobileNavOpen(false), []);
  const openMobileNav = useCallback(() => setMobileNavOpen(true), []);
  const inNewsletter = isNewsletterSection(activeTab);
  // The group cannot be collapsed around the page you are on.
  const groupOpen = groupOpenPref || inNewsletter;
  const section = ALL_SECTIONS.find((t) => t.id === activeTab);
  const [openCampaignId, setOpenCampaignId] = useState(null);
  const clearOpenCampaign = useCallback(() => setOpenCampaignId(null), []);
  const isContactTab = CONTACT_TABS.some((t) => t.id === activeTab);
  const [contacts, setContacts] = useState([]);
  const [totalContacts, setTotalContacts] = useState(0);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Filters & Search
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(0);
  
  // Selected Contact for expansion detail modal
  const [expandedId, setExpandedId] = useState(null);

  const searchRef = useRef("");
  useEffect(() => {
    searchRef.current = search;
  }, [search]);

  const handleLogout = useCallback(() => {
    clearAdminSession();
  }, []);

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    const token = localStorage.getItem("adminToken");
    const headers = { Authorization: `Bearer ${token}` };

    try {
      // 1. Fetch contacts
      const contactsRes = await api.get("/admin/contacts", {
        params: {
          skip: page * 20,
          limit: 20,
          search: searchRef.current.trim() || undefined,
          status_filter: statusFilter || undefined,
        },
        headers,
      });
      setContacts(contactsRes.data.contacts);
      setTotalContacts(contactsRes.data.total);

      // 2. Fetch analytics
      const analyticsRes = await api.get("/analytics/summary", { headers });
      setAnalytics(analyticsRes.data);
    } catch (err) {
      console.error("Failed to load dashboard statistics:", err);
      if (err.response?.status === 401) {
        toast("Session expired. Please log in again.", "error");
        handleLogout();
      } else {
        toast("Unable to retrieve database data.", "error");
      }
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, toast, handleLogout]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchDashboardData();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchDashboardData]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(0);
    fetchDashboardData();
  };

  const handleStatusChange = async (contactId, newStatus) => {
    const token = localStorage.getItem("adminToken");
    const headers = { Authorization: `Bearer ${token}` };
    
    try {
      await api.patch(
        `/admin/contacts/${contactId}`,
        { status: newStatus },
        { headers }
      );
      toast("Submission status updated", "success");
      setContacts((prev) =>
        prev.map((c) => (c.id === contactId ? { ...c, status: newStatus } : c))
      );
    } catch (err) {
      console.error("Status update failed:", err);
      toast("Failed to update status", "error");
    }
  };

  const handleDeleteContact = async (contactId) => {
    if (!window.confirm("Are you sure you want to delete this submission permanently?")) {
      return;
    }
    
    const token = localStorage.getItem("adminToken");
    const headers = { Authorization: `Bearer ${token}` };
    
    try {
      await api.delete(`/admin/contacts/${contactId}`, { headers });
      toast("Submission deleted", "success");
      fetchDashboardData();
    } catch (err) {
      console.error("Failed to delete record:", err);
      toast("Failed to delete submission", "error");
    }
  };

  const handleExport = async (format) => {
    const token = localStorage.getItem("adminToken");
    toast(`Preparing ${format.toUpperCase()} download...`, "info");
    
    try {
      const response = await api.get(`/admin/export/${format}`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: "blob",
      });
      
      const blob = new Blob([response.data], {
        type:
          format === "excel"
            ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            : "text/csv",
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `contact_submissions_${new Date().toISOString().slice(0, 10)}.${format === "excel" ? "xlsx" : "csv"}`
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Report export failed:", err);
      toast("Download failed. Check administrator session.", "error");
    }
  };

  const [sendingTest, setSendingTest] = useState(false);

  /** Send a sample contact alert to ADMIN_EMAIL to confirm email notifications work. */
  const handleTestEmail = async () => {
    const token = localStorage.getItem("adminToken");
    setSendingTest(true);
    toast("Sending test email…", "info");
    try {
      const { data } = await api.post("/admin/notifications/test", null, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (data.sent) {
        toast(`Test email sent to ${data.to} (${data.detail}). Check your inbox and Spam folder.`, "success", 8000);
      } else {
        // Stays on screen until dismissed so the provider's exact error can be read.
        toast(`Test email failed: ${data.detail}`, "error", 0);
      }
    } catch (err) {
      if (err.response?.status === 401) {
        toast("Session expired. Please log in again.", "error");
        handleLogout();
      } else {
        toast(`Test email request failed: ${err.response?.data?.detail || err.message}`, "error", 0);
      }
    } finally {
      setSendingTest(false);
    }
  };

  const getInquiryBadgeStyle = (type) => {
    switch (type) {
      case "spam":
        return "bg-brand-rose/10 text-brand-rose border-brand-rose/25";
      case "hiring":
        return "bg-brand-amber/10 text-brand-amber border-brand-amber/25";
      case "collaboration":
        return "bg-brand-cyan/10 text-brand-cyan border-brand-cyan/25";
      case "consultation":
        return "bg-brand-violet/10 text-brand-violet border-brand-violet/25";
      default:
        return "bg-brand-blue/10 text-brand-blue border-brand-blue/25";
    }
  };

  const getInquiryLabel = (type) => {
    switch (type) {
      case "spam":
        return "🤖 Spam";
      case "hiring":
        return "💼 Hiring";
      case "collaboration":
        return "🤝 Collab";
      case "consultation":
        return "💡 Consult";
      default:
        return "💬 General";
    }
  };

  const adminName = getAdminName() || "Administrator";

  return (
    <div className="min-h-screen bg-bg font-sans text-ink relative overflow-x-clip">
      {/* Same faint neural-dot grid as the public portfolio sections */}
      <div aria-hidden className="pointer-events-none fixed inset-0 bg-neural-grid" />

      <AdminSidebar
        active={activeTab}
        onSelect={setActiveTab}
        collapsed={collapsed}
        onToggleCollapsed={() =>
          setCollapsed((value) => {
            writePref("adminSidebarCollapsed", !value);
            return !value;
          })
        }
        groupOpen={groupOpen}
        onToggleGroup={() => {
          writePref("adminNewsletterNavOpen", !groupOpen);
          setGroupOpenPref(!groupOpen);
        }}
        mobileOpen={mobileNavOpen}
        onMobileOpen={openMobileNav}
        onMobileClose={closeMobileNav}
        adminName={adminName}
        onLogout={handleLogout}
      />

      <div className={`relative z-10 transition-[padding] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${collapsed ? "lg:pl-[76px]" : "lg:pl-64"}`}>
      {/* Ambient header: the portfolio's neural field and aurora, fading into the page */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[320px] overflow-hidden">
        <div className="ac-aurora"><span /><span /><span /></div>
        <NeuralCanvas className="ac-fade-down absolute inset-0 h-full w-full opacity-50" />
      </div>
      <main className="relative mx-auto max-w-7xl px-4 pb-16 pt-20 sm:px-6 lg:px-8 lg:pt-10">

        {/* Section header (the Command Center has its own hero instead) */}
        {activeTab !== DEFAULT_SECTION && (
        <header className="flex flex-col gap-5 border-b border-line/70 pb-7 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0">
            <motion.p
              key={`eyebrow-${activeTab}`}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, ease: EASE }}
              className="eyebrow"
            >
              // control console <span aria-hidden className="text-subtle">/</span>{" "}
              <span className={inNewsletter ? "text-brand-violet" : "text-brand-cyan"}>{inNewsletter ? "newsletter" : section?.id === "security" ? "system" : "site"}</span>
            </motion.p>
            <RevealHeading key={activeTab} text={section?.label} className="mt-2 font-display text-[1.75rem] font-bold leading-[1.1] tracking-tight text-ink md:text-[2.15rem]" />
            <motion.p
              key={`desc-${activeTab}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.25, ease: EASE }}
              className="mt-2 max-w-xl text-sm text-muted"
            >
              {section?.description}
            </motion.p>
          </div>
          <div className="flex items-center gap-2">
            <span className="chip hidden font-mono !text-[11px] sm:inline-flex">
              <span aria-hidden className="ac-ping h-1.5 w-1.5 rounded-full bg-brand-emerald" />
              live · {todayLabel()}
            </span>
            {inNewsletter && activeTab !== "create-newsletter" && (
              <button
                type="button"
                onClick={() => setActiveTab("create-newsletter")}
                className={`ac-shine inline-flex w-max items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-[filter,transform] duration-200 hover:-translate-y-0.5 active:translate-y-0 ${PRIMARY_FILL}`}
              >
                <HiOutlineMail className="text-base" />
                Create newsletter
              </button>
            )}
            <ThemeToggle className="hidden lg:inline-flex" />
          </div>
        </header>
        )}

        {/* Site highlights */}
        {analytics && isContactTab && (
          <Stagger className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <KpiCard label="Submissions" value={totalContacts.toLocaleString()} hint="Contact form, all time" icon={Inbox} />
            <KpiCard label="Page views" value={analytics.total_views.toLocaleString()} hint="All tracked visits" icon={Eye} accent="text-brand-cyan" />
            <KpiCard label="Unique visitors" value={analytics.unique_visitors.toLocaleString()} hint="Distinct visitor IPs" icon={Globe2} accent="text-brand-violet" />
            <KpiCard label="Inquiry rate" value={`${analytics.conversion_rate}%`} hint="Submissions ÷ unique visitors" icon={Percent} accent="text-brand-emerald" />
          </Stagger>
        )}

        {/* Inquiry tools */}
        {isContactTab && (
        <div className="mt-8 flex border-b border-line/70 pb-4 justify-end items-center flex-wrap gap-4">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleTestEmail}
              disabled={sendingTest}
              title="Send a sample contact alert to your admin email"
              className="flex items-center gap-1.5 rounded-xl border border-line bg-surface-2 px-3 py-1.5 text-xs text-ink/80 transition-colors hover:border-brand-emerald/35 hover:text-ink disabled:cursor-wait disabled:opacity-50"
            >
              <HiOutlineMail />
              {sendingTest ? "Sending…" : "Send test email"}
            </button>
            <button
              onClick={() => handleExport("csv")}
              className="flex items-center gap-1.5 rounded-xl border border-line bg-surface-2 px-3 py-1.5 text-xs text-ink/80 transition-colors hover:border-brand-blue/35 hover:text-ink"
            >
              <HiOutlineDownload />
              CSV
            </button>
            <button
              onClick={() => handleExport("excel")}
              className="flex items-center gap-1.5 rounded-xl border border-line bg-surface-2 px-3 py-1.5 text-xs text-ink/80 transition-colors hover:border-brand-cyan/35 hover:text-ink"
            >
              <HiOutlineDownload />
              Excel (XLSX)
            </button>
          </div>
        </div>
        )}

        {/* Section content */}
        <SectionTransition id={activeTab}>
        {activeTab === DEFAULT_SECTION ? (
          <CommandCenter onNavigate={setActiveTab} />
        ) : activeTab === "newsletter" ? (
          <OverviewPanel onNavigate={setActiveTab} />
        ) : activeTab === "subscribers" ? (
          <SubscribersPanel />
        ) : activeTab === "campaigns" || activeTab === "create-newsletter" ? (
          // "Create Newsletter" is the campaign list with the editor already open on a blank draft.
          <CampaignsPanel
            key={activeTab}
            createNew={activeTab === "create-newsletter"}
            onEditorClosed={() => activeTab === "create-newsletter" && setActiveTab("campaigns")}
            onNavigate={setActiveTab}
            openCampaignId={openCampaignId}
            onOpened={clearOpenCampaign}
          />
        ) : activeTab === "case-studies" ? (
          <CaseStudiesPanel
            onCreateNewsletter={(campaignId) => {
              setOpenCampaignId(campaignId);
              setActiveTab("campaigns");
            }}
          />
        ) : activeTab === "email-analytics" ? (
          <EmailAnalyticsPanel onNavigate={setActiveTab} />
        ) : activeTab === "settings" ? (
          <SettingsPanel />
        ) : activeTab === "security" ? (
          <SecurityPanel />
        ) : loading ? (
          <div className="mt-8">
            <Panel>
              <SkeletonRows rows={6} columns={5} />
            </Panel>
          </div>
        ) : activeTab === "submissions" ? (
          <div className="mt-8 space-y-6">
            {/* Filters Bar */}
            <form onSubmit={handleSearchSubmit} className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search submissions..."
                  className="w-full rounded-xl border border-line bg-surface py-2.5 pl-10 pr-4 text-xs text-ink outline-none focus:border-brand-blue/30 font-medium"
                />
                <HiOutlineSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-subtle" />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-line bg-bg-elevated px-4 py-2.5 text-xs text-ink/80 outline-none focus:border-brand-blue/30 font-bold"
              >
                <option value="">All Statuses</option>
                <option value="new">New</option>
                <option value="read">Read</option>
                <option value="replied">Replied</option>
              </select>

              <button
                type="submit"
                className="rounded-xl bg-brand-blue/20 border border-brand-blue/30 px-5 py-2.5 text-xs font-bold text-brand-blue transition-colors hover:bg-brand-blue/30"
              >
                Filter
              </button>
            </form>

            {/* List */}
            {contacts.length === 0 ? (
              <Panel>
                <EmptyState icon={Inbox} title="No matching inquiries">
                  {search || statusFilter ? "Try a different search or status filter." : "Messages from the contact form on your site will appear here."}
                </EmptyState>
              </Panel>
            ) : (
              <div className="overflow-hidden rounded-[1.25rem] border border-line bg-surface shadow-[var(--shadow-card)]">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs text-ink/80">
                    <thead className="border-b border-line bg-surface text-[10px] font-bold uppercase tracking-wider text-muted">
                      <tr>
                        <th className="px-6 py-4">Client Name</th>
                        <th className="px-6 py-4">AI Class</th>
                        <th className="px-6 py-4 font-mono">Service Required</th>
                        <th className="px-6 py-4">Email Status</th>
                        <th className="px-6 py-4">Country</th>
                        <th className="px-6 py-4">Date</th>
                        <th className="px-6 py-4 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line/70">
                      {contacts.map((c, rowIndex) => {
                        const isExpanded = expandedId === c.id;
                        return (
                          <React.Fragment key={c.id}>
                            <motion.tr
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.45, delay: Math.min(rowIndex, 12) * 0.035, ease: EASE }}
                              onClick={() => setExpandedId(isExpanded ? null : c.id)}
                              className={`group cursor-pointer transition-colors hover:bg-surface-2/60 ${isExpanded ? "bg-surface-2/50" : ""}`}
                            >
                              <td className="relative px-6 py-4 font-bold text-ink">
                                <span aria-hidden className={`absolute inset-y-2 left-0 w-[3px] rounded-full bg-[linear-gradient(180deg,var(--brand-blue),var(--brand-violet))] transition-opacity ${isExpanded ? "opacity-100" : "opacity-0 group-hover:opacity-60"}`} />
                                {c.full_name}
                              </td>
                              <td className="px-6 py-4">
                                <span className={`rounded-lg border px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide flex items-center gap-1.5 w-max ${getInquiryBadgeStyle(c.inquiry_type)}`}>
                                  <HiOutlineSparkles className="text-[10px]" />
                                  {getInquiryLabel(c.inquiry_type)}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-brand-blue font-bold">{c.service}</td>
                              <td className="px-6 py-4" onClick={(e) => e.stopPropagation()}>
                                {c.notification_status === "sent" ? (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-brand-emerald/10 border border-brand-emerald/30 px-2.5 py-0.5 text-[9px] font-extrabold uppercase text-brand-emerald tracking-wider">
                                    <HiOutlineCheckCircle className="text-[11px]" />
                                    Sent
                                  </span>
                                ) : c.notification_status === "failed" ? (
                                  <span className="relative group inline-flex items-center gap-1 rounded-full bg-brand-rose/10 border border-brand-rose/30 px-2.5 py-0.5 text-[9px] font-extrabold uppercase text-brand-rose tracking-wider cursor-help">
                                    <HiOutlineExclamationCircle className="text-[11px]" />
                                    Failed
                                    <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 hidden group-hover:block bg-surface-2 border border-brand-rose/30 text-brand-rose text-[10px] p-2 rounded shadow-2xl normal-case leading-normal font-sans font-normal z-50 text-center">
                                      {c.notification_error || "Unknown SMTP delivery error"}
                                    </span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-brand-amber/10 border border-brand-amber/30 px-2.5 py-0.5 text-[9px] font-extrabold uppercase text-brand-amber tracking-wider animate-pulse">
                                    <HiOutlineClock className="text-[11px]" />
                                    Pending
                                  </span>
                                )}
                              </td>
                              <td className="px-6 py-4 font-semibold">{c.country || "Unknown"}</td>
                              <td className="px-6 py-4 text-[10px] text-subtle font-mono font-bold">
                                {new Date(c.created_at).toLocaleDateString()}
                              </td>
                              <td
                                className="px-6 py-4 text-center"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  onClick={() => handleDeleteContact(c.id)}
                                  className="text-subtle hover:text-brand-rose transition-colors"
                                  title="Delete submission permanently"
                                >
                                  <HiOutlineTrash className="text-base" />
                                </button>
                              </td>
                            </motion.tr>
                            
                            {/* Expanded Details Row */}
                            {isExpanded && (
                              <tr className="bg-surface">
                                <td colSpan="7" className="px-6 py-5 border-t border-line/70">
                                  <motion.div
                                    initial={{ opacity: 0, y: -8, filter: "blur(4px)" }}
                                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                                    transition={{ duration: 0.4, ease: EASE }}
                                    className="space-y-4 text-[11px]"
                                  >
                                    <div className="grid gap-4 sm:grid-cols-3">
                                      <div className="flex items-center gap-2 text-muted">
                                        <HiOutlineMail className="text-base text-brand-blue" />
                                        <a href={`mailto:${c.email}`} className="text-brand-blue hover:underline font-semibold">{c.email}</a>
                                      </div>
                                      <div className="flex items-center gap-2 text-muted">
                                        <HiOutlinePhone className="text-base text-brand-cyan" />
                                        <span className="font-semibold">{c.phone}</span>
                                      </div>
                                      <div className="flex items-center gap-2 text-muted">
                                        <HiOutlineOfficeBuilding className="text-base text-brand-violet" />
                                        <span className="font-semibold">{c.company || "No Company Specified"}</span>
                                      </div>
                                    </div>
                                    
                                    <div className="rounded-xl border border-line/70 bg-bg/80 p-4 shadow-inner">
                                      <p className="font-bold text-subtle uppercase tracking-widest text-[8px] mb-2 font-mono">Message telemetry</p>
                                      <p className="whitespace-pre-wrap leading-relaxed text-ink/80 text-xs font-sans">{c.message}</p>
                                    </div>

                                    <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                                      <div className="text-[10px] text-subtle font-mono">
                                        Visitor IP: <span className="font-bold text-muted">{c.ip_address}</span> | Geolocation: <span className="font-bold text-muted">{c.country}</span>
                                      </div>
                                      
                                      <div className="flex items-center gap-3">
                                        <span className="text-[10px] text-subtle font-extrabold uppercase tracking-wide">Status:</span>
                                        <select
                                          value={c.status}
                                          onChange={(e) => handleStatusChange(c.id, e.target.value)}
                                          className="rounded-lg border border-line bg-surface-2 px-3 py-1 text-[10px] font-bold text-ink/80 outline-none focus:border-brand-blue/30"
                                        >
                                          <option value="new">New</option>
                                          <option value="read">Read</option>
                                          <option value="replied">Replied</option>
                                        </select>
                                      </div>
                                    </div>
                                  </motion.div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            
            {/* Pagination */}
            {totalContacts > 20 && (
              <div className="flex justify-between items-center text-xs text-subtle font-semibold font-mono">
                <button
                  disabled={page === 0}
                  onClick={() => setPage((p) => p - 1)}
                  className="rounded-lg border border-line bg-surface-2 px-4 py-2 hover:bg-line disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <span>Page {page + 1} of {Math.ceil(totalContacts / 20)}</span>
                <button
                  disabled={(page + 1) * 20 >= totalContacts}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-lg border border-line bg-surface-2 px-4 py-2 hover:bg-line disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            <Panel
              title="Traffic"
              description="Page views and unique visitors per day, last 14 days (UTC)."
              actions={analytics?.daily?.some((d) => d.views > 0) && <Legend items={TRAFFIC_SERIES.map((t) => t.label)} />}
            >
              {analytics?.daily?.some((d) => d.views > 0) ? (
                <div className="px-4 py-4">
                  <TrendChart data={analytics.daily} series={TRAFFIC_SERIES} label="Daily page views and unique visitors for the last 14 days" />
                </div>
              ) : (
                <EmptyState icon={LineChart} title="No visits in the last 14 days">
                  Daily traffic from the public site will be charted here.
                </EmptyState>
              )}
            </Panel>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {[
                { title: "Traffic by Country", rows: analytics?.countries, colors: ["var(--brand-violet)", "var(--brand-rose)", "var(--brand-cyan)", "var(--brand-emerald)", "var(--brand-amber)"] },
                { title: "Browsers Breakdown", rows: analytics?.browsers, colors: ["var(--brand-cyan)", "var(--brand-violet)", "var(--brand-rose)", "var(--brand-amber)", "var(--brand-emerald)"] },
                { title: "Device Breakdown", rows: analytics?.devices, colors: ["var(--brand-rose)", "var(--brand-cyan)", "var(--brand-violet)", "var(--brand-emerald)", "var(--brand-amber)"] },
              ].map((block) => (
                <Panel key={block.title} title={block.title}>
                  <div className="p-5">
                    {!block.rows?.length ? (
                      <p className="py-10 text-center font-mono text-xs text-subtle">No data logged yet.</p>
                    ) : (
                      <DonutChart data={block.rows} colors={block.colors} label={block.title} />
                    )}
                  </div>
                </Panel>
              ))}
            </div>
          </div>
        )}
        </SectionTransition>
      </main>
      </div>
    </div>
  );
}
