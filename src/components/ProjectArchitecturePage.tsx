import React, { useEffect, useState } from 'react';
import { ArrowLeft, ExternalLink, Server } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';

interface ProjectArchitecturePageProps {
  projectId: string | null;
  onBackToProjects: () => void;
}

export function ProjectArchitecturePage({
  projectId,
  onBackToProjects,
}: ProjectArchitecturePageProps) {
  const { publicContent } = usePortfolio();
  const { projects, settings } = publicContent;
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);

  const project = projects.find((item) => item.id === projectId) ?? null;

  useEffect(() => {
    const previousTitle = document.title;
    if (project) {
      document.title = `${project.title} — ${settings.fullName}`;
    } else {
      document.title = `Architecture Details — ${settings.fullName}`;
    }
    return () => {
      document.title = previousTitle;
    };
  }, [project, settings.fullName]);

  if (!project) {
    return (
      <section
        data-testid="project-architecture-page"
        className="min-h-[82vh] bg-[#071133] py-14 sm:py-20"
      >
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <div className="rounded-2xl border border-white/10 bg-[#0b1947]/80 p-8 text-center sm:p-12">
            <h1 className="text-2xl font-bold text-white">Architecture Note Not Found</h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              The requested project architecture could not be found or is no longer published.
            </p>
            <button
              type="button"
              onClick={onBackToProjects}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-400 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to Projects</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <article
      data-testid="project-architecture-page"
      className="min-h-[84vh] bg-[#071133] py-8 sm:py-12"
    >
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        {/* Minimal Top Action Row */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToProjects}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-sky-400/50 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
            <span>Back to Projects</span>
          </button>

          {project.repoUrl && (
            <a
              href={project.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-sky-400/50 hover:bg-white/10 hover:text-white"
            >
              <span>View on GitHub</span>
              <ExternalLink className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
            </a>
          )}
        </div>

        {/* Top Editorial Visual Banner */}
        <div className="overflow-hidden rounded-xl border border-white/10 bg-gradient-to-br from-[#0e266d] via-[#17286e] to-[#2e1e6b] shadow-xl">
          {project.image && failedImageUrl !== project.image ? (
            <img
              src={project.image}
              alt={`${project.title} architecture visual`}
              referrerPolicy="no-referrer"
              onError={() => setFailedImageUrl(project.image ?? null)}
              className="aspect-[16/9] w-full object-cover"
            />
          ) : (
            <div className="flex aspect-[16/9] w-full flex-col justify-between p-6 sm:p-10">
              <div className="flex items-center justify-between text-xs font-mono text-sky-300 sm:text-sm">
                <span>{project.category} · Architecture Blueprint</span>
                <Server className="h-6 w-6 text-sky-300" aria-hidden="true" />
              </div>

              <div>
                <div className="text-xl font-extrabold tracking-tight text-white sm:text-3xl text-balance">
                  {project.title}
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {project.stack.slice(0, 6).map((tech) => (
                    <div
                      key={tech}
                      className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-mono text-slate-200 truncate"
                    >
                      {tech}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Clean Editorial Title & Lead Section */}
        <header className="mt-8">
          <div className="text-xs font-semibold tracking-wide text-sky-400 sm:text-sm">
            {project.category} · Production Architecture
          </div>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-4xl text-balance">
            {project.title}
          </h1>
          <p className="mt-4 text-base leading-[1.75] text-slate-200 sm:text-[17px]">
            {project.summary}
          </p>
          <p className="mt-3 text-base leading-[1.75] text-slate-300">
            <span className="font-semibold text-white">Outcome: </span>
            {project.impact}
          </p>
        </header>

        {/* Bulleted Implementation Highlights */}
        {project.architectureHighlights.length > 0 && (
          <section className="mt-8">
            <h2 className="text-base font-normal leading-relaxed text-slate-200 sm:text-[17px]">
              Here is how this production architecture is structured and automated:
            </h2>
            <ul className="mt-4 list-disc space-y-3 pl-6 text-base leading-[1.7] text-slate-300 marker:text-sky-400">
              {project.architectureHighlights.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </section>
        )}

        {/* Bulleted Key Deliverables */}
        {project.deliverables.length > 0 && (
          <section className="mt-9">
            <h2 className="text-lg font-bold tracking-tight text-white sm:text-xl">
              Key Deliverables
            </h2>
            <ul className="mt-3 list-disc space-y-2.5 pl-6 text-base leading-[1.7] text-slate-300 marker:text-sky-400">
              {project.deliverables.map((deliverable) => (
                <li key={deliverable}>{deliverable}</li>
              ))}
            </ul>
          </section>
        )}

        {/* Quiet Stack Summary & Return Footer */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6">
          <div className="text-xs leading-relaxed text-slate-400 sm:text-sm">
            {project.stack.join(' · ')}
          </div>
          <button
            type="button"
            onClick={onBackToProjects}
            className="inline-flex items-center gap-2 rounded-full bg-sky-500 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-sky-400 cursor-pointer sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Projects</span>
          </button>
        </div>
      </div>
    </article>
  );
}
