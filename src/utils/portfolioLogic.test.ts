import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EDUCATION,
  EXPERIENCES,
  HERO_STATS,
  NAV_ITEMS,
  PROJECTS,
  SKILL_CATEGORIES,
  TRAINING_COURSES,
} from '../data/resumeData';
import {
  filterProjectsByCategory,
  filterSkillCategories,
  validateContactForm,
} from './portfolioLogic';

test('filterProjectsByCategory returns all projects for All and filters specific categories', () => {
  const all = filterProjectsByCategory(PROJECTS, 'All');
  assert.equal(all.length, PROJECTS.length);

  const cloudOnly = filterProjectsByCategory(PROJECTS, 'Cloud & IaC');
  assert.ok(cloudOnly.length >= 1);
  assert.ok(cloudOnly.every((p) => p.category === 'Cloud & IaC'));

  const networkOnly = filterProjectsByCategory(PROJECTS, 'Networking');
  assert.equal(networkOnly.length, 1);
  assert.equal(networkOnly[0].id, 'isp-core-routing-topology');
});

test('filterSkillCategories filters by group and search query accurately including PostgreSQL and KVM', () => {
  const all = filterSkillCategories(SKILL_CATEGORIES, 'All', '');
  assert.equal(all.length, SKILL_CATEGORIES.length);

  const postgresSearch = filterSkillCategories(SKILL_CATEGORIES, 'All', 'PostgreSQL');
  assert.equal(postgresSearch.length, 1);
  assert.equal(postgresSearch[0].id, 'databases');
  assert.deepEqual(postgresSearch[0].skills, ['PostgreSQL']);

  const kvmSearch = filterSkillCategories(SKILL_CATEGORIES, 'All', 'KVM');
  assert.equal(kvmSearch.length, 1);
  assert.equal(kvmSearch[0].id, 'server-admin');
  assert.deepEqual(kvmSearch[0].skills, ['KVM']);

  const cloudGroup = filterSkillCategories(SKILL_CATEGORIES, 'Cloud & IaC', '');
  assert.equal(cloudGroup.length, 3);
  assert.ok(cloudGroup.every((c) => c.group === 'Cloud & IaC'));

  const emptySearch = filterSkillCategories(SKILL_CATEGORIES, 'All', 'nonexistent-tool-xyz');
  assert.equal(emptySearch.length, 0);
});

test('resume metadata includes updated KPI label, Uttara University location, Blog Post nav label, training courses, and 4 experience cards', () => {
  assert.equal(HERO_STATS[0].label, 'DevOps & Cloud Engineering');
  assert.equal(EDUCATION[0].institution, 'Uttara University | Dhaka, Bangladesh');
  assert.equal(EXPERIENCES.length, 4);
  assert.equal(TRAINING_COURSES.length, 4);
  assert.ok(TRAINING_COURSES.some((c) => c.title.includes('CCNA') && c.provider === 'Atova Technology'));
  assert.ok(TRAINING_COURSES.some((c) => c.title.includes('MTCNA') && c.provider === 'Atova Technology'));
  assert.ok(TRAINING_COURSES.some((c) => c.title.includes('DevOps & Cloud Engineer') && c.provider === 'BongoDev'));
  assert.ok(TRAINING_COURSES.some((c) => c.title.includes('System Security') && c.provider === 'Cisco Networking Academy'));
  assert.ok(NAV_ITEMS.some((item) => item.id === 'blog' && item.label === 'Blog Post'));
  assert.ok(!NAV_ITEMS.some((item) => item.label === 'Blog'));
});

test('validateContactForm rejects invalid inputs and accepts complete submissions', () => {
  const invalidResult = validateContactForm({
    name: 'A',
    email: 'not-an-email',
    subject: 'Hi',
    message: 'Short',
  });

  assert.equal(invalidResult.isValid, false);
  assert.ok(invalidResult.errors.name);
  assert.ok(invalidResult.errors.email);
  assert.ok(invalidResult.errors.subject);
  assert.ok(invalidResult.errors.message);

  const validResult = validateContactForm({
    name: 'Tanvir Ahmed',
    email: 'tanvir@example.com',
    subject: 'DevOps Engineer Opportunity',
    message: 'We would love to discuss an AWS & Kubernetes infrastructure role with you.',
  });

  assert.equal(validResult.isValid, true);
  assert.deepEqual(validResult.errors, {});
});
