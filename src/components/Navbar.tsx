import React from 'react';
import { ArrowUpRight, BookOpen, Moon, Sun } from 'lucide-react';
import { NavItem, NavSectionId } from '../data/resumeData';
import { usePortfolio } from '../context/PortfolioContext';
import { selectMobileNavItems, ThemeMode } from '../utils/portfolioLogic';
import { ShagorLogoMark } from './TechIcons';

interface NavbarProps {
  activeSection: NavSectionId;
  onNavigate: (sectionId: NavSectionId) => void;
  theme: ThemeMode;
  onThemeChange: (theme: ThemeMode) => void;
}

const SECTION_IDS: NavSectionId[] = [
  'home',
  'about',
  'experience',
  'projects',
  'skills',
  'blog',
  'contact',
];

function resolveSectionId(target: string): NavSectionId | null {
  const cleaned = target.trim().replace(/^#/, '').toLowerCase() as NavSectionId;
  return SECTION_IDS.includes(cleaned) ? cleaned : null;
}

function isExternalUrl(target: string): boolean {
  const trimmed = target.trim().toLowerCase();
  return trimmed.startsWith('http://') || trimmed.startsWith('https://');
}

export function Navbar({ activeSection, onNavigate, theme, onThemeChange }: NavbarProps) {
  const { publicContent } = usePortfolio();
  const { settings, navItems } = publicContent;

  const sortedItems = [...navItems].sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
  const centerLinks = sortedItems.filter((item) => item.variant !== 'cta');
  const mobileLinks = selectMobileNavItems(sortedItems);
  const ctaItems = sortedItems.filter((item) => item.variant === 'cta');

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, item: NavItem) => {
    const sectionId = resolveSectionId(item.target);
    if (sectionId) {
      e.preventDefault();
      onNavigate(sectionId);
      return;
    }
    if (item.target.startsWith('#')) {
      e.preventDefault();
      const el = document.getElementById(item.target.slice(1));
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#081948]/80 backdrop-blur-lg">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-3 sm:gap-4 sm:px-6 sm:py-3.5 lg:px-8">
        {/* Brand (Left Zone) */}
        <div className="flex items-center lg:flex-1">
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('home');
            }}
            className="flex shrink-0 items-center gap-2 rounded-lg px-0.5 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 sm:gap-2.5 sm:px-1"
          >
            <ShagorLogoMark className="h-7 w-7 shrink-0 sm:h-8 sm:w-8" />
            <span className="text-lg font-bold tracking-tight whitespace-nowrap sm:text-xl">
              {settings.brandName}
            </span>
          </a>
        </div>

        {/* Desktop Nav Links (Centered Zone) */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center justify-center gap-2"
        >
          {centerLinks.map((item) => {
            const sectionId = resolveSectionId(item.target);
            const isActive = sectionId !== null && activeSection === sectionId;
            const external = isExternalUrl(item.target);
            return (
              <a
                key={item.id}
                href={item.target}
                target={external ? '_blank' : undefined}
                rel={external ? 'noopener noreferrer' : undefined}
                onClick={(e) => handleLinkClick(e, item)}
                aria-current={isActive ? 'page' : undefined}
                className={`whitespace-nowrap shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  isActive
                    ? 'nav-active-glow font-semibold text-white'
                    : 'text-slate-200/90 hover:bg-white/10 hover:text-white'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Right Primary Actions (Theme Toggle + Blog Post CTA) + Mobile Trigger */}
        <div className="flex shrink-0 items-center justify-end gap-1.5 sm:gap-3 lg:flex-1">
          <div className="hidden h-5 w-px bg-white/15 lg:block theme-divider" aria-hidden="true" />
          <div
            role="group"
            aria-label="Color theme"
            className={`theme-toggle-pill inline-flex shrink-0 items-center gap-0.5 rounded-full border p-1 transition-colors ${
              theme === 'light'
                ? 'border-[#e6d1d4] bg-white/95 shadow-xs'
                : 'border-white/15 bg-[#1a1523]/85 backdrop-blur-md'
            }`}
          >
            <button
              type="button"
              onClick={() => onThemeChange('light')}
              aria-label="Switch to light mode"
              aria-pressed={theme === 'light'}
              className={`theme-toggle-btn inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                theme === 'light'
                  ? 'text-[#c84266]'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Sun className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onThemeChange('dark')}
              aria-label="Switch to dark mode"
              aria-pressed={theme === 'dark'}
              className={`theme-toggle-btn inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                theme === 'dark'
                  ? 'text-[#e86b8a]'
                  : 'text-[#7c717a] hover:text-[#1f1d24]'
              }`}
            >
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {ctaItems.map((item) => {
            const sectionId = resolveSectionId(item.target);
            const isActive = sectionId !== null && activeSection === sectionId;
            const external = isExternalUrl(item.target);
            const isBlogTarget = sectionId === 'blog';
            return (
              <a
                key={item.id}
                href={item.target}
                target={external ? '_blank' : undefined}
                rel={external ? 'noopener noreferrer' : undefined}
                onClick={(e) => handleLinkClick(e, item)}
                aria-current={isActive ? 'page' : undefined}
                className={`nav-cta-pill inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer sm:gap-2 sm:px-4 sm:py-2 sm:text-sm ${
                  isActive
                    ? 'nav-active-glow border border-transparent font-semibold text-white'
                    : 'border border-white/30 bg-white/5 text-white hover:border-sky-300/60 hover:bg-white/15'
                }`}
              >
                {isBlogTarget ? (
                  <BookOpen className="h-3.5 w-3.5 text-sky-300 sm:h-4 sm:w-4" aria-hidden="true" />
                ) : external ? (
                  <ArrowUpRight className="h-3.5 w-3.5 text-sky-300 sm:h-4 sm:w-4" aria-hidden="true" />
                ) : null}
                <span>{item.label}</span>
              </a>
            );
          })}
        </div>
      </div>

      {/* Mobile Inline Navigation Row (Home, About, Experience, Skills, Contact) */}
      <nav
        aria-label="Mobile navigation"
        className="mobile-subnav-bar flex items-center justify-between gap-0.5 border-t border-white/10 px-2 py-2 sm:justify-around sm:gap-1 lg:hidden"
      >
        {mobileLinks.map((item) => {
          const sectionId = resolveSectionId(item.target);
          const isActive = sectionId !== null && activeSection === sectionId;
          const external = isExternalUrl(item.target);
          return (
            <a
              key={item.id}
              href={item.target}
              target={external ? '_blank' : undefined}
              rel={external ? 'noopener noreferrer' : undefined}
              onClick={(e) => handleLinkClick(e, item)}
              aria-current={isActive ? 'page' : undefined}
              className={`whitespace-nowrap rounded-full px-2 py-1 text-[11px] font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 min-[390px]:px-2.5 min-[390px]:text-xs sm:px-4 sm:py-1.5 sm:text-sm ${
                isActive
                  ? 'nav-active-glow font-semibold text-white'
                  : 'text-slate-200/90 hover:bg-white/10 hover:text-white'
              }`}
            >
              {item.label}
            </a>
          );
        })}
      </nav>
    </header>
  );
}
