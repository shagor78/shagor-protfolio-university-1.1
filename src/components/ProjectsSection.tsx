import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  ExternalLink,
  Layers,
  Server,
  X,
} from 'lucide-react';
import { ProjectItem } from '../data/resumeData';
import { usePortfolio } from '../context/PortfolioContext';

export function ProjectsSection() {
  const { publicContent } = usePortfolio();
  const { settings, projects } = publicContent;
  const allLabel = settings.projectsAllLabel || 'All';

  const [selectedCategory, setSelectedCategory] = useState<string>(allLabel);
  const [activeProject, setActiveProject] = useState<ProjectItem | null>(null);

  const categories = useMemo(
    () => [allLabel, ...Array.from(new Set(projects.map((p) => p.category).filter(Boolean)))],
    [allLabel, projects],
  );

  useEffect(() => {
    if (!categories.includes(selectedCategory)) {
      setSelectedCategory(allLabel);
    }
  }, [categories, selectedCategory, allLabel]);

  useEffect(() => {
    if (!activeProject) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveProject(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeProject]);

  const visibleProjects =
    selectedCategory === allLabel
      ? projects
      : projects.filter((p) => p.category === selectedCategory);

  return (
    <section
      id="projects"
      className="border-t border-white/10 bg-[#071133] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold tracking-wide text-sky-400">
              {settings.projectsEyebrow}
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl text-balance">
              {settings.projectsTitle}
            </h2>
          </div>

          {/* Interactive Category Filter Bar */}
          <div
            role="group"
            aria-label="Filter projects by domain"
            className="flex flex-wrap items-center gap-1.5 rounded-xl border border-white/10 bg-[#0b1947]/80 p-1.5"
          >
            {categories.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  aria-pressed={active}
                  className={`whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer ${
                    active
                      ? 'bg-sky-500 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        {/* Projects Grid */}
        {visibleProjects.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-white/10 bg-[#0b1947]/70 p-10 text-center text-sm text-slate-400">
            No projects published in this category yet.
          </div>
        ) : (
          <div
            data-testid="projects-grid"
            className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
          >
            {visibleProjects.map((project) => (
              <article
                key={project.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0b1947]/85 transition-all duration-200 hover:-translate-y-1 hover:border-sky-400/45"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-gradient-to-br from-[#0e266d] via-[#17286e] to-[#2e1e6b]">
                  {project.image ? (
                    <img
                      src={project.image}
                      alt={`${project.title} architecture visual`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col justify-between p-6">
                      <div className="flex items-center justify-between text-xs font-mono text-sky-300/90">
                        <span>{project.category}</span>
                        <Server className="h-5 w-5 text-sky-400" aria-hidden="true" />
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        {project.stack.slice(0, 4).map((tech) => (
                          <div
                            key={tech}
                            className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-mono text-slate-200 truncate"
                          >
                            {tech}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <div className="text-xs font-medium text-sky-300">
                    {project.category}
                  </div>

                  <h3 className="mt-2 text-lg font-bold text-white leading-snug">
                    {project.title}
                  </h3>

                  <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                    {project.summary}
                  </p>

                  <div className="mt-4 text-xs text-slate-400">
                    {project.stack.slice(0, 4).join(' · ')}
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4">
                    <button
                      type="button"
                      onClick={() => setActiveProject(project)}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-300 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded cursor-pointer"
                    >
                      <span>View Architecture</span>
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </button>

                    {project.repoUrl && (
                      <a
                        href={project.repoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 transition-colors hover:text-slate-200"
                      >
                        <span>GitHub</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Project Detail Modal */}
      {activeProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setActiveProject(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/15 bg-[#0b1947] p-6 shadow-2xl sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <div className="text-xs font-medium text-sky-300">
                  {activeProject.category} · Production Architecture
                </div>
                <h3
                  id="project-modal-title"
                  className="mt-1.5 text-xl font-bold text-white sm:text-2xl"
                >
                  {activeProject.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveProject(null)}
                aria-label="Close project architecture details"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-200 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-5 text-sm leading-relaxed text-slate-200 sm:text-base">
              {activeProject.summary}
            </p>

            <div className="mt-5 rounded-xl border border-emerald-400/25 bg-emerald-950/35 px-4 py-3 text-sm text-emerald-200">
              <span className="font-semibold text-emerald-300">Outcome: </span>
              {activeProject.impact}
            </div>

            {activeProject.architectureHighlights.length > 0 && (
              <div className="mt-6">
                <h4 className="flex items-center gap-2 text-sm font-bold text-white">
                  <Layers className="h-4 w-4 text-sky-400" aria-hidden="true" />
                  Implementation Highlights
                </h4>
                <ul className="mt-3 space-y-2.5">
                  {activeProject.architectureHighlights.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-300"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-sky-400"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {activeProject.deliverables.length > 0 && (
              <div className="mt-6">
                <h4 className="text-sm font-bold text-white">Key Deliverables</h4>
                <ul className="mt-2.5 space-y-1.5 text-sm text-slate-300">
                  {activeProject.deliverables.map((del) => (
                    <li key={del}>· {del}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-6 border-t border-white/10 pt-5 flex flex-wrap items-center justify-between gap-4">
              <div className="text-xs text-slate-400">
                {activeProject.stack.join(' · ')}
              </div>
              <button
                type="button"
                onClick={() => setActiveProject(null)}
                className="rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-400 transition-colors cursor-pointer"
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
