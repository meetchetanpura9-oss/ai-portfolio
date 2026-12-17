import { useRef } from "react";
import { motion } from "framer-motion";
import { Target, Wrench } from "lucide-react";
import useActiveStep from "../hooks/useActiveStep";
import { easePremium } from "../lib/motionVariants";
import { ProjectArt, ProjectLinks, StatusBadge } from "./ProjectCard";

/** Flagship artwork when there is no screenshot: the real workflow as a labelled, numbered trace. */
export function SystemTrace({ steps, icon: Icon, tone }) {
  const ref = useRef(null);
  const { step, running } = useActiveStep(steps.length, ref, 1300);
  return (
    <div
      ref={ref}
      className="relative flex h-full flex-col p-6 sm:p-8"
      style={{ background: `linear-gradient(150deg, color-mix(in srgb, ${tone} 12%, var(--surface-2)), var(--surface-2) 70%)` }}
    >
      <div className="bg-neural-grid absolute inset-0 opacity-60" aria-hidden />
      <div className="relative flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface shadow-[var(--shadow-card)]" style={{ color: tone }}>
          <Icon size={18} aria-hidden />
        </span>
        <p className="font-mono text-[0.68rem] uppercase tracking-wider text-subtle">System trace · {steps.length} steps</p>
      </div>
      <ol className="relative mt-6 flex flex-1 flex-col justify-center">
        {steps.map((s, i) => {
          const active = running && i === step;
          const done = running && i < step;
          return (
            <li key={s} className="relative flex items-center gap-4 py-2.5">
              {i < steps.length - 1 && (
                <span
                  className="absolute left-[0.9rem] top-1/2 h-full w-px transition-colors duration-500"
                  style={{ background: done ? tone : `color-mix(in srgb, ${tone} 25%, var(--line))` }}
                  aria-hidden
                />
              )}
              <span
                className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-mono text-[0.66rem] transition-all duration-500"
                style={{
                  borderColor: active || done ? tone : "var(--line-strong)",
                  background: active ? tone : "var(--surface)",
                  color: active ? "var(--surface)" : done ? tone : "var(--subtle)",
                  boxShadow: active ? `0 0 0 5px color-mix(in srgb, ${tone} 18%, transparent)` : "none",
                }}
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <span
                className="rounded-lg border px-3 py-1.5 text-sm font-medium transition-all duration-500"
                style={{
                  borderColor: active ? `color-mix(in srgb, ${tone} 45%, var(--line))` : "var(--line)",
                  background: active ? "var(--surface)" : "color-mix(in srgb, var(--surface) 60%, transparent)",
                  color: active ? "var(--ink)" : "var(--muted)",
                }}
              >
                {s}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/**
 * Flagship tier: a full-width row — the product on one side, the story on the other.
 * Rows alternate sides on large screens; `reverse` puts the artwork on the right.
 */
export default function FlagshipProject({ project, index, reverse }) {
  const { title, shortTitle, tagline, category, status, problem, solution, impact, tech, tone } = project;

  return (
    <motion.article
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.65, ease: easePremium }}
      style={{ "--tone": tone }}
      className="project-card group grid overflow-hidden lg:grid-cols-[1.1fr_1fr]"
    >
      <div className={`border-b border-line lg:border-b-0 ${reverse ? "lg:order-2 lg:border-l" : "lg:border-r"}`}>
        {!project.cover && project.architecture.length > 1 ? (
          <SystemTrace steps={project.architecture} icon={project.icon} tone={tone} />
        ) : (
          <ProjectArt
            project={project}
            index={index}
            className="h-64 sm:h-80 lg:h-full lg:min-h-[28rem]"
            frame="left-[7%] top-[9%] w-[118%] lg:w-[150%]"
          />
        )}
      </div>

      <div className="flex flex-col p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-3">
          <p className="font-mono text-[0.68rem] uppercase tracking-wider" style={{ color: tone }}>
            {category}
          </p>
          <StatusBadge status={status} />
        </div>

        <h3 className="mt-3 font-display text-2xl font-semibold leading-tight tracking-tight text-ink sm:text-[1.75rem]">
          {shortTitle || title}
        </h3>
        {tagline && <p className="mt-3 text-base leading-relaxed text-muted sm:text-lg">{tagline}</p>}

        {(problem || solution) && (
          <dl className="mt-6 grid gap-4 sm:grid-cols-2">
            {problem && (
              <div>
                <dt className="flex items-center gap-1.5 font-mono text-[0.64rem] uppercase tracking-wider text-subtle">
                  <Target size={12} aria-hidden className="text-brand-rose" /> The problem
                </dt>
                <dd className="mt-1.5 line-clamp-4 text-sm leading-relaxed text-muted">{problem}</dd>
              </div>
            )}
            {solution && (
              <div>
                <dt className="flex items-center gap-1.5 font-mono text-[0.64rem] uppercase tracking-wider text-subtle">
                  <Wrench size={12} aria-hidden style={{ color: tone }} /> What I built
                </dt>
                <dd className="mt-1.5 line-clamp-4 text-sm leading-relaxed text-muted">{solution}</dd>
              </div>
            )}
          </dl>
        )}

        {impact.length > 0 && (
          <ul className="mt-6 grid grid-cols-3 gap-3 border-y border-line py-4" aria-label="Results">
            {impact.slice(0, 3).map((m) => (
              <li key={m.label}>
                <p className="text-xl font-semibold leading-none tracking-tight sm:text-2xl" style={{ color: tone }}>
                  {m.value}
                </p>
                <p className="mt-1.5 text-xs leading-snug text-subtle">{m.label}</p>
              </li>
            ))}
          </ul>
        )}

        {tech.length > 0 && (
          <ul className="mt-5 flex flex-wrap gap-1.5" aria-label="Main tools">
            {tech.slice(0, 6).map((t) => (
              <li key={t} className="chip !px-2.5 !py-1 !text-[0.72rem]">
                {t}
              </li>
            ))}
            {tech.length > 6 && <li className="chip !px-2.5 !py-1 !text-[0.72rem] text-subtle">+{tech.length - 6}</li>}
          </ul>
        )}

        <div className="flex-1" />
        <div className="mt-6">
          <ProjectLinks project={project} primary />
        </div>
      </div>
    </motion.article>
  );
}
