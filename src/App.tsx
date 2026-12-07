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
import { SkillsSection } from './components/SkillsSection';
import { BlogSection } from './components/BlogSection';
import { ContactSection } from './components/ContactSection';
import { AdminDashboard } from './components/admin/AdminDashboard';

function getInitialViewMode(): 'portfolio' | 'blog' | 'admin' {
  if (typeof window === 'undefined') return 'portfolio';
  const params = new URLSearchParams(window.location.search);
  if (
    params.get('admin') === '1' ||
    window.location.pathname === '/admin' ||
    window.location.hash === '#admin'
  ) {
    return 'admin';
  }
  return 'portfolio';
}

function PortfolioShell() {
  const { publicContent } = usePortfolio();
  const { settings, skillCategories } = publicContent;

  const [viewMode, setViewMode] = useState<'portfolio' | 'blog' | 'admin'>(getInitialViewMode);
  const [activeSection, setActiveSection] = useState<NavSectionId>('home');
  const [selectedSkillGroup, setSelectedSkillGroup] = useState<string>('All');
  const [highlightedSkillTitle, setHighlightedSkillTitle] = useState<string | null>(null);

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

  const handleNavigate = (sectionId: NavSectionId) => {
    setActiveSection(sectionId);

    if (sectionId === 'blog') {
      setViewMode('blog');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (viewMode !== 'portfolio') {
      setViewMode('portfolio');
      window.requestAnimationFrame(() => {
        window.setTimeout(() => scrollToSection(sectionId), 40);
      });
      return;
    }

    scrollToSection(sectionId);
  };

  const handleSelectStackSkill = (skillCategoryTitle: string) => {
    const matched = skillCategories.find((cat) => cat.title === skillCategoryTitle);
    if (matched) {
      setSelectedSkillGroup(matched.group);
      setHighlightedSkillTitle(matched.title);
    } else {
      setSelectedSkillGroup('All');
      setHighlightedSkillTitle(null);
    }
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
        onBackToSite={() => {
          setViewMode('portfolio');
          setActiveSection('home');
          if (window.location.hash === '#admin') {
            window.history.replaceState(null, '', '/');
          }
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#071133] text-slate-100">
      <Navbar activeSection={activeSection} onNavigate={handleNavigate} />

      <main>
        {viewMode === 'blog' ? (
          <BlogSection onBackToPortfolio={() => handleNavigate('home')} />
        ) : (
          <>
            <HeroSection
              onNavigate={handleNavigate}
              onSelectStackSkill={handleSelectStackSkill}
            />
            <AboutSection />
            <ExperienceSection />
            <ProjectsSection />
            <SkillsSection
              selectedGroup={selectedSkillGroup}
              onGroupChange={(group) => {
                setSelectedSkillGroup(group);
                setHighlightedSkillTitle(null);
              }}
              highlightedCategoryTitle={highlightedSkillTitle}
            />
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
