import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  Briefcase,
  Code2,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  Mail,
  Send,
  X,
} from 'lucide-react';
import { HeroStat, NavSectionId } from '../data/resumeData';
import { usePortfolio } from '../context/PortfolioContext';
import { ServerSkylineBackdrop } from './TechIcons';
import { HeroDevOpsVisual } from './HeroDevOpsVisual';
import { PdfCanvasViewer } from './PdfCanvasViewer';
import { buildAnimatedNameWords } from '../utils/portfolioLogic';
import { downloadFileSafely, openFileInNewTabSafely } from '../utils/mediaUtils';

interface HeroSectionProps {
  onNavigate: (sectionId: NavSectionId) => void;
  onSelectStackSkill: (skillCategoryTitle: string) => void;
}

function StatIcon({ icon }: { icon: HeroStat['icon'] }) {
  switch (icon) {
    case 'briefcase':
      return <Briefcase className="h-6 w-6 text-sky-400 shrink-0" aria-hidden="true" />;
    case 'servers':
      return <Code2 className="h-6 w-6 text-sky-400 shrink-0" aria-hidden="true" />;
    case 'graduation':
      return <GraduationCap className="h-6 w-6 text-indigo-300 shrink-0" aria-hidden="true" />;
    case 'award':
      return <Award className="h-6 w-6 text-violet-300 shrink-0" aria-hidden="true" />;
  }
}

