import React, { useState } from 'react';
import { Briefcase, Calendar, MapPin } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';

export function ExperienceSection() {
  const { publicContent } = usePortfolio();
  const { settings, experiences } = publicContent;
  const [selectedExpId, setSelectedExpId] = useState<string>(experiences[0]?.id ?? '');

  const selectedExp =
    experiences.find((item) => item.id === selectedExpId) ?? experiences[0] ?? null;

  return (
    <section
      id="experience"
      className="border-t border-white/10 bg-[#09153f] py-9 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="w-full">
          <p className="text-sm font-semibold tracking-wide text-sky-400">
            {settings.experienceEyebrow}
          </p>
          <h2 className="mt-2 text-base font-bold tracking-tight text-white leading-snug sm:text-2xl lg:text-[23px] xl:text-[26px] xl:whitespace-nowrap">
            {settings.experienceTitle}
          </h2>
        </div>

        {experiences.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-white/10 bg-[#0b1947]/70 p-8 text-center text-sm text-slate-400">
            No experience entries published yet.
          </div>
        ) : (
          <>
            {/* Mobile Sequential Experience Stack (< lg) */}
            <div data-testid="experience-mobile-list" className="mt-5 space-y-3.5 sm:mt-8 sm:space-y-4 lg:hidden">
              {experiences.map((exp, idx) => (
                <article
                  key={exp.id}
                  className={`rounded-2xl border p-5 ${
                    idx === 0
                      ? 'border-sky-400/45 bg-[#102464]/80'
                      : 'border-white/10 bg-[#0b1947]/85'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-300 tabular-nums">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      {exp.period}
                    </span>
                    {exp.badgeText && (
                      <span
                        className={`text-xs font-semibold ${
                          exp.badgeTone === 'emerald'
                            ? 'text-emerald-300'
                            : 'text-sky-300'
                        }`}
                      >
                        {exp.badgeText}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2 text-lg font-bold text-white leading-snug">
                    {exp.role}
                  </h3>

                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300">
                    <span className="inline-flex items-center gap-1.5 font-medium text-sky-300">
                      <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                      {exp.company}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      {exp.location}
                    </span>
                  </div>

                  {exp.tags.length > 0 && (
                    <div className="mt-3 border-t border-white/10 pt-3 text-[11px] font-medium leading-relaxed text-slate-400">
                      {exp.tags.join(' · ')}
                    </div>
                  )}

                  {exp.highlights.length > 0 && (
                    <ul className="mt-3.5 space-y-2.5">
                      {exp.highlights.map((bullet, bulletIdx) => (
                        <li
                          key={bulletIdx}
                          className="flex items-start gap-2.5 text-[13px] leading-relaxed text-slate-200"
                        >
                          <span
                            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-400"
                            aria-hidden="true"
                          />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              ))}
            </div>

            {/* Desktop Tabbed Experience View (>= lg) */}
            <div className="mt-10 hidden gap-8 lg:grid lg:grid-cols-12 lg:items-stretch">
              {/* Role & Training Selector List */}
              <div
                role="tablist"
                aria-label="Work experience roles and certifications"
                className="flex flex-col justify-between gap-3.5 lg:col-span-4"
              >
                {experiences.map((exp) => {
                  const isSelected = selectedExp ? exp.id === selectedExp.id : false;
                  return (
                    <button
                      key={exp.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setSelectedExpId(exp.id)}
                      className={`flex-1 rounded-2xl border p-5 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer ${
                        isSelected
                          ? 'border-sky-400/50 bg-[#102464] shadow-[0_8px_28px_rgba(37,99,235,0.22)]'
                          : 'border-white/10 bg-[#0b1947]/65 hover:border-white/25 hover:bg-[#0e2058]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-sky-300 tabular-nums">
                          {exp.period}
                        </span>
                        {exp.badgeText && (
                          <span
                            className={`text-xs font-semibold ${
                              exp.badgeTone === 'emerald'
                                ? 'text-emerald-300'
                                : 'text-sky-300'
                            }`}
                          >
                            {exp.badgeText}
                          </span>
                        )}
                      </div>
                      <div className="mt-1.5 text-base font-bold text-white">
                        {exp.role}
                      </div>
                      <div className="mt-0.5 text-sm text-slate-300">
                        {exp.company}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Active Role Full Details */}
              {selectedExp && (
                <div
                  role="tabpanel"
                  aria-label={`${selectedExp.role} at ${selectedExp.company}`}
                  className="rounded-2xl border border-white/10 bg-[#0b1947]/85 p-6 sm:p-8 lg:col-span-8"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
                    <div>
                      <h3 className="text-2xl font-bold text-white">
                        {selectedExp.role}
                      </h3>
                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-300">
                        <span className="inline-flex items-center gap-1.5 font-medium text-sky-300">
                          <Briefcase className="h-4 w-4" aria-hidden="true" />
                          {selectedExp.company}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-4 w-4 text-slate-400" aria-hidden="true" />
                          {selectedExp.location}
                        </span>
                        <span className="inline-flex items-center gap-1.5 tabular-nums">
                          <Calendar className="h-4 w-4 text-slate-400" aria-hidden="true" />
                          {selectedExp.period}
                        </span>
                      </div>
                    </div>
                  </div>

                  {selectedExp.tags.length > 0 && (
                    <div className="mt-4 text-xs font-medium text-slate-400">
                      {selectedExp.tags.join(' · ')}
                    </div>
                  )}

                  <ul className="mt-6 space-y-3">
                    {selectedExp.highlights.map((bullet, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-3 text-sm leading-relaxed text-slate-200 sm:text-[15px]"
                      >
                        <span
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-400"
                          aria-hidden="true"
                        />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
