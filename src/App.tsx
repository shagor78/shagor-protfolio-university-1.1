import React, { useEffect, useState } from 'react';
import { Shield } from 'lucide-react';
import { NavSectionId } from './data/resumeData';
import { PortfolioProvider, usePortfolio } from './context/PortfolioContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { AboutSection } from './components/AboutSection';
import { ExperienceSection } from './components/ExperienceSection';
import { ProjectsSection } from './components/ProjectsSection';
import { ProjectArchitecturePage } from './components/ProjectArchitecturePage';
import { SkillsSection } from './components/SkillsSection';
import { BlogSection } from './components/BlogSection';
import { ContactSection } from './components/ContactSection';
import { AdminDashboard } from './components/admin/AdminDashboard';

import {
  AppViewMode,
  resolveProjectIdFromLocation,
  resolveThemeMode,
  resolveViewModeFromLocation,
  ThemeMode,
} from './utils/portfolioLogic';

const THEME_STORAGE_KEY = 'portfolio_theme_v1';

function getInitialViewMode(): AppViewMode {
  if (typeof window === 'undefined') return 'portfolio';
  return resolveViewModeFromLocation(window.location);
}

function getInitialProjectId(): string | null {
  if (typeof window === 'undefined') return null;
  return resolveProjectIdFromLocation(window.location);
}

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    return resolveThemeMode(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return 'light';
  }
}