export function HeroSection({ onNavigate, onSelectStackSkill }: HeroSectionProps) {
  const { publicContent } = usePortfolio();
  const { settings, heroStats, heroStackTiles } = publicContent;

  const [resumeOpen, setResumeOpen] = useState(false);
  const [hoveredCta, setHoveredCta] = useState<'projects' | 'contact' | 'resume' | null>(null);
  const [nameAnimCycle, setNameAnimCycle] = useState(0);
  const highlightedCta = hoveredCta ?? 'projects';
  const animatedNameWords = buildAnimatedNameWords(settings.fullName, 340);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      setNameAnimCycle((prev) => prev + 1);
    }, 5800);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!resumeOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setResumeOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [resumeOpen]);

  return (
    <section
      id="home"
      className="hero-cosmic-bg relative overflow-x-clip overflow-y-visible pt-2 pb-4 sm:pt-5 sm:pb-10 lg:flex lg:min-h-[clamp(620px,calc(100vh-115px),785px)] lg:flex-col lg:pt-0 lg:pb-6"
    >
      {/* Subtle Cosmic Starfield Particles */}
      <div
        className="pointer-events-none absolute inset-0 opacity-45"
        aria-hidden="true"
      >
        <span className="absolute left-[8%] top-[18%] h-1 w-1 rounded-full bg-sky-200/80" />
        <span className="absolute left-[22%] top-[10%] h-1.5 w-1.5 rounded-full bg-indigo-200/60" />
        <span className="absolute left-[46%] top-[14%] h-1 w-1 rounded-full bg-white/75" />
        <span className="absolute left-[54%] top-[28%] h-1.5 w-1.5 rounded-full bg-sky-300/70" />
        <span className="absolute right-[24%] top-[12%] h-1 w-1 rounded-full bg-fuchsia-200/80" />
        <span className="absolute right-[9%] top-[22%] h-1.5 w-1.5 rounded-full bg-sky-200/60" />
        <span className="absolute left-[37%] bottom-[26%] h-1 w-1 rounded-full bg-cyan-200/70" />
      </div>

      {/* Soft Horizon Cloud & Server Backdrop on Bottom Right */}
      <div
        className="pointer-events-none absolute right-4 bottom-4 hidden h-44 w-[350px] opacity-55 lg:block"
        aria-hidden="true"
      >
        <ServerSkylineBackdrop />
      </div>

      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#071133] via-[#0c1d59]/45 to-transparent sm:h-24"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto w-full max-w-[1340px] px-4 sm:px-6 lg:flex lg:flex-1 lg:flex-col lg:justify-between lg:px-8">
        {/* Main Hero Split */}
        <div className="relative grid grid-cols-1 items-center gap-8 sm:gap-10 lg:flex-1 lg:grid-cols-12 lg:items-stretch lg:gap-6">
          {/* Mobile Background Layer: DevOps Cloud & Servers behind hero copy */}
          <div
            aria-hidden="true"
            className="hero-mobile-bg-wrap pointer-events-none absolute -inset-x-4 top-6 bottom-0 z-0 flex items-center justify-center lg:hidden"
          >
            <div className="hero-mobile-bg-visual w-full max-w-[440px] opacity-[0.24]">
              <HeroDevOpsVisual
                heroStackTiles={heroStackTiles}
                onSelectStackSkill={onSelectStackSkill}
                decorative
              />
            </div>
            <div className="hero-mobile-readability-scrim absolute inset-0" />
          </div>

          {/* Left Column: Intro, Name, Bio, CTAs */}
          <div className="relative z-10 min-w-0 w-full overflow-visible py-2 lg:col-span-6 lg:self-center lg:py-4 lg:pr-2 xl:py-5">
            {settings.availability.trim() && (
              <div className="mb-5 inline-flex max-w-full flex-wrap items-center gap-2.5 rounded-full border border-emerald-400/35 bg-emerald-950/45 px-4 py-1.5 text-xs font-medium text-emerald-300 backdrop-blur-sm sm:text-sm xl:mb-6">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" aria-hidden="true" />
                <span>{settings.availability}</span>
              </div>
            )}

            <h1 className="overflow-visible font-extrabold tracking-tight text-white">
              <span className="block text-[clamp(2rem,3.6vw,3.35rem)] leading-[1.18]">
                {settings.heroGreeting}
              </span>
              <span
                aria-label={settings.fullName}
                className="mt-1 flex flex-wrap items-baseline gap-x-[0.26em] overflow-visible py-1.5 pr-1 text-[clamp(2rem,3.75vw,3.55rem)] leading-[1.24]"
              >
                {animatedNameWords.map((item) => (
                  <span
                    key={`${nameAnimCycle}-${item.index}-${item.word}`}
                    style={{
                      animationDelay: `${item.delayMs}ms`,
                      backgroundSize: item.backgroundSize,
                      backgroundPosition: item.backgroundPosition,
                    }}
                    className="hero-name-word inline-block overflow-visible py-0.5 bg-gradient-to-r from-sky-400 via-indigo-300 to-fuchsia-400 bg-clip-text text-transparent"
                  >
                    {item.word}
                  </span>
                ))}
              </span>
              <span className="mt-2 block text-[clamp(1.35rem,2.35vw,2.2rem)] font-bold leading-[1.3] text-white">
                {settings.role}
              </span>
            </h1>

            <p className="mt-5 w-full max-w-[600px] text-[clamp(0.95rem,1.15vw,1.08rem)] leading-[1.7] text-slate-200/90">
              {settings.heroBio}
            </p>

            {/* Primary & Secondary CTAs (glow follows mouse hover/focus) */}
            <div
              onMouseLeave={() => setHoveredCta(null)}
              className="mt-6 flex max-w-full flex-nowrap items-center gap-1 min-[375px]:gap-1.5 sm:mt-8 sm:flex-wrap sm:gap-3.5 xl:mt-9"
            >
              <button
                type="button"
                onClick={() => onNavigate('projects')}
                onMouseEnter={() => setHoveredCta('projects')}
                onFocus={() => setHoveredCta('projects')}
                onBlur={() => setHoveredCta(null)}
                className={`inline-flex min-w-0 items-center justify-center gap-1 whitespace-nowrap rounded-full px-2 py-2 text-[9.5px] font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 min-[375px]:gap-1 min-[375px]:px-2.5 min-[375px]:text-[10.5px] min-[410px]:px-3 min-[410px]:text-[11.5px] sm:gap-2 sm:px-6 sm:py-3.5 sm:text-[15px] cursor-pointer ${
                  highlightedCta === 'projects'
                    ? 'cta-primary-glow border border-transparent'
                    : 'border border-white/35 bg-white/5 backdrop-blur-sm hover:border-sky-300/70'
                }`}
              >
                <Send
                  className={`h-2.5 w-2.5 shrink-0 min-[375px]:h-3 min-[375px]:w-3 sm:h-4 sm:w-4 ${highlightedCta === 'projects' ? 'text-white' : 'text-sky-300'}`}
                  aria-hidden="true"
                />
                <span>{settings.heroPrimaryCta}</span>
                <ArrowRight className="h-2.5 w-2.5 shrink-0 min-[375px]:h-3 min-[375px]:w-3 sm:h-4 sm:w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('contact')}
                onMouseEnter={() => setHoveredCta('contact')}
                onFocus={() => setHoveredCta('contact')}
                onBlur={() => setHoveredCta(null)}
                className={`inline-flex min-w-0 items-center justify-center gap-1 whitespace-nowrap rounded-full px-2 py-2 text-[9.5px] font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 min-[375px]:gap-1.5 min-[375px]:px-2.5 min-[375px]:text-[10.5px] min-[410px]:px-3 min-[410px]:text-[11.5px] sm:gap-2 sm:px-5 sm:py-3.5 sm:text-[15px] cursor-pointer ${
                  highlightedCta === 'contact'
                    ? 'cta-primary-glow border border-transparent'
                    : 'border border-white/35 bg-white/5 backdrop-blur-sm hover:border-sky-300/70'
                }`}
              >
                <Mail
                  className={`h-2.5 w-2.5 shrink-0 min-[375px]:h-3 min-[375px]:w-3 sm:h-4 sm:w-4 ${highlightedCta === 'contact' ? 'text-white' : 'text-sky-300'}`}
                  aria-hidden="true"
                />
                <span>{settings.heroSecondaryCta}</span>
              </button>

              <button
                type="button"
                onClick={() => setResumeOpen(true)}
                onMouseEnter={() => setHoveredCta('resume')}
                onFocus={() => setHoveredCta('resume')}
                onBlur={() => setHoveredCta(null)}
                className={`inline-flex min-w-0 items-center justify-center gap-1 whitespace-nowrap rounded-full px-2 py-2 text-[9.5px] font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 min-[375px]:gap-1.5 min-[375px]:px-2.5 min-[375px]:text-[10.5px] min-[410px]:px-3 min-[410px]:text-[11.5px] sm:gap-2 sm:px-5 sm:py-3.5 sm:text-[15px] cursor-pointer ${
                  highlightedCta === 'resume'
                    ? 'cta-primary-glow border border-transparent'
                    : 'border border-white/35 bg-white/5 backdrop-blur-sm hover:border-sky-300/70'
                }`}
              >
                <FileText
                  className={`h-2.5 w-2.5 shrink-0 min-[375px]:h-3 min-[375px]:w-3 sm:h-4 sm:w-4 ${highlightedCta === 'resume' ? 'text-white' : 'text-sky-300'}`}
                  aria-hidden="true"
                />
                <span>{settings.heroResumeCta}</span>
              </button>
            </div>
          </div>

          {/* Desktop Right Column: Glowing DevOps Cloud, Server Cluster & Floating Stack Tiles */}
          <div className="hidden min-w-0 w-full lg:col-span-6 lg:self-center lg:flex lg:items-center lg:justify-center lg:py-2">
            <HeroDevOpsVisual
              heroStackTiles={heroStackTiles}
              onSelectStackSkill={onSelectStackSkill}
            />
          </div>
        </div>

        {/* Full-Width Bottom KPI Strip (Tablet & Desktop only; hidden on mobile) */}
        {heroStats.length > 0 && (
          <div className="glass-kpi-bar relative z-20 mt-8 hidden rounded-2xl px-2 py-2.5 sm:mt-10 sm:block sm:px-3 sm:py-3.5 lg:mt-4">
            <div className="grid grid-cols-1 divide-y divide-white/15 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
              {heroStats.map((stat) => (
                <div
                  key={stat.id}
                  className="flex items-center gap-3 px-3.5 py-3 sm:justify-center lg:justify-start xl:gap-3.5 xl:px-4"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 border border-sky-400/25">
                    <StatIcon icon={stat.icon} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-lg font-bold tracking-tight text-white tabular-nums xl:text-xl">
                      {stat.value}
                    </div>
                    <div className="text-xs font-medium leading-snug text-slate-300/90 xl:text-[13px]">
                      {stat.label}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Inline Resume Viewer Modal */}
      {resumeOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="resume-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setResumeOpen(false)}
        >
          <div
            className="flex h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0b1947] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
              <div>
                <h2
                  id="resume-modal-title"
                  className="text-base font-bold text-white sm:text-lg"
                >
                  {settings.fullName} — Resume
                </h2>
                <p className="text-xs text-slate-400">
                  {settings.role} · {settings.location}
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => openFileInNewTabSafely(settings.resumePdfUrl)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
                >
                  <span>Open Tab</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void downloadFileSafely(
                      settings.resumePdfUrl,
                      settings.resumeFileName || 'MD_Shagor_Islam_DevOps_Resume_2026.pdf',
                      '.pdf',
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-400 transition-colors cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setResumeOpen(false)}
                  aria-label="Close resume viewer"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-200 hover:bg-white/15 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="min-h-0 flex-1 bg-[#050d28]">
              <PdfCanvasViewer
                url={settings.resumePdfUrl}
                fileName={settings.resumeFileName}
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
