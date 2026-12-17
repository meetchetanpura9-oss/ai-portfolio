import { useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, ExternalLink } from "lucide-react";
import { FaGithub } from "react-icons/fa";
import { ArchSection } from "./ui/TextEffects";
import { PROJECTS, hasProjectPage } from "../data/projects";
import SectionHeader from "./ui/SectionHeader";
import Reveal from "./ui/Reveal";
import ProjectCard, { ProjectPageLink } from "./ProjectCard";
import FlagshipProject from "./FlagshipProject";
import { takeReturnSection } from "./site/navigation";
import { easePremium } from "../lib/motionVariants";

/** Small mono heading that introduces each tier. */
function TierLabel({ index, children, note }) {
  return (
    <div className="mb-6 flex items-baseline justify-between gap-4 border-b border-line pb-3">
      <h3 className="font-mono text-xs uppercase tracking-wider text-ink">
        <span className="text-subtle">{index} /</span> {children}
      </h3>
      {note && <p className="hidden text-xs text-subtle sm:block">{note}</p>}
    </div>
  );
}

/** Archive tier: one line per project. Rows with a page or a link are actionable; the rest are plain. */
function ArchiveRow({ project }) {
  const { title, shortTitle, category, overview, tech, github, demo, icon: Icon, tone } = project;
  const hasPage = hasProjectPage(project);
  const href = demo || github;

  const body = (
    <>
      <span
        className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-surface sm:flex"
        style={{ color: tone }}
        aria-hidden
      >
        <Icon size={16} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium text-ink">{shortTitle || title}</span>
        {overview && <span className="mt-0.5 block truncate text-sm text-muted">{overview}</span>}
      </span>
      <span className="hidden w-40 shrink-0 font-mono text-[0.68rem] uppercase tracking-wider text-subtle md:block">{category}</span>
      <span className="hidden w-44 shrink-0 truncate text-sm text-muted lg:block">{tech.slice(0, 2).join(" · ")}</span>
      <span className="flex w-6 shrink-0 justify-end text-subtle transition-colors group-hover:text-brand-blue" aria-hidden>
        {hasPage ? <ArrowUpRight size={16} /> : href ? (github && !demo ? <FaGithub /> : <ExternalLink size={15} />) : null}
      </span>
    </>
  );

  const row = "group flex items-center gap-4 px-2 py-4 sm:px-4";
  return (
    <li className="border-b border-line last:border-b-0">
      {hasPage ? (
        <ProjectPageLink project={project} className={`${row} transition-colors hover:bg-surface-2`}>
          {body}
        </ProjectPageLink>
      ) : href ? (
        <a href={href} target="_blank" rel="noopener noreferrer" className={`${row} transition-colors hover:bg-surface-2`}>
          {body}
        </a>
      ) : (
        <div className={row}>{body}</div>
      )}
    </li>
  );
}

const tier = (t) => PROJECTS.filter((p) => p.tier === t);
const FLAGSHIP = tier("flagship");
const CASES = tier("case");
const ARCHIVE = tier("archive");

export default function Projects() {
  // Coming back from a project page (back link or browser Back): land on this section, not the top.
  useEffect(() => {
    if (takeReturnSection() !== "projects") return undefined;
    const id = requestAnimationFrame(() => document.getElementById("projects")?.scrollIntoView({ behavior: "instant" }));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <ArchSection id="projects" aria-labelledby="projects-title" className="section bg-bg-elevated">
      <div className="container-x">
        <SectionHeader
          id="projects-title"
          index="05"
          label="projects"
          title="Selected"
          highlight="work"
          lead="Systems I've designed, built and shipped, from AI agents to business software that runs in production. Each one starts from a real business problem."
        />

        {FLAGSHIP.length > 0 && (
          <div className="mb-16">
            <Reveal>
              <TierLabel index="01" note="Live, with demos you can open">
                Flagship work
              </TierLabel>
            </Reveal>
            <div className="space-y-8">
              {FLAGSHIP.map((p, i) => (
                <FlagshipProject key={p.id} project={p} index={i} reverse={i % 2 === 1} />
              ))}
            </div>
          </div>
        )}

        {CASES.length > 0 && (
          <div className="mb-16">
            <Reveal>
              <TierLabel index="02" note="Problem, workflow and results for each">
                Case studies
              </TierLabel>
            </Reveal>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {CASES.map((p, i) => (
                <motion.div
                  key={p.id}
                  initial={{ opacity: 0, y: 36 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-60px" }}
                  transition={{ duration: 0.6, delay: (i % 2) * 0.08, ease: easePremium }}
                  className="h-full"
                >
                  <ProjectCard project={p} index={FLAGSHIP.length + i} />
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {ARCHIVE.length > 0 && (
          <Reveal>
            <TierLabel index="03" note="More projects, in brief">
              Also built
            </TierLabel>
            <ul className="overflow-hidden rounded-2xl border border-line bg-surface">
              {ARCHIVE.map((p) => (
                <ArchiveRow key={p.id} project={p} />
              ))}
            </ul>
          </Reveal>
        )}
      </div>
    </ArchSection>
  );
}
