import React, { useState } from 'react';
import {
  ArrowUpRight,
  ExternalLink,
  Server,
} from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { buildProjectArchitectureHref } from '../utils/portfolioLogic';

export function ProjectsSection() {
  const { publicContent } = usePortfolio();
  const { settings, projects } = publicContent;
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  return (
    <section
      id="projects"
      className="border-t border-white/10 bg-[#071133] py-9 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="w-full">
          <p className="text-sm font-semibold tracking-wide text-sky-400">
            {settings.projectsEyebrow}
          </p>
          <h2 className="mt-2 text-[17px] font-bold tracking-tight text-white leading-snug sm:text-2xl lg:text-[24px] xl:text-[30px] lg:whitespace-nowrap text-balance">
            {settings.projectsTitle}
          </h2>
        </div>

        {/* Projects Grid */}
        {projects.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-white/10 bg-[#0b1947]/70 p-10 text-center text-sm text-slate-400">
            No projects published yet.
          </div>
        ) : (
          <div
            data-testid="projects-grid"
            className="mt-6 grid grid-cols-1 gap-5 sm:mt-10 sm:gap-6 md:grid-cols-2 lg:grid-cols-3"
          >
            {projects.map((project) => (
              <article
                key={project.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0b1947]/85 transition-all duration-200 hover:-translate-y-1 hover:border-sky-400/45"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-gradient-to-br from-[#0e266d] via-[#17286e] to-[#2e1e6b]">
                  {project.image && !failedImages[project.image] ? (
                    (() => {
                      const imgUrl = project.image;
                      return (
                        <img
                          src={imgUrl}
                          alt={`${project.title} architecture visual`}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [imgUrl]: true }))
                          }
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      );
                    })()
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

                <div className="flex flex-1 flex-col p-5 xl:p-5">
                  <div className="text-xs font-medium text-sky-300">
                    {project.category}
                  </div>

                  <h3
                    title={project.title}
                    className="mt-1.5 text-lg font-bold text-white leading-snug lg:text-[12px] xl:text-[12.5px] lg:tracking-[-0.015em] lg:whitespace-nowrap lg:truncate"
                  >
                    {project.title}
                  </h3>

                  <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                    {project.summary}
                  </p>

                  <div
                    title={project.stack.slice(0, 4).join(' · ')}
                    className="mt-4 truncate whitespace-nowrap text-[11px] tracking-[-0.01em] text-slate-400"
                  >
                    {project.stack.slice(0, 4).join(' · ')}
                  </div>

                  <div className="mt-5 flex flex-nowrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                    <a
                      href={buildProjectArchitectureHref(project.id)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-sky-300 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded"
                    >
                      <span>View Architecture</span>
                      <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </a>

                    {project.repoUrl && (
                      <a
                        href={project.repoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-medium text-slate-400 transition-colors hover:text-slate-200"
                      >
                        <span>GitHub</span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
