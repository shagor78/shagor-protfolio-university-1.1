import {
  ProjectCategory,
  ProjectItem,
  SkillCategory,
} from '../data/resumeData';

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
