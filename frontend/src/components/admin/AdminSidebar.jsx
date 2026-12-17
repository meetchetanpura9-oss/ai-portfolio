/**
 * Admin navigation: fixed, collapsible sidebar on desktop and a slide-in drawer on mobile.
 * It only switches sections — every API call is still authorised by the backend.
 */
import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, ChevronDown, ChevronsLeft, ChevronsRight, LogOut, Mail, Menu, X } from "lucide-react";
import { COMMAND_ITEM, CONTACT_ITEMS, NEWSLETTER_ITEMS, SYSTEM_ITEMS, isNewsletterSection } from "./sections";
import ThemeToggle from "../ui/ThemeToggle";
import { Monogram } from "./ui";
import { EASE } from "./motionPresets";

const navList = { hidden: {}, show: { transition: { staggerChildren: 0.035, delayChildren: 0.1 } } };
const navItem = { hidden: { opacity: 0, x: -10 }, show: { opacity: 1, x: 0, transition: { duration: 0.45, ease: EASE } } };
const PILL_SPRING = { type: "spring", bounce: 0.18, duration: 0.5 };

function NavButton({ item, active, compact, nested, onSelect, pillId }) {
  const Icon = item.icon;
  return (
    <motion.button
      variants={navItem}
      type="button"
      onClick={() => onSelect(item.id)}
      aria-current={active ? "page" : undefined}
      title={compact ? item.label : undefined}
      className={`group relative isolate flex w-full items-center gap-3 rounded-xl text-left text-[13px] font-medium transition-colors ${compact ? "justify-center px-0 py-2.5" : nested ? "py-2 pl-3 pr-3" : "px-3 py-2.5"} ${
        active ? "text-ink" : "text-muted hover:bg-surface-2/70 hover:text-ink"
      }`}
    >
      {active && (
        <motion.span
          layoutId={pillId}
          aria-hidden
          transition={PILL_SPRING}
          className="absolute inset-0 -z-10 rounded-xl border border-brand-blue/20 bg-[linear-gradient(100deg,color-mix(in_srgb,var(--brand-blue)_13%,transparent),color-mix(in_srgb,var(--brand-violet)_7%,transparent))]"
        >
          <span className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-[linear-gradient(180deg,var(--brand-blue),var(--brand-violet))]" />
        </motion.span>
      )}
      <Icon
        size={17}
        aria-hidden
        className={`shrink-0 transition-[color,transform] duration-300 group-hover:scale-110 ${active ? "text-brand-blue" : "text-subtle group-hover:-rotate-6 group-hover:text-ink/80"}`}
      />
      {!compact && <span className="truncate transition-transform duration-300 group-hover:translate-x-0.5">{item.label}</span>}
      {compact && <span className="sr-only">{item.label}</span>}
    </motion.button>
  );
}

