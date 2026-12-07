import React, { useState } from 'react';
import { ArrowUpRight, BookOpen, Menu, X } from 'lucide-react';
import { NavItem, NavSectionId } from '../data/resumeData';
import { usePortfolio } from '../context/PortfolioContext';
import { ShagorLogoMark } from './TechIcons';

interface NavbarProps {
  activeSection: NavSectionId;
  onNavigate: (sectionId: NavSectionId) => void;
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

export function Navbar({ activeSection, onNavigate }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { publicContent } = usePortfolio();
  const { settings, navItems } = publicContent;

  const sortedItems = [...navItems].sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
  const centerLinks = sortedItems.filter((item) => item.variant !== 'cta');
  const ctaItems = sortedItems.filter((item) => item.variant === 'cta');

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, item: NavItem) => {
    setMobileOpen(false);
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
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Brand (Left Zone) */}
        <div className="flex items-center lg:flex-1">
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              setMobileOpen(false);
              onNavigate('home');
            }}
            className="flex shrink-0 items-center gap-2.5 rounded-lg px-1 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <ShagorLogoMark className="h-8 w-8 shrink-0" />
            <span className="text-xl font-bold tracking-tight whitespace-nowrap">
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

        {/* Right Primary Actions (e.g. Blog Post CTA) + Mobile Trigger */}
        <div className="flex shrink-0 items-center justify-end gap-3 lg:flex-1">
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
                className={`inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer ${
                  isActive
                    ? 'nav-active-glow border border-transparent font-semibold text-white'
                    : 'border border-white/30 bg-white/5 text-white hover:border-sky-300/60 hover:bg-white/15'
                }`}
              >
                {isBlogTarget ? (
                  <BookOpen className="h-4 w-4 text-sky-300" aria-hidden="true" />
                ) : external ? (
                  <ArrowUpRight className="h-4 w-4 text-sky-300" aria-hidden="true" />
                ) : null}
                <span>{item.label}</span>
              </a>
            );
          })}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/20 bg-white/5 text-white transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 lg:hidden"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-white/10 bg-[#081742]/95 px-4 py-4 backdrop-blur-xl lg:hidden"
        >
          <div className="flex flex-col gap-1.5">
            {sortedItems.map((item) => {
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
                  className={`flex items-center justify-between rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'nav-active-glow font-semibold text-white'
                      : 'text-slate-200 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span>{item.label}</span>
                  {external && <ArrowUpRight className="h-4 w-4 text-sky-300" aria-hidden="true" />}
                </a>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
