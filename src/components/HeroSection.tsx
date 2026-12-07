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
import { ServerSkylineBackdrop, StackLogoIcon } from './TechIcons';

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
  const highlightedCta = hoveredCta ?? 'projects';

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
      className="hero-cosmic-bg relative overflow-x-clip overflow-y-visible pt-6 pb-8 sm:pt-8 sm:pb-10 lg:flex lg:min-h-[calc(100vh-67px)] lg:flex-col lg:pt-4 lg:pb-6"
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
        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#071133] via-[#0c1d59]/45 to-transparent"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto w-full max-w-[1340px] px-4 sm:px-6 lg:flex lg:flex-1 lg:flex-col lg:justify-between lg:px-8">
        {/* Main Hero Split */}
        <div className="grid grid-cols-1 items-center gap-8 sm:gap-10 lg:flex-1 lg:grid-cols-12 lg:items-stretch lg:gap-6">
          {/* Left Column: Intro, Name, Bio, CTAs */}
          <div className="min-w-0 w-full overflow-visible py-2 lg:col-span-6 lg:self-center lg:py-8 lg:pr-2 xl:py-10">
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
              <span className="mt-1 block overflow-visible py-1.5 pr-1 text-[clamp(2rem,3.75vw,3.55rem)] leading-[1.24] bg-gradient-to-r from-sky-400 via-indigo-300 to-fuchsia-400 bg-clip-text text-transparent">
                {settings.fullName}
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
              className="mt-7 flex flex-wrap items-center gap-3 sm:mt-8 sm:gap-3.5 xl:mt-9"
            >
              <button
                type="button"
                onClick={() => onNavigate('projects')}
                onMouseEnter={() => setHoveredCta('projects')}
                onFocus={() => setHoveredCta('projects')}
                onBlur={() => setHoveredCta(null)}
                className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 py-3 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 sm:px-6 sm:py-3.5 sm:text-[15px] cursor-pointer ${
                  highlightedCta === 'projects'
                    ? 'cta-primary-glow border border-transparent'
                    : 'border border-white/35 bg-white/5 backdrop-blur-sm hover:border-sky-300/70'
                }`}
              >
                <Send
                  className={`h-4 w-4 shrink-0 ${highlightedCta === 'projects' ? 'text-white' : 'text-sky-300'}`}
                  aria-hidden="true"
                />
                <span>{settings.heroPrimaryCta}</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('contact')}
                onMouseEnter={() => setHoveredCta('contact')}
                onFocus={() => setHoveredCta('contact')}
                onBlur={() => setHoveredCta(null)}
                className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 py-3 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 sm:py-3.5 sm:text-[15px] cursor-pointer ${
                  highlightedCta === 'contact'
                    ? 'cta-primary-glow border border-transparent'
                    : 'border border-white/35 bg-white/5 backdrop-blur-sm hover:border-sky-300/70'
                }`}
              >
                <Mail
                  className={`h-4 w-4 shrink-0 ${highlightedCta === 'contact' ? 'text-white' : 'text-sky-300'}`}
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
                className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 py-3 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 sm:py-3.5 sm:text-[15px] cursor-pointer ${
                  highlightedCta === 'resume'
                    ? 'cta-primary-glow border border-transparent'
                    : 'border border-white/35 bg-white/5 backdrop-blur-sm hover:border-sky-300/70'
                }`}
              >
                <FileText
                  className={`h-4 w-4 shrink-0 ${highlightedCta === 'resume' ? 'text-white' : 'text-sky-300'}`}
                  aria-hidden="true"
                />
                <span>{settings.heroResumeCta}</span>
              </button>
            </div>
          </div>

          {/* Right Column: Portrait Illustration + Upper-Aligned 2x4 Glass Tech Stack Grid */}
          <div className="min-w-0 w-full lg:col-span-6 lg:self-stretch flex flex-col justify-end">
            <div className="relative flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:justify-center sm:gap-8 lg:h-full lg:items-end lg:justify-end lg:gap-3 xl:gap-4">
              {/* Portrait with Soft Radial Orb & Edge Blend */}
              <div className="relative flex w-60 max-w-full shrink-0 items-end justify-center sm:w-68 lg:w-[clamp(245px,25vw,375px)] min-[1400px]:w-[390px] lg:-mb-8 xl:-mb-10">
                <div
                  className="pointer-events-none absolute top-12 h-56 w-56 rounded-full bg-gradient-to-tr from-cyan-400/50 via-indigo-500/45 to-fuchsia-500/50 blur-2xl lg:top-16 xl:h-72 xl:w-72"
                  aria-hidden="true"
                />
                <img
                  src={settings.heroPortraitUrl}
                  alt={`Illustration of ${settings.fullName}, ${settings.role}`}
                  referrerPolicy="no-referrer"
                  className="hero-portrait-mask relative z-10 w-full h-auto max-h-[340px] object-cover object-top sm:max-h-[380px] lg:h-[clamp(440px,70vh,650px)] lg:max-h-none"
                />
              </div>

              {/* 2x4 Glassmorphic Tech Stack Grid (starts at eye/shoulder level above skyline) */}
              <div
                aria-label="Core DevOps technologies"
                className="relative z-10 grid w-full max-w-[244px] grid-cols-2 gap-3 sm:w-[232px] shrink-0 lg:self-start lg:mt-[72px] lg:w-[clamp(174px,16.5vw,224px)] lg:gap-2.5 xl:mt-[92px] xl:gap-3"
              >
                {heroStackTiles.map((tile) => {
                  const showLabel =
                    typeof tile.showLabel === 'boolean'
                      ? tile.showLabel
                      : tile.iconKey === 'docker' ||
                        tile.iconKey === 'grafana' ||
                        tile.iconKey === 'terraform';

                  return (
                    <button
                      key={tile.id}
                      type="button"
                      onClick={() => onSelectStackSkill(tile.targetSkillCategory)}
                      aria-label={`Explore ${tile.label} skills`}
                      title={`Explore ${tile.label} skills`}
                      className="glass-stack-tile group flex min-h-[72px] flex-col items-center justify-center gap-1 rounded-2xl px-1.5 py-2.5 text-center transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-300/60 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 cursor-pointer lg:min-h-[70px] xl:min-h-[82px]"
                    >
                      <StackLogoIcon iconKey={tile.iconKey} />
                      {showLabel && (
                        <span className="text-[11px] font-medium leading-tight text-slate-200/95 group-hover:text-white xl:text-xs">
                          {tile.label}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width Bottom KPI Strip */}
        {heroStats.length > 0 && (
          <div className="glass-kpi-bar relative z-20 mt-8 rounded-2xl px-2 py-2.5 sm:mt-10 lg:mt-4 sm:px-3 sm:py-3.5">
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
                <a
                  href={settings.resumePdfUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/15 hover:text-white transition-colors"
                >
                  <span>Open Tab</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
                <a
                  href={settings.resumePdfUrl}
                  download={settings.resumeFileName || 'MD_Shagor_Islam_DevOps_Resume_2026.pdf'}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-400 transition-colors"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download PDF</span>
                </a>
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

            <div className="flex-1 bg-[#071133]">
              <iframe
                src={settings.resumePdfUrl}
                title={`${settings.fullName} Resume PDF`}
                className="h-full w-full border-0"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