function SidebarBody({ active, onSelect, compact, groupOpen, onToggleGroup, adminName, onLogout, footer, pillId }) {
  const inNewsletter = isNewsletterSection(active);
  const showItems = compact || groupOpen;
  return (
    <div className="flex h-full flex-col">
      <div className={`flex items-center gap-3 border-b border-line/70 ${compact ? "justify-center px-2 py-4" : "px-4 py-4"}`}>
        <Monogram />
        {!compact && (
          <div className="min-w-0">
            <p className="truncate font-display text-[0.95rem] font-semibold text-ink">Control Console</p>
            <p className="truncate font-mono text-[11px] text-subtle">
              signed in as <span className="text-brand-blue">{adminName}</span>
            </p>
          </div>
        )}
      </div>

      <motion.nav
        aria-label="Admin sections"
        variants={navList}
        initial="hidden"
        animate="show"
        className={`min-h-0 flex-1 space-y-1 overflow-y-auto py-4 ${compact ? "px-2" : "px-3"}`}
      >
        {!compact && <p className="px-3 pb-1.5 font-mono text-[10px] lowercase tracking-[0.16em] text-subtle/80">// site</p>}
        {[COMMAND_ITEM, ...CONTACT_ITEMS].map((item) => (
          <NavButton key={item.id} item={item} active={active === item.id} compact={compact} onSelect={onSelect} pillId={pillId} />
        ))}

        <div className="pt-3">
          {compact ? (
            <div aria-hidden className="mx-auto mb-2 h-px w-8 bg-line" />
          ) : (
            <motion.button
              variants={navItem}
              type="button"
              onClick={onToggleGroup}
              aria-expanded={groupOpen}
              aria-controls="newsletter-nav"
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-extrabold uppercase tracking-widest transition-colors hover:bg-surface-2 ${inNewsletter ? "text-ink" : "text-ink/80"}`}
            >
              <Mail size={17} aria-hidden className={inNewsletter ? "text-brand-blue" : "text-subtle"} />
              <span className="flex-1">Newsletter</span>
              <ChevronDown size={15} aria-hidden className={`text-subtle transition-transform duration-300 ${groupOpen ? "rotate-180" : ""}`} />
            </motion.button>
          )}
          <AnimatePresence initial={false}>
            {showItems && (
              <motion.div
                id="newsletter-nav"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3, ease: EASE }}
                className="overflow-hidden"
              >
                <motion.div variants={navList} initial="hidden" animate="show" className={`space-y-0.5 ${compact ? "" : "ml-[19px] mt-1 border-l border-line pl-2"}`}>
                  {NEWSLETTER_ITEMS.map((item) => (
                    <NavButton key={item.id} item={item} active={active === item.id} compact={compact} nested onSelect={onSelect} pillId={pillId} />
                  ))}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="pt-3">
          {compact ? <div aria-hidden className="mx-auto mb-2 h-px w-8 bg-line" /> : <p className="px-3 pb-1.5 font-mono text-[10px] lowercase tracking-[0.16em] text-subtle/80">// system</p>}
          {SYSTEM_ITEMS.map((item) => (
            <NavButton key={item.id} item={item} active={active === item.id} compact={compact} onSelect={onSelect} pillId={pillId} />
          ))}
        </div>
      </motion.nav>

      <div className={`space-y-1 border-t border-line/70 py-3 ${compact ? "px-2" : "px-3"}`}>
        <a
          href="/"
          target="_blank"
          rel="noopener"
          title={compact ? "View portfolio" : undefined}
          className={`group flex w-full items-center gap-3 rounded-xl py-2.5 text-[13px] font-medium text-subtle transition-colors hover:bg-surface-2 hover:text-brand-blue ${compact ? "justify-center" : "px-3"}`}
        >
          <ArrowUpRight size={17} aria-hidden className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          {compact ? <span className="sr-only">View portfolio</span> : "View portfolio"}
        </a>
        {footer}
        <button
          type="button"
          onClick={onLogout}
          title={compact ? "Logout" : undefined}
          className={`group flex w-full items-center gap-3 rounded-xl py-2.5 text-[13px] font-medium text-muted transition-colors hover:bg-brand-rose/10 hover:text-brand-rose ${compact ? "justify-center" : "px-3"}`}
        >
          <LogOut size={17} aria-hidden className="transition-transform duration-300 group-hover:translate-x-0.5" />
          {compact ? <span className="sr-only">Logout</span> : "Logout"}
        </button>
      </div>
    </div>
  );
}

export default function AdminSidebar({ active, onSelect, collapsed, onToggleCollapsed, groupOpen, onToggleGroup, mobileOpen, onMobileOpen, onMobileClose, adminName, onLogout }) {
  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKey = (e) => e.key === "Escape" && onMobileClose();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen, onMobileClose]);

  const shared = { active, groupOpen, onToggleGroup, adminName, onLogout };
  const CollapseIcon = collapsed ? ChevronsRight : ChevronsLeft;
  return (
    <>
      {/* Mobile top bar */}
      <div className="fixed inset-x-0 top-0 z-40 flex h-14 items-center gap-3 border-b border-line bg-bg-elevated/95 px-4 backdrop-blur lg:hidden">
        <button type="button" onClick={onMobileOpen} aria-label="Open navigation" aria-expanded={mobileOpen} className="rounded-lg p-2 text-ink/80 hover:bg-line hover:text-ink">
          <Menu size={19} aria-hidden />
        </button>
        <Monogram size="h-8 w-8" />
        <span className="flex-1 font-display text-[0.95rem] font-semibold text-ink">Control Console</span>
        <ThemeToggle />
      </div>

      {/* Desktop sidebar */}
      <aside
        data-testid="desktop-sidebar"
        className={`fixed inset-y-0 left-0 z-30 hidden border-r border-line bg-bg-elevated/85 backdrop-blur-xl transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:block ${collapsed ? "w-[76px]" : "w-64"}`}
      >
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-[radial-gradient(120%_80%_at_0%_0%,color-mix(in_srgb,var(--brand-blue)_9%,transparent),transparent_70%)]" />
        <SidebarBody
          {...shared}
          pillId="admin-nav-desktop"
          compact={collapsed}
          onSelect={onSelect}
          footer={
            <button
              type="button"
              onClick={onToggleCollapsed}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className={`flex w-full items-center gap-3 rounded-xl py-2.5 text-[13px] font-medium text-subtle transition-colors hover:bg-surface-2 hover:text-ink ${collapsed ? "justify-center" : "px-3"}`}
            >
              <CollapseIcon size={17} aria-hidden />
              {!collapsed && "Collapse"}
            </button>
          }
        />
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div className="fixed inset-0 z-50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-[color-mix(in_srgb,var(--bg)_55%,transparent)] backdrop-blur-md" onClick={onMobileClose} aria-hidden />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Navigation"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.4, ease: EASE }}
              className="absolute inset-y-0 left-0 w-[86%] max-w-[300px] border-r border-line bg-bg-elevated"
            >
              <button type="button" onClick={onMobileClose} aria-label="Close navigation" className="absolute right-3 top-4 z-10 rounded-lg p-1.5 text-muted hover:bg-line hover:text-ink">
                <X size={17} aria-hidden />
              </button>
              <SidebarBody
                {...shared}
                pillId="admin-nav-mobile"
                compact={false}
                onSelect={(id) => {
                  onSelect(id);
                  onMobileClose();
                }}
              />
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
