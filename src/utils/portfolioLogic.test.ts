import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLOG_POSTS,
  EDUCATION,
  EXPERIENCES,
  HERO_STATS,
  NAV_ITEMS,
  PROJECTS,
  SKILL_CATEGORIES,
  TRAINING_COURSES,
} from '../data/resumeData';
import {
  buildAnimatedNameWords,
  buildProjectArchitectureHref,
  filterProjectsByCategory,
  filterSkillCategories,
  resolveProjectIdFromLocation,
  resolveThemeMode,
  resolveViewModeFromLocation,
  selectHeroOrbitTiles,
  selectMobileNavItems,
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

test('resume metadata includes updated KPI label, Uttara University location and April 2028 graduation, Blog Post nav label, training courses, and 4 experience cards', () => {
  assert.equal(HERO_STATS[0].label, 'DevOps & Cloud Engineering');
  assert.equal(HERO_STATS[2].label, 'Uttara University (April 2028 · Ongoing)');
  assert.equal(EDUCATION[0].institution, 'Uttara University | Dhaka, Bangladesh');
  assert.equal(EDUCATION[0].period, 'Ongoing — Expected Graduation: April 2028');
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

test('resolveViewModeFromLocation separates portfolio, dedicated blog page, project architecture page, and admin routes cleanly', () => {
  assert.equal(resolveViewModeFromLocation({ pathname: '/', search: '', hash: '' }), 'portfolio');
  assert.equal(resolveViewModeFromLocation({ pathname: '/', search: '', hash: '#projects' }), 'portfolio');
  assert.equal(resolveViewModeFromLocation({ pathname: '/', search: '', hash: '#blog' }), 'blog');
  assert.equal(resolveViewModeFromLocation({ pathname: '/blog', search: '', hash: '' }), 'blog');
  assert.equal(resolveViewModeFromLocation({ pathname: '/', search: '?view=blog', hash: '' }), 'blog');
  assert.equal(
    resolveViewModeFromLocation({ pathname: '/', search: '?project=multi-cloud-terraform', hash: '' }),
    'project',
  );
  assert.equal(
    resolveProjectIdFromLocation({ pathname: '/', search: '?project=multi-cloud-terraform', hash: '' }),
    'multi-cloud-terraform',
  );
  assert.equal(
    resolveProjectIdFromLocation({ pathname: '/projects/isp-core-routing-topology', search: '', hash: '' }),
    'isp-core-routing-topology',
  );
  assert.equal(
    resolveProjectIdFromLocation({ pathname: '/', search: '', hash: '#project/cicd-kubernetes-platform' }),
    'cicd-kubernetes-platform',
  );
  assert.equal(buildProjectArchitectureHref('multi-cloud-terraform'), '/?project=multi-cloud-terraform');
  assert.equal(resolveViewModeFromLocation({ pathname: '/admin', search: '', hash: '' }), 'admin');
  assert.equal(resolveViewModeFromLocation({ pathname: '//admin', search: '', hash: '' }), 'admin');
  assert.equal(resolveViewModeFromLocation({ pathname: '/', search: '?admin=1', hash: '' }), 'admin');
});

test('BLOG_POSTS do not duplicate portfolio project illustrations', () => {
  const projectImages = new Set(PROJECTS.map((p) => p.image).filter(Boolean));
  for (const post of BLOG_POSTS) {
    assert.equal(projectImages.has(post.mediaUrl), false);
  }
});

test('buildAnimatedNameWords splits full name into staggered gradient words', () => {
  const words = buildAnimatedNameWords('MD. Shagor Islam');
  assert.equal(words.length, 3);
  assert.deepEqual(
    words.map((w) => w.word),
    ['MD.', 'Shagor', 'Islam'],
  );
  assert.deepEqual(
    words.map((w) => w.delayMs),
    [0, 340, 680],
  );
  assert.deepEqual(
    words.map((w) => w.backgroundPosition),
    ['0% 0%', '50% 0%', '100% 0%'],
  );
  assert.equal(buildAnimatedNameWords('   ').length, 0);
});

test('resolveThemeMode defaults to light and recognizes dark mode', () => {
  assert.equal(resolveThemeMode(null), 'light');
  assert.equal(resolveThemeMode(undefined), 'light');
  assert.equal(resolveThemeMode('light'), 'light');
  assert.equal(resolveThemeMode('invalid'), 'light');
  assert.equal(resolveThemeMode('dark'), 'dark');
});

test('selectHeroOrbitTiles maps aws, kubernetes, docker, and terraform orbital slots with fallbacks', () => {
  const mapped = selectHeroOrbitTiles([
    { iconKey: 'terraform', label: 'Terraform IaC', targetSkillCategory: 'IaC & Web Proxy Config' },
    { iconKey: 'aws', label: 'AWS Cloud', targetSkillCategory: 'Cloud & Infrastructure' },
  ]);

  assert.equal(mapped.length, 4);
  assert.deepEqual(
    mapped.map((m) => ({ slot: m.slot, iconKey: m.iconKey })),
    [
      { slot: 'top-left', iconKey: 'aws' },
      { slot: 'mid-left', iconKey: 'kubernetes' },
      { slot: 'top-right', iconKey: 'docker' },
      { slot: 'mid-right', iconKey: 'terraform' },
    ],
  );
  assert.equal(mapped[0].label, 'AWS Cloud');
  assert.equal(mapped[1].label, 'Kubernetes');
  assert.equal(mapped[2].label, 'Docker');
  assert.equal(mapped[3].label, 'Terraform IaC');
});

test('selectMobileNavItems keeps Home, About, Experience, Skills, and Contact in order', () => {
  const mobileItems = selectMobileNavItems(NAV_ITEMS);
  assert.deepEqual(
    mobileItems.map((item) => item.id),
    ['home', 'about', 'experience', 'skills', 'contact'],
  );
});
