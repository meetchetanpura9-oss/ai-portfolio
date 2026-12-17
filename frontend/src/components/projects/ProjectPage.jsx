import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, ExternalLink, Link2, Scale, Target, Wrench } from "lucide-react";
import { FaGithub, FaLinkedin } from "react-icons/fa";
import { PROJECTS, PROJECT_PAGES, hasProjectPage, projectPath } from "../../data/projects";
import { PROFILE } from "../../data/profile";
import PageShell, { Link } from "../site/PageShell";
import { rememberReturnSection, usePageMeta } from "../site/navigation";
import { useToast } from "../../hooks/useToast";
import { BrowserFrame, StatusBadge } from "../ProjectCard";
import InteractiveTrace from "./InteractiveTrace";
import { easePremium } from "../../lib/motionVariants";

const SITE = "https://www.meetchetanpura.in";

/** Draft decisions are for review on the local dev server only; the production build never shows them. */
const showDrafts = import.meta.env.DEV;
const pad = (n) => String(n).padStart(2, "0");

const rise = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: easePremium } },
};

/** Points the page's canonical link at this project while it is shown, then restores it. */
function useCanonical(url) {
  useEffect(() => {
    const link = document.querySelector('link[rel="canonical"]');
    if (!link || !url) return undefined;
    const previous = link.getAttribute("href");
    link.setAttribute("href", url);
    return () => link.setAttribute("href", previous);
  }, [url]);
}

