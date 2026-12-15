import {
  ProjectCategory,
  ProjectItem,
  SkillCategory,
} from '../data/resumeData';

export type AppViewMode = 'portfolio' | 'blog' | 'admin' | 'project';

export interface LocationLike {
  pathname: string;
  search: string;
  hash: string;
}

export function resolveProjectIdFromLocation(loc: LocationLike): string | null {
  const params = new URLSearchParams(loc.search);
  const queryId = params.get('project')?.trim();
  if (queryId) {
    return queryId;
  }

  const trimmedPath = loc.pathname.replace(/\/+/g, '/').replace(/\/+$/, '');
  const pathMatch = trimmedPath.match(/^\/projects\/([^/]+)$/i);
  if (pathMatch?.[1]) {
    try {
      return decodeURIComponent(pathMatch[1]).trim() || null;
    } catch {
      return pathMatch[1].trim() || null;
    }
  }

  const rawHash = loc.hash.replace(/^#/, '');
  const hashMatch = rawHash.match(/^project(?:\/|=)([^&]+)$/i);
  if (hashMatch?.[1]) {
    try {
      return decodeURIComponent(hashMatch[1]).trim() || null;
    } catch {
      return hashMatch[1].trim() || null;
    }
  }

  return null;
}

export function buildProjectArchitectureHref(projectId: string): string {
  return `/?project=${encodeURIComponent(projectId.trim())}`;
}

export function resolveViewModeFromLocation(loc: LocationLike): AppViewMode {
  const params = new URLSearchParams(loc.search);
  const path = loc.pathname.toLowerCase().replace(/\/+/g, '/').replace(/\/+$/, '') || '/';
  const hash = loc.hash.toLowerCase();

  if (params.get('admin') === '1' || path === '/admin' || hash === '#admin') {
    return 'admin';
  }
  if (params.get('view') === 'blog' || path === '/blog' || hash === '#blog') {
    return 'blog';
  }
  if (resolveProjectIdFromLocation(loc)) {
    return 'project';
  }
  return 'portfolio';
}

export interface ContactFormInput {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export interface ContactFormErrors {
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
}

export function filterProjectsByCategory(
  projects: ProjectItem[],
  category: ProjectCategory,
): ProjectItem[] {
  if (category === 'All') {
    return projects;
  }
  return projects.filter((project) => project.category === category);
}

export function filterSkillCategories(
  categories: SkillCategory[],
  selectedGroup: string,
  searchQuery: string,
): SkillCategory[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  return categories
    .filter((cat) => selectedGroup === 'All' || cat.group === selectedGroup)
    .map((cat) => {
      if (!normalizedQuery) {
        return cat;
      }
      const titleMatches = cat.title.toLowerCase().includes(normalizedQuery);
      const matchingSkills = cat.skills.filter((skill) =>
        skill.toLowerCase().includes(normalizedQuery),
      );
      if (titleMatches && matchingSkills.length === 0) {
        return cat;
      }
      return {
        ...cat,
        skills: matchingSkills,
      };
    })
    .filter((cat) => cat.skills.length > 0);
}

export function validateContactForm(input: ContactFormInput): {
  isValid: boolean;
  errors: ContactFormErrors;
} {
  const errors: ContactFormErrors = {};
  const trimmedName = input.name.trim();
  const trimmedEmail = input.email.trim();
  const trimmedSubject = input.subject.trim();
  const trimmedMessage = input.message.trim();

  if (trimmedName.length < 2) {
    errors.name = 'Please enter your name (at least 2 characters).';
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!trimmedEmail || !emailPattern.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (trimmedSubject.length < 3) {
    errors.subject = 'Please add a short subject (at least 3 characters).';
  }

  if (trimmedMessage.length < 10) {
    errors.message = 'Please write a message of at least 10 characters.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export interface AnimatedNameWord {
  word: string;
  index: number;
  delayMs: number;
  backgroundSize: string;
  backgroundPosition: string;
}

export function buildAnimatedNameWords(
  fullName: string,
  stepDelayMs = 340,
): AnimatedNameWord[] {
  const words = fullName
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0);

  const count = words.length;
  if (count === 0) {
    return [];
  }

  return words.map((word, index) => {
    const posPercent = count > 1 ? Math.round((index / (count - 1)) * 100) : 0;
    return {
      word,
      index,
      delayMs: index * stepDelayMs,
      backgroundSize: `${count * 100}% 100%`,
      backgroundPosition: `${posPercent}% 0%`,
    };
  });
}

export type ThemeMode = 'dark' | 'light';

export function resolveThemeMode(raw: string | null | undefined): ThemeMode {
  return raw === 'dark' ? 'dark' : 'light';
}

export type HeroOrbitSlot = 'top-left' | 'mid-left' | 'top-right' | 'mid-right';

export interface HeroOrbitCard {
  slot: HeroOrbitSlot;
  iconKey: 'aws' | 'kubernetes' | 'docker' | 'terraform';
  label: string;
  targetSkillCategory: string;
}

const DEFAULT_ORBIT_CARDS: HeroOrbitCard[] = [
  {
    slot: 'top-left',
    iconKey: 'aws',
    label: 'AWS',
    targetSkillCategory: 'Cloud & Infrastructure',
  },
  {
    slot: 'mid-left',
    iconKey: 'kubernetes',
    label: 'Kubernetes',
    targetSkillCategory: 'Containers & Orchestration',
  },
  {
    slot: 'top-right',
    iconKey: 'docker',
    label: 'Docker',
    targetSkillCategory: 'Containers & Orchestration',
  },
  {
    slot: 'mid-right',
    iconKey: 'terraform',
    label: 'Terraform',
    targetSkillCategory: 'IaC & Web Proxy Config',
  },
];

export function selectHeroOrbitTiles(
  tiles: Array<{
    iconKey: string;
    label: string;
    targetSkillCategory: string;
  }>,
): HeroOrbitCard[] {
  const byKey = new Map(tiles.map((tile) => [tile.iconKey, tile]));
  return DEFAULT_ORBIT_CARDS.map((fallback) => {
    const match = byKey.get(fallback.iconKey);
    if (!match) return fallback;
    return {
      ...fallback,
      label: match.label || fallback.label,
      targetSkillCategory: match.targetSkillCategory || fallback.targetSkillCategory,
    };
  });
}

const MOBILE_NAV_ORDER = ['home', 'about', 'experience', 'skills', 'contact'] as const;

export function selectMobileNavItems<
  T extends { id: string; target: string; label: string; variant?: string },
>(items: T[]): T[] {
  const byKey = new Map<string, T>();
  for (const item of items) {
    if (item.variant === 'cta') continue;
    const idKey = item.id.trim().toLowerCase();
    const targetKey = item.target.trim().replace(/^#/, '').toLowerCase();
    if (idKey) byKey.set(idKey, item);
    if (targetKey && !byKey.has(targetKey)) byKey.set(targetKey, item);
  }
  return MOBILE_NAV_ORDER.map((key) => byKey.get(key)).filter((item): item is T => Boolean(item));
}