function PortfolioShell() {
  const { publicContent } = usePortfolio();
  const { settings, skillCategories } = publicContent;

  const [viewMode, setViewMode] = useState<AppViewMode>(getInitialViewMode);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(getInitialProjectId);
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [activeSection, setActiveSection] = useState<NavSectionId>(() => {
    const mode = getInitialViewMode();
    if (mode === 'blog') return 'blog';
    if (mode === 'project') return 'projects';
    return 'home';
  });
  const [highlightedSkillTitle, setHighlightedSkillTitle] = useState<string | null>(null);

  const handleThemeChange = (nextTheme: ThemeMode) => {
    setTheme(nextTheme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // Ignore storage quota errors
    }
  };

  const scrollToSection = (sectionId: NavSectionId) => {
    if (sectionId === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  useEffect(() => {
    const syncFromLocation = () => {
      const nextMode = resolveViewModeFromLocation(window.location);
      setViewMode(nextMode);
      setSelectedProjectId(resolveProjectIdFromLocation(window.location));
      if (nextMode === 'blog') {
        setActiveSection('blog');
      } else if (nextMode === 'project') {
        setActiveSection('projects');
      } else if (nextMode === 'portfolio') {
        const hashId = window.location.hash.replace(/^#/, '') as NavSectionId;
        if (
          hashId === 'about' ||
          hashId === 'experience' ||
          hashId === 'projects' ||
          hashId === 'skills' ||
          hashId === 'contact'
        ) {
          setActiveSection(hashId);
        } else {
          setActiveSection('home');
        }
      }
    };

    window.addEventListener('hashchange', syncFromLocation);
    window.addEventListener('popstate', syncFromLocation);
    return () => {
      window.removeEventListener('hashchange', syncFromLocation);
      window.removeEventListener('popstate', syncFromLocation);
    };
  }, []);

  const handleNavigate = (sectionId: NavSectionId) => {
    setActiveSection(sectionId);

    if (sectionId === 'blog') {
      setViewMode('blog');
      if (window.location.hash !== '#blog' || window.location.search.includes('project=')) {
        window.history.pushState(null, '', '/#blog');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const nextTargetUrl = sectionId === 'home' ? '/' : `/#${sectionId}`;
    if (
      window.location.pathname === '/blog' ||
      window.location.pathname.startsWith('/projects/') ||
      window.location.hash === '#blog' ||
      window.location.hash.startsWith('#project') ||
      window.location.search.includes('view=blog') ||
      window.location.search.includes('project=')
    ) {
      window.history.pushState(null, '', nextTargetUrl);
    }

    if (viewMode !== 'portfolio') {
      setViewMode('portfolio');
      setSelectedProjectId(null);
      window.requestAnimationFrame(() => {
        window.setTimeout(() => scrollToSection(sectionId), 40);
      });
      return;
    }

    scrollToSection(sectionId);
  };

  const handleSelectStackSkill = (skillCategoryTitle: string) => {
    const matched = skillCategories.find((cat) => cat.title === skillCategoryTitle);
    setHighlightedSkillTitle(matched ? matched.title : null);
    handleNavigate('skills');
  };

  useEffect(() => {
    if (viewMode !== 'portfolio') return;

    const sectionIds: NavSectionId[] = [
      'home',
      'about',
      'experience',
      'projects',
      'skills',
      'contact',
    ];

    const handleScroll = () => {
      const scrollY = window.scrollY + 140;
      for (let i = sectionIds.length - 1; i >= 0; i--) {
        const sectionEl = document.getElementById(sectionIds[i]);
        if (sectionEl && sectionEl.offsetTop <= scrollY) {
          setActiveSection(sectionIds[i]);
          break;
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [viewMode]);

  if (viewMode === 'admin') {
    return (
      <AdminDashboard
        theme={theme}
        onThemeChange={handleThemeChange}
        onBackToSite={() => {
          setViewMode('portfolio');
          setActiveSection('home');
          if (
            window.location.hash === '#admin' ||
            window.location.pathname === '/admin' ||
            window.location.pathname === '//admin' ||
            window.location.search.includes('admin=1')
          ) {
            window.history.replaceState(null, '', '/');
          }
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    );
  }

  return (
    <div
      data-theme={theme}
      className={`portfolio-theme-root min-h-screen ${
        theme === 'light' ? 'bg-[#fdf6f0] text-[#1f1d24]' : 'bg-[#071133] text-slate-100'
      }`}
    >
      <Navbar
        activeSection={activeSection}
        onNavigate={handleNavigate}
        theme={theme}
        onThemeChange={handleThemeChange}
      />

      <main>
        {viewMode === 'blog' ? (
          <BlogSection onBackToPortfolio={() => handleNavigate('home')} />
        ) : viewMode === 'project' ? (
          <ProjectArchitecturePage
            projectId={selectedProjectId}
            onBackToProjects={() => handleNavigate('projects')}
          />
        ) : (
          <>
            <HeroSection
              onNavigate={handleNavigate}
              onSelectStackSkill={handleSelectStackSkill}
            />
            <AboutSection />
            <ExperienceSection />
            <ProjectsSection />
            <SkillsSection highlightedCategoryTitle={highlightedSkillTitle} />
            <ContactSection />
          </>
        )}
      </main>

      <footer className="border-t border-white/10 bg-[#050d28] py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-400 sm:flex-row sm:px-6 lg:px-8">
          <div>
            © {new Date().getFullYear()} {settings.fullName} · {settings.location}
          </div>
          <div className="flex flex-wrap items-center gap-5">
            {settings.linkedin && (
              <a
                href={settings.linkedin}
                target="_blank"
                rel="noreferrer"
                className="hover:text-white transition-colors"
              >
                LinkedIn
              </a>
            )}
            {settings.github && (
              <a
                href={settings.github}
                target="_blank"
                rel="noreferrer"
                className="hover:text-white transition-colors"
              >
                GitHub
              </a>
            )}
            <a
              href={`mailto:${settings.email}`}
              className="hover:text-white transition-colors"
            >
              {settings.email}
            </a>
            <a
              href={settings.resumePdfUrl}
              download={settings.resumeFileName || 'MD_Shagor_Islam_DevOps_Resume_2026.pdf'}
              className="text-sky-300 hover:text-white transition-colors"
            >
              {settings.footerResumeLabel}
            </a>
            <button
              type="button"
              onClick={() => {
                setViewMode('admin');
                if (window.location.pathname !== '/admin') {
                  window.history.pushState(null, '', '/admin');
                }
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-300 transition-colors hover:border-sky-400/50 hover:text-white cursor-pointer"
            >
              <Shield className="h-3 w-3 text-sky-400" aria-hidden="true" />
              <span>Admin Panel</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PortfolioProvider>
        <PortfolioShell />
      </PortfolioProvider>
    </ErrorBoundary>
  );
}