/** Which section is on screen, for the "On this page" list. */
function useActiveSection(ids) {
  const [active, setActive] = useState(ids[0]);
  const key = ids.join("|");
  useEffect(() => {
    const els = key.split("|").map((id) => document.getElementById(id)).filter(Boolean);
    if (!els.length) return undefined;
    let frame = 0;
    // The current section is the last one whose top has passed 30% of the viewport.
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.3;
      let current = els[0];
      for (const el of els) if (el.getBoundingClientRect().top <= line) current = el;
      setActive(current.id);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [key]);
  return active;
}

/** Back to the portfolio's Projects section without reloading the site (and replaying the intro). */
function BackToProjects({ className = "" }) {
  return (
    <Link
      href="/"
      onClickCapture={(e) => {
        if (e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) rememberReturnSection("projects");
      }}
      className={`inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-ink ${className}`}
    >
      <ArrowLeft size={15} aria-hidden /> All projects
    </Link>
  );
}

function Section({ id, number, title, children }) {
  return (
    <motion.section
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-24"
      variants={rise}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-60px" }}
    >
      <h2 id={`${id}-title`} className="flex items-baseline gap-3 font-display text-2xl font-semibold tracking-tight text-ink">
        <span className="font-mono text-xs font-normal text-subtle">{pad(number)}</span>
        {title}
      </h2>
      <div className="mt-5">{children}</div>
    </motion.section>
  );
}

/** The engineering trade-offs behind the build: what was chosen, why, and what it cost. */
function DecisionLog({ decisions, tone }) {
  return (
    <ol className="space-y-4">
      {decisions.map((d, i) => (
        <li key={d.title} className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-[0.68rem] uppercase tracking-wider" style={{ color: tone }}>
              Decision {pad(i + 1)}
            </span>
            {d.draft && (
              <span className="rounded-full border border-dashed border-brand-amber px-2 py-0.5 font-mono text-[0.62rem] uppercase tracking-wider text-brand-amber">
                Draft · hidden in production
              </span>
            )}
          </div>
          <h3 className="mt-2 font-display text-lg font-semibold leading-snug text-ink">{d.title}</h3>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="font-mono text-[0.64rem] uppercase tracking-wider text-subtle">Why</dt>
              <dd className="mt-1.5 text-sm leading-relaxed text-muted">{d.why}</dd>
            </div>
            {d.tradeoff && (
              <div className="sm:border-l sm:border-line sm:pl-4">
                <dt className="flex items-center gap-1.5 font-mono text-[0.64rem] uppercase tracking-wider text-subtle">
                  <Scale size={12} aria-hidden /> The trade-off
                </dt>
                <dd className="mt-1.5 text-sm leading-relaxed text-muted">{d.tradeoff}</dd>
              </div>
            )}
          </dl>
        </li>
      ))}
    </ol>
  );
}

function NotFound() {
  usePageMeta(`Project not found · ${PROFILE.name}`);
  return (
    <PageShell narrow>
      <div className="card mt-6 p-8 text-center">
        <h1 className="font-display text-xl font-semibold text-ink">Project not found</h1>
        <p className="mt-2 text-sm text-muted">This project has no page yet, or the link is out of date.</p>
        <Link href="/" className="btn btn-ghost mt-6 text-sm">
          Back to the portfolio
        </Link>
      </div>
    </PageShell>
  );
}

function NeighbourLink({ project, direction }) {
  const next = direction === "next";
  return (
    <Link
      href={projectPath(project)}
      className={`group flex flex-col gap-1 rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-line-strong ${next ? "sm:items-end sm:text-right" : ""}`}
    >
      <span className="inline-flex items-center gap-1.5 font-mono text-[0.68rem] uppercase tracking-wider text-subtle">
        {!next && <ArrowLeft size={13} aria-hidden />}
        {next ? "Next project" : "Previous project"}
        {next && <ArrowRight size={13} aria-hidden />}
      </span>
      <span className="font-display text-lg font-semibold text-ink transition-colors group-hover:text-brand-blue">
        {project.shortTitle || project.title}
      </span>
      {project.tagline && <span className="line-clamp-1 text-sm text-muted">{project.tagline}</span>}
    </Link>
  );
}

export default function ProjectPage({ id }) {
  const { toast } = useToast();
  const project = PROJECTS.find((p) => p.id === id);
  const valid = Boolean(project && hasProjectPage(project));

  const name = project ? project.shortTitle || project.title : "";
  usePageMeta(valid ? `${name}: case study · ${PROFILE.name}` : null, project?.tagline || project?.overview);
  const url = valid ? `${SITE}${projectPath(project)}` : null;
  useCanonical(url);

  const p = project ?? { architecture: [], aiFeatures: [], tech: [], screenshots: [], impact: [], decisions: [] };
  const decisions = p.decisions.filter((d) => showDrafts || !d.draft);
  const gallery = p.cover ? p.screenshots.filter((s) => s.src !== p.cover.src) : p.screenshots;
  const sections = [
    (p.concept || p.overview) && ["overview", "Overview"],
    p.problem && ["problem", "The problem"],
    p.solution && ["solution", "What I built"],
    p.architecture.length > 1 && ["how-it-works", "How it works"],
    decisions.length > 0 && ["decisions", "Decision log"],
    p.aiFeatures.length > 0 && ["features", "Key features"],
    p.tech.length > 0 && ["stack", "Tech stack"],
    gallery.length > 0 && ["screens", "Screens"],
  ].filter(Boolean);
  const active = useActiveSection(sections.map(([sid]) => sid));

  if (!valid) return <NotFound />;

  const { title, tagline, category, status, role, timeline, concept, overview, problem, solution, impact, tech, aiFeatures, architecture, stepDetails, cover, github, demo, icon, tone } = project;
  const at = PROJECT_PAGES.findIndex((x) => x.id === id);
  const prev = PROJECT_PAGES[at - 1];
  const next = PROJECT_PAGES[at + 1];
  const number = Object.fromEntries(sections.map(([sid], i) => [sid, i + 1]));

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast("Link copied.", "success");
    } catch {
      toast("Could not copy the link.", "error");
    }
  };

  const facts = [
    ["Category", category],
    ["Status", status],
    ["Role", role],
    ["Timeline", timeline],
    ["Core stack", tech.slice(0, 4).join(", ")],
  ].filter(([, v]) => v);

  return (
    <PageShell>
      <article style={{ "--tone": tone }}>
        {/* ───────── Hero ───────── */}
        <motion.header
          initial="hidden"
          animate="show"
          variants={{ show: { transition: { staggerChildren: 0.07 } } }}
          className="grid gap-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-end"
        >
          <div>
            <motion.div variants={rise}>
              <BackToProjects />
            </motion.div>
            <motion.div variants={rise} className="mt-8 flex flex-wrap items-center gap-3">
              <p className="font-mono text-xs uppercase tracking-wider" style={{ color: tone }}>
                Case study · {category}
              </p>
              <StatusBadge status={status} />
            </motion.div>
            <motion.h1 variants={rise} className="mt-3 font-display text-4xl font-bold leading-[1.08] tracking-tight text-ink sm:text-5xl">
              {name}
            </motion.h1>
            {name !== title && (
              <motion.p variants={rise} className="mt-2 font-mono text-xs text-subtle">
                {title}
              </motion.p>
            )}
            {tagline && (
              <motion.p variants={rise} className="mt-5 max-w-2xl text-lg leading-relaxed text-muted sm:text-xl">
                {tagline}
              </motion.p>
            )}
            {(demo || github) && (
              <motion.div variants={rise} className="mt-7 flex flex-wrap gap-3">
                {demo && (
                  <a href={demo} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                    <ExternalLink size={16} aria-hidden /> Open live demo
                  </a>
                )}
                {github && (
                  <a href={github} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
                    <FaGithub aria-hidden /> Source code
                  </a>
                )}
              </motion.div>
            )}
          </div>

          <motion.dl variants={rise} className="divide-y divide-line rounded-2xl border border-line bg-surface">
            {facts.map(([k, v]) => (
              <div key={k} className="flex gap-4 px-5 py-3.5">
                <dt className="w-24 shrink-0 font-mono text-[0.68rem] uppercase leading-6 tracking-wider text-subtle">{k}</dt>
                <dd className="text-sm leading-6 text-ink">{v}</dd>
              </div>
            ))}
          </motion.dl>
        </motion.header>

        {/* ───────── Results band ───────── */}
        {impact.length > 0 && (
          <motion.ul
            initial="hidden"
            animate="show"
            variants={{ show: { transition: { staggerChildren: 0.08, delayChildren: 0.3 } } }}
            className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-3"
            aria-label="Results"
          >
            {impact.map((m) => (
              <motion.li key={m.label} variants={rise} className="bg-surface p-6">
                <p className="font-display text-3xl font-semibold tracking-tight" style={{ color: tone }}>
                  {m.value}
                </p>
                <p className="mt-1.5 text-sm text-muted">{m.label}</p>
              </motion.li>
            ))}
          </motion.ul>
        )}

        {/* ───────── Cover ───────── */}
        {cover && (
          <figure
            className="mt-12 rounded-3xl border border-line p-3 sm:p-6 lg:p-10"
            style={{ background: `radial-gradient(110% 90% at 0% 0%, color-mix(in srgb, ${tone} 20%, var(--surface-2)), var(--surface-2) 65%)` }}
          >
            <BrowserFrame shot={cover} eager className="mx-auto max-w-5xl" />
          </figure>
        )}

        {/* ───────── Body ───────── */}
        <div className="mt-16 grid gap-12 lg:grid-cols-[12rem_minmax(0,1fr)]">
          <nav aria-label="On this page" className="hidden lg:block">
            <div className="sticky top-24">
              <p className="font-mono text-[0.68rem] uppercase tracking-wider text-subtle">On this page</p>
              <ol className="mt-4 space-y-1 border-l border-line">
                {sections.map(([sid, label]) => {
                  const on = sid === active;
                  return (
                    <li key={sid}>
                      <a
                        href={`#${sid}`}
                        onClick={(e) => {
                          e.preventDefault();
                          document.getElementById(sid)?.scrollIntoView({ behavior: "smooth" });
                        }}
                        aria-current={on ? "location" : undefined}
                        className={`-ml-px block border-l-2 py-1.5 pl-4 text-sm transition-colors ${on ? "font-medium text-ink" : "border-transparent text-muted hover:text-ink"}`}
                        style={on ? { borderColor: tone } : undefined}
                      >
                        {label}
                      </a>
                    </li>
                  );
                })}
              </ol>
            </div>
          </nav>

          <div className="max-w-3xl space-y-16">
            {number.overview && (
              <Section id="overview" number={number.overview} title="Overview">
                {concept && (
                  <p className="border-l-2 pl-5 text-xl font-medium leading-relaxed text-ink" style={{ borderColor: tone }}>
                    {concept}
                  </p>
                )}
                {overview && <p className={`text-lg leading-relaxed text-muted ${concept ? "mt-5" : ""}`}>{overview}</p>}
              </Section>
            )}

            {number.problem && (
              <Section id="problem" number={number.problem} title="The problem">
                <div className="rounded-2xl border border-line bg-surface-2 p-6">
                  <Target size={18} aria-hidden className="text-brand-rose" />
                  <p className="mt-3 text-lg leading-relaxed text-muted">{problem}</p>
                </div>
              </Section>
            )}

            {number.solution && (
              <Section id="solution" number={number.solution} title="What I built">
                <div
                  className="rounded-2xl border p-6"
                  style={{
                    borderColor: `color-mix(in srgb, ${tone} 35%, var(--line))`,
                    background: `color-mix(in srgb, ${tone} 6%, var(--surface))`,
                  }}
                >
                  <Wrench size={18} aria-hidden style={{ color: tone }} />
                  <p className="mt-3 text-lg leading-relaxed text-muted">{solution}</p>
                </div>
              </Section>
            )}

            {number["how-it-works"] && (
              <Section id="how-it-works" number={number["how-it-works"]} title="How it works">
                <p className="mb-5 text-muted">The path through the system, step by step. Select a step to see what it does and the tools behind it.</p>
                <InteractiveTrace steps={architecture} details={stepDetails} icon={icon} tone={tone} />
              </Section>
            )}

            {number.decisions && (
              <Section id="decisions" number={number.decisions} title="Decision log">
                <p className="mb-5 text-muted">The engineering choices that shaped the build, and what each one cost.</p>
                <DecisionLog decisions={decisions} tone={tone} />
              </Section>
            )}

            {number.features && (
              <Section id="features" number={number.features} title="Key features">
                <ul className="grid gap-3 sm:grid-cols-2">
                  {aiFeatures.map((f) => (
                    <li key={f} className="flex gap-3 rounded-xl border border-line bg-surface p-4 text-sm leading-relaxed text-muted">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: tone }} aria-hidden />
                      {f}
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            {number.stack && (
              <Section id="stack" number={number.stack} title="Tech stack">
                <ul className="flex flex-wrap gap-2">
                  {tech.map((t) => (
                    <li key={t} className="chip">
                      {t}
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            {number.screens && (
              <Section id="screens" number={number.screens} title="Screens">
                <div className="grid gap-6">
                  {gallery.map((s) => (
                    <figure key={s.src}>
                      <img src={s.src} alt={s.alt} loading="lazy" className="w-full rounded-2xl border border-line shadow-[var(--shadow-card)]" />
                      {s.alt && <figcaption className="mt-2 text-sm text-subtle">{s.alt}</figcaption>}
                    </figure>
                  ))}
                </div>
              </Section>
            )}

            <footer className="flex flex-wrap items-center gap-2 border-t border-line pt-6">
              <span className="mr-2 text-sm text-muted">Share this case study:</span>
              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="icon-btn"
                aria-label="Share on LinkedIn"
              >
                <FaLinkedin aria-hidden />
              </a>
              <button type="button" onClick={copyLink} className="icon-btn" aria-label="Copy link">
                <Link2 size={16} aria-hidden />
              </button>
              <BackToProjects className="ml-auto" />
            </footer>
          </div>
        </div>

        {/* ───────── Previous / next ───────── */}
        {(prev || next) && (
          <nav aria-label="More projects" className="mt-16 grid gap-4 sm:grid-cols-2">
            {prev ? <NeighbourLink project={prev} direction="prev" /> : <span className="hidden sm:block" />}
            {next && <NeighbourLink project={next} direction="next" />}
          </nav>
        )}
      </article>
    </PageShell>
  );
}
