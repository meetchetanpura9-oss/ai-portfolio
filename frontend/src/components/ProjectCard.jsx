import { useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, ExternalLink } from "lucide-react";
import { FaGithub } from "react-icons/fa";
import { easePremium } from "../lib/motionVariants";
import useActiveStep from "../hooks/useActiveStep";
import { projectPath } from "../data/projects";
import { Link } from "./site/PageShell";
import { rememberReturnSection } from "./site/navigation";

/** Link to a project's own page; coming back (back link or browser Back) returns to the Projects section. */
export function ProjectPageLink({ project, children, ...props }) {
  return (
    <Link
      href={projectPath(project)}
      onClickCapture={(e) => {
        // Only a plain click stays in this tab; new-tab clicks must not leave a marker behind.
        if (e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) rememberReturnSection("projects");
      }}
      {...props}
    >
      {children}
    </Link>
  );
}

const pad = (n) => String(n).padStart(2, "0");

/** Small status pill ("Live", "In production", ...). Only rendered when the project has a status. */
export function StatusBadge({ status }) {
  if (!status) return null;
  const live = status === "Live" || status === "In production";
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-0.5 font-mono text-[0.64rem] uppercase tracking-wider text-muted">
      <span className="relative flex h-1.5 w-1.5" aria-hidden>
        {live && <span className="absolute inset-0 animate-ping rounded-full bg-brand-emerald opacity-60" />}
        <span className={`relative h-1.5 w-1.5 rounded-full ${live ? "bg-brand-emerald" : "bg-subtle"}`} />
      </span>
      {status}
    </span>
  );
}

/** A screenshot in a browser window, shown whole at its own proportions (never cropped or stretched). */
export function BrowserFrame({ shot, className = "", eager = false }) {
  return (
    <div
      className={`overflow-hidden rounded-xl border border-line bg-surface shadow-[0_28px_60px_-24px_rgb(11_21_48/0.5)] ${className}`}
    >
      <div className="flex h-6 items-center gap-1.5 border-b border-line bg-surface-2 px-3" aria-hidden>
        {["#fb7185", "#fbbf24", "#34d399"].map((c) => (
          <span key={c} className="h-2 w-2 rounded-full" style={{ background: c }} />
        ))}
      </div>
      <img src={shot.src} alt={shot.alt} loading={eager ? "eager" : "lazy"} decoding="async" className="block h-auto w-full" />
    </div>
  );
}

/**
 * A product screenshot on a tinted backdrop. The window sits in from the top left and runs off the
 * right and bottom edges, so the picture fills the space without the screenshot being cropped or
 * scaled out of shape. `frame` positions and sizes the window.
 */
export function ShowcaseArt({ cover, tone, className = "h-44", frame = "left-[6%] top-[12%] w-[100%]" }) {
  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{
        background: `radial-gradient(120% 90% at 0% 0%, color-mix(in srgb, ${tone} 22%, var(--surface-2)), var(--surface-2) 65%)`,
      }}
    >
      <div className="bg-neural-grid absolute inset-0 opacity-60" aria-hidden />
      <motion.div
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.8, delay: 0.1, ease: easePremium }}
        className={`absolute transition-transform duration-700 ease-out group-hover:-translate-y-1 ${frame}`}
      >
        <BrowserFrame shot={cover} />
      </motion.div>
    </div>
  );
}

/**
 * Live workflow trace — the project's real architecture steps drawn as a pipeline.
 * A signal walks node to node while the caption names the step it is on.
 */
export function PipelineArt({ steps, icon: Icon, tone, index, className = "h-44" }) {
  const ref = useRef(null);
  const { step, running } = useActiveStep(steps.length, ref);
  const n = steps.length;
  const pts = steps.map((_, i) => ({ x: 10 + (i * 80) / (n - 1), y: i % 2 ? 62 : 44 }));

  return (
    <div
      ref={ref}
      className={`relative overflow-hidden ${className}`}
      style={{ background: `linear-gradient(135deg, color-mix(in srgb, ${tone} 14%, var(--surface-2)), var(--surface-2))` }}
    >
      <div className="bg-neural-grid absolute inset-0 opacity-70" aria-hidden />

      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
        {pts.slice(1).map((b, i) => {
          const a = pts[i];
          const lit = running && i + 1 <= step;
          return (
            <g key={i}>
              <line
                x1={a.x} y1={a.y} x2={b.x} y2={b.y}
                strokeWidth="1.5" strokeDasharray="3 4" vectorEffect="non-scaling-stroke"
                style={{ stroke: tone, opacity: 0.28 }}
              />
              {lit && (
                <motion.line
                  x1={a.x} y1={a.y}
                  initial={{ x2: a.x, y2: a.y }}
                  animate={{ x2: b.x, y2: b.y }}
                  transition={{ duration: 0.55, ease: "easeOut" }}
                  strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke"
                  style={{ stroke: tone }}
                />
              )}
            </g>
          );
        })}
      </svg>

      {pts.map((p, i) => {
        const active = running && i === step;
        const passed = running && i < step;
        return (
          <span
            key={i}
            aria-hidden
            className="absolute h-2.5 w-2.5 rounded-full border-2 transition-all duration-500"
            style={{
              left: `${p.x}%`,
              top: `${p.y}%`,
              borderColor: tone,
              background: active || passed ? tone : "var(--surface)",
              transform: `translate(-50%, -50%) scale(${active ? 1.6 : 1})`,
              boxShadow: active ? `0 0 0 5px color-mix(in srgb, ${tone} 22%, transparent)` : "none",
            }}
          />
        );
      })}

      <span
        className="absolute left-5 top-4 flex h-11 w-11 items-center justify-center rounded-2xl border border-line bg-surface shadow-[var(--shadow-card)]"
        style={{ color: tone }}
      >
        <Icon size={20} aria-hidden />
      </span>
      <span className="absolute right-5 top-5 font-mono text-xs text-subtle">{pad(index + 1)}</span>

      <div className="absolute inset-x-5 bottom-3 flex h-5 items-center gap-2 font-mono text-[0.68rem]" aria-hidden>
        <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: tone }} />
        {running ? (
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={step}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className="truncate text-muted"
            >
              <span className="text-subtle">
                {pad(step + 1)}/{pad(n)}
              </span>{" "}
              {steps[step]}
            </motion.span>
          </AnimatePresence>
        ) : (
          <span className="truncate text-muted">{n}-step workflow</span>
        )}
      </div>
    </div>
  );
}

