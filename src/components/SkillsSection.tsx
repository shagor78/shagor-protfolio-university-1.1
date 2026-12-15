import React from 'react';
import { usePortfolio } from '../context/PortfolioContext';

interface SkillsSectionProps {
  highlightedCategoryTitle: string | null;
}

export function SkillsSection({ highlightedCategoryTitle }: SkillsSectionProps) {
  const { publicContent } = usePortfolio();
  const { settings, skillCategories } = publicContent;

  return (
    <section
      id="skills"
      className="border-t border-white/10 bg-[#09153f] py-9 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="w-full">
          <p className="text-sm font-semibold tracking-wide text-sky-400">
            {settings.skillsEyebrow}
          </p>
          <h2 className="mt-2 text-[17px] font-bold tracking-tight text-white leading-snug sm:text-2xl lg:text-[26px] xl:text-[32px] lg:whitespace-nowrap text-balance">
            {settings.skillsTitle}
          </h2>
        </div>

        {/* Skills Grid or Empty State */}
        {skillCategories.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-white/10 bg-[#0b1947]/70 p-10 text-center">
            <p className="text-base font-semibold text-white">
              No skill categories published yet
            </p>
          </div>
        ) : (
          <div
            data-testid="skills-grid"
            className="mt-6 grid grid-cols-1 gap-4 sm:mt-10 sm:gap-5 md:grid-cols-2 lg:grid-cols-3"
          >
            {skillCategories.map((category) => {
              const isHighlighted = highlightedCategoryTitle === category.title;
              return (
                <div
                  key={category.id}
                  className={`rounded-2xl border p-6 transition-all duration-200 ${
                    isHighlighted
                      ? 'border-sky-400/70 bg-[#112668] shadow-[0_0_24px_rgba(56,189,248,0.2)]'
                      : 'border-white/10 bg-[#0b1947]/85 hover:border-white/25'
                  }`}
                >
                  <div className="text-xs font-medium text-sky-300">
                    {category.group}
                  </div>
                  <h3
                    title={category.title}
                    className="mt-1 text-lg font-bold text-white lg:text-base xl:text-lg lg:whitespace-nowrap lg:truncate"
                  >
                    {category.title}
                  </h3>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {category.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-200"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
