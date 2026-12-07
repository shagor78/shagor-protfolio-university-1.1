import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { filterSkillCategories } from '../utils/portfolioLogic';

interface SkillsSectionProps {
  selectedGroup: string;
  onGroupChange: (group: string) => void;
  highlightedCategoryTitle: string | null;
}

export function SkillsSection({
  selectedGroup,
  onGroupChange,
  highlightedCategoryTitle,
}: SkillsSectionProps) {
  const { publicContent } = usePortfolio();
  const { settings, skillCategories } = publicContent;
  const allLabel = settings.skillsAllLabel || 'All';
  const [searchQuery, setSearchQuery] = useState('');

  const skillGroups = useMemo(
    () => [allLabel, ...Array.from(new Set(skillCategories.map((c) => c.group).filter(Boolean)))],
    [allLabel, skillCategories],
  );

  const effectiveGroup = selectedGroup === 'All' || !skillGroups.includes(selectedGroup)
    ? allLabel
    : selectedGroup;

  const filteredCategories = useMemo(
    () =>
      filterSkillCategories(
        skillCategories,
        effectiveGroup === allLabel ? 'All' : effectiveGroup,
        searchQuery,
      ),
    [skillCategories, effectiveGroup, allLabel, searchQuery],
  );

  return (
    <section
      id="skills"
      className="border-t border-white/10 bg-[#09153f] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold tracking-wide text-sky-400">
              {settings.skillsEyebrow}
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl text-balance">
              {settings.skillsTitle}
            </h2>
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-72">
            <label htmlFor="skill-search" className="sr-only">
              Search technical skills
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="skill-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={settings.skillsSearchPlaceholder}
              className="w-full rounded-xl border border-white/15 bg-[#0b1947] py-2.5 pl-10 pr-9 text-sm text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/40"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear skill search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Group Filter Tabs */}
        <div
          role="group"
          aria-label="Filter skill groups"
          className="mt-8 flex flex-wrap items-center gap-2"
        >
          {skillGroups.map((group) => {
            const active = effectiveGroup === group;
            return (
              <button
                key={group}
                type="button"
                onClick={() => onGroupChange(group === allLabel ? 'All' : group)}
                aria-pressed={active}
                className={`whitespace-nowrap shrink-0 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer ${
                  active
                    ? 'border-sky-400/60 bg-sky-500 text-white'
                    : 'border-white/15 bg-[#0b1947]/80 text-slate-300 hover:border-white/30 hover:text-white'
                }`}
              >
                {group}
              </button>
            );
          })}
        </div>

        {/* Skills Grid or Empty State */}
        {filteredCategories.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-white/10 bg-[#0b1947]/70 p-10 text-center">
            <p className="text-base font-semibold text-white">
              No skills matched &ldquo;{searchQuery}&rdquo;
            </p>
            <p className="mt-1.5 text-sm text-slate-400">
              Try another keyword or reset the category filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                onGroupChange('All');
              }}
              className="mt-4 rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-400 transition-colors cursor-pointer"
            >
              Reset Skill Filters
            </button>
          </div>
        ) : (
          <div
            data-testid="skills-grid"
            className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3"
          >
            {filteredCategories.map((category) => {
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
                  <h3 className="mt-1 text-lg font-bold text-white">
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