/** Fallback artwork for a project with neither a screenshot nor a workflow. */
function PlaceholderArt({ icon: Icon, tone, index, className = "h-44" }) {
  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{ background: `linear-gradient(135deg, color-mix(in srgb, ${tone} 14%, var(--surface-2)), var(--surface-2))` }}
    >
      <div className="bg-neural-grid absolute inset-0 opacity-70" aria-hidden />
      <span
        className="absolute left-5 top-4 flex h-11 w-11 items-center justify-center rounded-2xl border border-line bg-surface shadow-[var(--shadow-card)]"
        style={{ color: tone }}
      >
        <Icon size={20} aria-hidden />
      </span>
      <span className="absolute right-5 top-5 font-mono text-xs text-subtle">{pad(index + 1)}</span>
    </div>
  );
}

/** Picks the best artwork the project has: screenshot → live workflow → plain. */
export function ProjectArt({ project, index, className, frame }) {
  const { cover, architecture, icon, tone } = project;
  if (cover) return <ShowcaseArt cover={cover} tone={tone} className={className} frame={frame} />;
  if (architecture.length > 1) return <PipelineArt steps={architecture} icon={icon} tone={tone} index={index} className={className} />;
  return <PlaceholderArt icon={icon} tone={tone} index={index} className={className} />;
}

/** Links shown at the foot of a card or flagship row. */
export function ProjectLinks({ project, primary = false }) {
  const { title, github, demo } = project;
  return (
    <div className="flex items-center gap-2">
      <ProjectPageLink
        project={project}
        className={`btn ${primary ? "btn-primary" : "btn-ghost"} flex-1 !py-2 text-sm sm:flex-none`}
        aria-label={`Read the ${project.shortTitle || title} case study`}
      >
        Read case study
        <ArrowUpRight size={15} aria-hidden className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
      </ProjectPageLink>
      {demo && (
        <a href={demo} target="_blank" rel="noopener noreferrer" className="icon-btn" aria-label={`${title}: live demo`} title="Live demo">
          <ExternalLink size={16} aria-hidden />
        </a>
      )}
      {github && (
        <a href={github} target="_blank" rel="noopener noreferrer" className="icon-btn" aria-label={`${title} on GitHub`} title="Source on GitHub">
          <FaGithub aria-hidden />
        </a>
      )}
    </div>
  );
}

/** Case-study tier card: one outcome line, one proof point, three tools. */
export default function ProjectCard({ project, index }) {
  const { title, shortTitle, tagline, overview, category, status, impact, tech, tone } = project;
  const metric = impact[0];

  return (
    <article
      style={{ "--tone": tone }}
      className="project-card group flex h-full flex-col overflow-hidden transition-transform duration-300 hover:-translate-y-1"
    >
      <div className="border-b border-line">
        <ProjectArt project={project} index={index} />
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <p className="font-mono text-[0.68rem] uppercase tracking-wider" style={{ color: tone }}>
            {category}
          </p>
          <StatusBadge status={status} />
        </div>
        <h3 className="mt-2 text-lg font-semibold leading-snug text-ink">{shortTitle || title}</h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">{tagline || overview}</p>

        {metric && (
          <p className="mt-4 flex items-baseline gap-2 border-l-2 pl-3" style={{ borderColor: tone }}>
            <span className="text-xl font-semibold tracking-tight" style={{ color: tone }}>
              {metric.value}
            </span>
            <span className="text-xs text-subtle">{metric.label}</span>
          </p>
        )}

        <div className="flex-1" />

        {tech.length > 0 && (
          <ul className="mt-5 flex flex-wrap gap-1.5" aria-label="Main tools">
            {tech.slice(0, 3).map((t) => (
              <li key={t} className="chip !px-2.5 !py-1 !text-[0.72rem]">
                {t}
              </li>
            ))}
            {tech.length > 3 && <li className="chip !px-2.5 !py-1 !text-[0.72rem] text-subtle">+{tech.length - 3}</li>}
          </ul>
        )}

        <div className="mt-5 border-t border-line pt-4">
          <ProjectLinks project={project} />
        </div>
      </div>
    </article>
  );
}
