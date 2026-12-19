# Personal Portfolio & Content Management System (CMS)

[![React](https://img.shields.io/badge/React-19.0.1-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8.x-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Express](https://img.shields.io/badge/Express-4.21.2-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![Firebase](https://img.shields.io/badge/Firebase-Firestore_%26_Auth-FFCA28?logo=firebase&logoColor=black)](https://firebase.google.com/)

A full-stack personal portfolio web application with an integrated Content Management System (CMS), developed as an academic software engineering project by **MD. Shagor Islam** with a professional focus on **DevOps & Cloud Engineering**.

- **Live Portfolio:** https://www.shagor-portfolio.bond
- **Admin Dashboard:** https://www.shagor-portfolio.bond/admin
- **GitHub Repository:** https://github.com/shagor78/shagor-protfolio-university-1.1

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Project Objectives](#2-project-objectives)
3. [Key Features](#3-key-features)
4. [Technology Stack](#4-technology-stack)
5. [System Architecture](#5-system-architecture)
6. [Hybrid Database Architecture](#6-hybrid-database-architecture)
7. [Project Directory Structure](#7-project-directory-structure)
8. [Installation and Local Development](#8-installation-and-local-development)
9. [Environment Variables](#9-environment-variables)
10. [REST API Documentation](#10-rest-api-documentation)
11. [Admin Dashboard & CMS](#11-admin-dashboard--cms)
12. [Security Implementation](#12-security-implementation)
13. [Testing and Validation](#13-testing-and-validation)
14. [Deployment Guide](#14-deployment-guide)
15. [Screenshots](#15-screenshots)
16. [Limitations](#16-limitations)
17. [Future Improvements](#17-future-improvements)
18. [Learning Outcomes](#18-learning-outcomes)
19. [Conclusion](#19-conclusion)
20. [Author Information](#20-author-information)

---

## 1. Project Overview

The **Personal Portfolio & Content Management System (CMS)** is a full-stack web application designed to present an engineer's professional profile, academic background, certifications, infrastructure projects, technical skills, and engineering articles while allowing authorized administrators to update every section dynamically through a built-in web dashboard without modifying source code or redeploying.

The application addresses a common limitation of static portfolio websites: whenever a resume, certificate, project, experience entry, or blog post changes, static sites require manual code edits and rebuilds. To support both local full-stack development and static cloud hosting, this system implements a **hybrid data persistence architecture** through a unified client-side service layer (`src/services/portfolioService.ts`). At runtime, the application automatically detects whether the Node.js/Express backend (`server.ts`) is reachable:

- **Local / Node.js Express Mode:** Reads and writes structured portfolio data to a local atomic JSON database (`data/portfolio-db.json`) managed by `server/localDb.ts`, and supports local file uploads to `/uploads/`.
- **Cloud / Static Hosting Mode (Vercel + Firebase):** Communicates directly with **Firebase Cloud Firestore** and **Firebase Authentication** under strict schema-validated rules defined in `firestore.rules`, while using optional Vercel serverless endpoints (`api/auth/*`) for environment-variable-based administrator authentication helpers.

A browser-side persistence layer combining `localStorage` and **IndexedDB** (`shagor_portfolio_vault_db`) also caches content and tracks deleted document IDs (`deletedDocIds`) to support non-destructive merging and offline resilience.

### Intended Users

- **Public Visitors, Recruiters, and Instructors:** Browse the responsive portfolio, inspect project architecture pages, view or download the resume PDF and certificates, read engineering blog posts, like articles, post comments, and submit contact inquiries.
- **Portfolio Administrator:** Signs in at `/admin` to manage site settings, navigation ordering, hero statistics, tech stack tiles, biography, education, training certificates, work experience, projects, skill categories, blog posts, reader comments, contact inbox messages, backups, and analytics charts.

---

## 2. Project Objectives

### Academic Objectives

1. Design and implement a complete full-stack web application applying separation of concerns across UI components, state context, service layer, validation utilities, backend REST API, and database security rules.
2. Demonstrate practical understanding of authentication, authorization, input sanitization, schema validation, and least-privilege access control in both server-side and client-direct-to-BaaS architectures.
3. Produce verifiable software engineering artifacts including automated unit tests, static type checking, security-rule linting, and reproducible local/cloud deployment documentation.

### Technical Objectives

1. Build a responsive single-page application (SPA) supporting Light and Dark themes with accessible modal dialogs, semantic landmarks, and keyboard dismissal (`Escape`).
2. Eliminate hardcoded content updates by integrating a database-backed CMS supporting `"public"` and `"draft"` visibility states across all 9 content collections.
3. Implement dual-mode persistence so the same codebase runs on a self-hosted Node.js/Express server (`data/portfolio-db.json`) or as a Vercel-hosted SPA backed by Firebase Cloud Firestore.
4. Provide inline document rendering for PDF resumes and certificates using `pdfjs-dist` (`<canvas>` rendering) alongside safe download/open-tab fallbacks.
5. Enforce consistent validation across frontend forms (`src/utils/cmsValidation.ts`), Express endpoints (`server.ts` / `server/localDb.ts`), and Firestore security rules (`firestore.rules`).

---

## 3. Key Features

Only features verified directly in the project source code are listed below.

### Public Portfolio Features

- **Responsive Personal Portfolio:** Built with mobile-first Tailwind CSS layouts across mobile, tablet, and desktop viewports (`src/App.tsx`, `src/components/*`).
- **Light and Dark Theme:** Light mode is the default theme (`resolveThemeMode` in `src/utils/portfolioLogic.ts`). Users can switch between Light and Dark modes via the navbar toggle; the preference persists in `localStorage` under `portfolio_theme_v1` and is shared with the Admin Dashboard.
- **Sticky Navigation Bar:** Dynamically renders CMS-managed navigation links (`navItems`) sorted by `order`, with active-section scroll tracking on desktop, a dedicated CTA slot (e.g., Blog Post), and a streamlined mobile sub-navigation row (`Home`, `About`, `Experience`, `Skills`, `Contact`).
- **Hero Section:** Displays availability badge, greeting, staggered animated gradient name words (`buildAnimatedNameWords`, respecting `prefers-reduced-motion`), role, biography, primary/secondary/resume CTA buttons, a bottom KPI strip (`heroStats`, shown on tablet/desktop), and a custom SVG DevOps cloud/server visual (`HeroDevOpsVisual.tsx`) with 4 interactive orbital stack tiles (`AWS`, `Kubernetes`, `Docker`, `Terraform`) that navigate to and highlight the mapped skill category.
- **About, Education, and Training Certificates:** Renders biographical paragraphs, career goal card, academic education timeline (`educationItems`), and training courses (`trainingCourses`) with an inline certificate preview modal supporting both images/SVGs and PDFs. Section visibility is controlled by `showEducationSection` and `showTrainingSection`.
- **Professional Experience:** Displays a stacked card list on mobile and an interactive tabbed role selector (`role="tablist"` / `role="tabpanel"`) on desktop (`ExperienceSection.tsx`) with period, location, optional status badge, technology tags, and responsibility highlights.
- **Technical Skills Showcase:** Renders categorized skill cards (`skillCategories`) grouped by domain (`SkillsSection.tsx`). Clicking a stack tile in the hero visual scrolls to and visually highlights the matching category card. *(Note: Search/filter helper functions exist in `portfolioLogic.ts`, but public filter/search UI controls are not currently mounted in `SkillsSection.tsx`.)*
- **Dynamic Project Showcase:** Displays responsive project cards (`ProjectsSection.tsx`) showing category, title, summary, stack preview, GitHub repository link, and a link to the dedicated architecture page (`/?project=<id>` opened in a new tab). *(Note: Category filter helper logic exists in `portfolioLogic.ts`, but public category filter buttons are not currently mounted in `ProjectsSection.tsx`.)*
- **Dedicated Project Architecture Pages:** Accessible via `/projects/:id`, `/?project=:id`, `#project/:id`, or `#project=:id` (`ProjectArchitecturePage.tsx`). Updates `document.title` dynamically and displays the architecture banner, summary, impact/outcome, bulleted architecture highlights, key deliverables, technology stack summary, and optional GitHub link.
- **Engineering Blog Feed:** Dedicated route (`/blog`, `/?view=blog`, or `#blog`) displaying published articles sorted newest-first (`BlogSection.tsx`), paginated in batches of 12 (`POSTS_PER_PAGE = 12`). Supports optional image/video media, full-article reader modal with key takeaways, and `Escape` key dismissal.
- **Blog Views and Likes:** Automatically records 1 view per post per browser session (`sessionStorage` key `portfolio_viewed_posts_v1`). Visitors can toggle likes with state persisted in `localStorage` (`portfolio_liked_posts_v1`). Both counters sync to the active backend (Express JSON DB or Firestore).
- **Visitor Comments:** Visitors can read and post comments on published blog articles (`authorName` 2–80 chars, `text` 2–1,000 chars). The last used commenter name is remembered in `localStorage` (`portfolio_commenter_name_v1`).
- **Contact Form & Direct Details:** Displays copyable email (via Clipboard API), phone link, location, LinkedIn, GitHub, and resume download button alongside a validated inquiry form (`validateContactForm` in `portfolioLogic.ts`) that saves messages to Express (`data/portfolio-db.json`) or Firestore (`contactMessages`).
- **Resume PDF Viewer:** Clicking the Resume CTA in the Hero opens a modal containing `PdfCanvasViewer.tsx`, powered by `pdfjs-dist`, with canvas rendering, Open in New Tab, and Download PDF actions.
- **Certificate Viewer:** Clicking "View Certificate" on any training course opens an inline preview modal supporting SVG/raster images and PDFs (via `PdfCanvasViewer.tsx`), plus download and external open options for non-data-URL assets.
- **Error Boundary:** Root-level React `ErrorBoundary` (`src/components/ErrorBoundary.tsx`) catches unexpected rendering errors and offers a reload fallback.

### Administrative CMS Features

- **Admin CMS Dashboard (`/admin`, `/?admin=1`, or `#admin`):** Provides KPI summary cards, quick-jump section cards, non-destructive default seed restore, local-to-cloud Firestore sync, JSON backup export, and JSON backup import (`merge` or `replace` mode).
- **Content Management:** Full CRUD (create, edit, publish/draft toggle, delete) for all CMS collections and global site copy (`navItems` with up/down reordering, `heroStats`, `heroStackTiles`, `educationItems`, `trainingCourses`, `experiences`, `projects`, `skillCategories`, `blogPosts`, and `siteSettings`).
- **Comment Moderation:** Inside the Blog Posts editor (`CollectionEditors.tsx`), administrators can load and delete visitor comments per post.
- **Contact Inbox:** Dedicated inbox module (`InboxEditor.tsx`) with status filtering (`all`, `unread`, `read`, `archived`), unread count badge in the sidebar, `mailto:` quick reply, status transitions, and delete confirmation.
- **Analytics Dashboard:** Custom responsive 2×2 SVG charts (`AdminAnalyticsCharts.tsx`):
  1. *Post Views & Engagement* (dual polyline chart with hover details)
  2. *Engagement by Post* (grouped bar chart comparing views vs. likes + comments)
  3. *Category Distribution* (donut chart with metric switcher: Blog Views, Blog Posts, or Projects)
  4. *Content Uploads & Visibility* (grouped bar chart comparing Published vs. Draft items across sections)
- **Media Upload Functionality:** `MediaUploadField.tsx` supports PC file upload and direct URL input with live preview for images, videos, and PDFs. Images are automatically compressed client-side into bounded Data URLs (`<= 750,000` characters) so they work identically across Express and static hosting. Compact PDFs (`<= 750,000` Data URL chars) are stored inline; larger PDFs and videos upload directly to Express `POST /api/upload` when the Node server is active.
- **Account Security Panel:** `AccountSecurityEditor.tsx` displays active authentication method and storage mode, and allows credential updates in Express mode (salted `scrypt` hash) or Firebase mode (reauthentication + password update/linking or email verification).

---

## 4. Technology Stack

All versions below are verified against `package.json` and source imports.

| Layer | Technology | Version (`package.json`) | Purpose |
| --- | --- | --- | --- |
| **Frontend Framework** | React & React DOM | `^19.0.1` | Component-based SPA rendering and state management |
| **Language** | TypeScript | `^7.0.2` | Static typing across frontend, Express server, and Vercel API handlers |
| **Build Tool & Dev Server** | Vite + `@vitejs/plugin-react` | `^8.3.0` (`v8.4.4` installed) / `^6.1.1` | Fast bundling, ESM dev server, and `src/assets` copy plugin |
| **Styling & Theme** | Tailwind CSS + `@tailwindcss/vite` | `^4.3.3` | Utility-first styling, CSS theme variables, and keyframe animations |
| **Icons** | `lucide-react` | `^0.546.0` | UI icon system across portfolio and CMS dashboard |
| **Custom Visuals & Charts** | Custom SVG Components | Built-in | DevOps hero diagram (`HeroDevOpsVisual.tsx`), brand icons (`TechIcons.tsx`), 2×2 analytics charts (`AdminAnalyticsCharts.tsx`) |
| **PDF Rendering** | `pdfjs-dist` | `^6.5.438` | Client-side `<canvas>` PDF viewer for resumes and certificates |
| **Backend Runtime** | Node.js | `v22.24.0` (verified locally) | JavaScript/TypeScript runtime for the Express API server |
| **Backend Framework** | Express.js | `^4.21.2` | REST API routing, static `/uploads` serving, Vite middleware mounting, SPA fallback |
| **TS Execution & Env** | `tsx` / `dotenv` | `^4.21.0` / `^17.2.3` | Running `server.ts` and test suites directly; loading `.env` variables |
| **Cloud SDK (Client)** | `firebase` | `^13.4.0` | Firebase App, Authentication (Google & Email/Password), and Cloud Firestore SDK |
| **Cloud SDK (Server)** | `firebase-admin` | `^14.5.1` | Server-side Firebase ID token verification (`adminAuth.verifyIdToken`) |
| **Local Database** | Custom JSON Engine (`server/localDb.ts`) | Built-in (`node:fs`, `node:crypto`) | Atomic file-backed persistence (`data/portfolio-db.json`) with salted `scrypt` password hashing |
| **Serverless Auth (Optional)** | Vercel Node.js Functions (`api/auth/*`) | Built-in (`node:http`, `node:crypto`) | Optional env-var username/password sign-in helper endpoints on Vercel |
| **Hosting & Routing** | Vercel + Firebase | Platform | Static SPA hosting (`vercel.json`), custom domain, Cloud Firestore & Auth |
| **Testing** | Node.js Test Runner (`node:test`) via `tsx --test` | Built-in | Unit tests for local DB, validation, routing/logic, and Vercel auth helpers |
| **Linting & Security Rules** | ESLint + `@firebase/eslint-plugin-security-rules` | `^10.16.0` / `^0.0.2` | Static validation of `firestore.rules` |

> **Dependency Verification Note:** `package.json` also lists `motion` (`^12.23.24`) and `@google/genai` (`^2.4.0`). Inspection of `src/`, `server.ts`, `server/`, and `api/` confirmed that **neither package is currently imported or used** in the application code. UI animations are implemented using CSS keyframes and Tailwind CSS transitions in `src/index.css`. These dependencies remain in `package.json` untouched to avoid altering project configuration.

---

## 5. System Architecture

The application follows a layered client architecture capable of running against two deployment topologies: a self-hosted Node.js/Express stack or a static Vercel SPA paired with Firebase Cloud services.

```mermaid
flowchart TB
    subgraph Client["Browser Client (React 19 + Vite SPA)"]
        UI["Public Portfolio & Project Pages\n(Hero, About, Experience, Projects, Skills, Blog, Contact)"]
        AdminUI["Admin CMS Dashboard\n(/admin — Editors, Inbox, Analytics, Backup)"]
        Context["PortfolioContext\n(Global State & Auth Orchestration)"]
        Service["portfolioService.ts\n(Hybrid Data, Auth & Upload Layer)"]
        Vault["Client Persistent Vault\n(localStorage + IndexedDB)"]
        PDF["PdfCanvasViewer\n(pdfjs-dist)"]
    end

    subgraph ExpressMode["Mode A: Local / Node.js Server (server.ts)"]
        Express["Express 4.21 API\n(/api/portfolio, /api/cms/*, /api/blog/*, /api/contact, /api/upload, /api/auth/*)"]
        LocalDB["server/localDb.ts\n(Atomic JSON Store: data/portfolio-db.json)"]
        Uploads["Local Disk Storage\n(/uploads/*)"]
        FBAdmin["firebase-admin\n(ID Token Verification)"]
    end

    subgraph CloudMode["Mode B: Static Cloud Hosting (Vercel + Firebase)"]
        VercelAPI["Vercel Serverless Functions\n(/api/auth/status, /login, /session)"]
        FBAuth["Firebase Authentication\n(Google Sign-In & optional Email/Password)"]
        Firestore["Firebase Cloud Firestore\n(Enforced by firestore.rules)"]
    end

    UI --> Context
    AdminUI --> Context
    UI --> PDF
    AdminUI --> PDF
    Context --> Service
    Service <--> Vault

    Service -- "If GET /api/portfolio returns JSON" --> Express
    Express <--> LocalDB
    Express <--> Uploads
    Express --> FBAdmin

    Service -- "Fallback when Express unavailable" --> Firestore
    Service -- "Google Admin / Firebase Auth" --> FBAuth
    Service -- "Optional env-var login status/auth" --> VercelAPI
    FBAuth --> Firestore
```

### Architectural Layers

1. **Presentation Layer (`src/components/` & `src/components/admin/`):** Functional React components styled with Tailwind CSS (`src/index.css`) using `data-theme` switching for Light/Dark modes.
2. **State & Auth Context (`src/context/PortfolioContext.tsx`):** Subscribes to Firebase `onAuthStateChanged`, tracks Express/Vercel password session state (`expressUsername`), computes `isAdmin` and `publicContent` (filtering out `"draft"` items), and exposes CMS actions to components.
3. **Service Abstraction Layer (`src/services/portfolioService.ts`):** Probes `GET /api/portfolio` once per session (`isExpressBackendAvailable`) to decide whether Express JSON endpoints or direct Firestore SDK calls handle reads, writes, comments, contact messages, analytics increments, backups, and uploads.
4. **Validation & Domain Logic (`src/utils/cmsValidation.ts`, `src/utils/portfolioLogic.ts`):** Centralizes URL/Data URL checks, field length clamping, document ID regex validation, MIME type enforcement, route parsing, contact form validation, theme resolution, and non-destructive merge logic.
5. **Backend & Rules Layer (`server.ts`, `server/localDb.ts`, `api/`, `firestore.rules`):** Enforces authentication, schema invariants, atomic writes, and safe static headers.

---

## 6. Hybrid Database Architecture

The application supports seamless operation in two persistence modes without modifying UI components.

### Mode A: Local Express Mode (`server/localDb.ts`)

When `server.ts` is running (`npm run dev` or Node production server), `GET /api/portfolio` responds with `200 OK` and `Content-Type: application/json`. The service layer caches `expressKnownAvailable = true` and routes all operations to Express REST endpoints backed by `data/portfolio-db.json`.

- **Atomic Writes:** Writes go to a uniquely named temporary file (`<dbFile>.<pid>.<uuid>.tmp`) and are atomically renamed over `data/portfolio-db.json` to reduce corruption risk on interruption.
- **Automatic Seeding:** If `data/portfolio-db.json` is missing or unreadable, `readOrInitialize()` seeds it from `DEFAULT_PORTFOLIO_CONTENT` in `src/data/resumeData.ts`.
- **Credential Storage:** Custom local admin credentials are stored in the `adminCredentials` field using a 16-byte random salt and 64-byte `crypto.scryptSync` derived hash (`salt:hexHash`).
- **Tombstone Tracking:** Deleting an item records its ID inside `deletedDocIds` (capped at 1,000 IDs per collection) so subsequent non-destructive merges/syncs do not resurrect deleted items.
- **Optional Cloud Mirroring:** If an administrator is *also* signed into Firebase Google Admin while running Express locally, writes mirror to Cloud Firestore and the dashboard offers one-click bidirectional non-destructive sync (`syncLocalAndCloudPortfolio`).

### Mode B: Cloud Deployment Mode (Firebase Cloud Firestore)

When deployed statically (e.g., on Vercel), `/api/portfolio` does not exist and falls through to `index.html` (non-JSON response). `portfolioService.ts` sets `expressKnownAvailable = false` and performs all portfolio reads/writes directly against Cloud Firestore (`(default)` database) using bounded cursor pagination (`FIRESTORE_PAGE_SIZE = 100`, up to `MAX_FIRESTORE_PAGES = 50`).

- **Non-Destructive Client Vault:** Both modes merge with a client-side Persistent Vault stored in `localStorage` (`portfolio_persistent_vault_v1`, up to ~4.2 MB) and **IndexedDB** (`shagor_portfolio_vault_db`). If a backend is temporarily unavailable, the UI falls back to `portfolio_last_good_content_v1` in `localStorage` or `DEFAULT_PORTFOLIO_CONTENT` and surfaces a warning message in the Admin Dashboard.
- **Media Handling Differences:** Images are compressed client-side via `<canvas>` to bounded base64 Data URLs (`<= 750,000` chars) in *both* modes so they sync cleanly without broken `/uploads/` links. PDFs `<= 750,000` Data URL chars are stored inline; larger PDFs and videos require Express (`POST /api/upload`) or an external HTTPS URL on static hosting.

### Database Collections & Schema

The collections below match `firestore.rules`, `firebase-blueprint.json`, `src/services/portfolioService.ts`, and `server/localDb.ts` (note: earlier documentation incorrectly referred to `skillCategories` as `skills`).

| Collection / Path | Document Type | Public Access | Admin Access | Purpose |
| --- | --- | --- | --- | --- |
| `siteSettings/{settingId}` (`main`) | Singleton | `get` (`main` only) | `list`, `create`, `update`, `delete` | Global branding, contact info, resume/portrait URLs, section copy, visibility toggles, and default nav labels |
| `navItems/{navId}` | CMS Collection | `get`/`list` (`visibility == 'public'`) | Full CRUD | Dynamic top navigation bar items, targets, styles (`link` / `cta`), and sort order |
| `heroStats/{statId}` | CMS Collection | `get`/`list` (`visibility == 'public'`) | Full CRUD | Bottom KPI strip metrics in the Hero section (`briefcase`, `servers`, `graduation`, `award`) |
| `heroStackTiles/{tileId}` | CMS Collection | `get`/`list` (`visibility == 'public'`) | Full CRUD | Orbital/stack technology tiles mapped to skill category titles |
| `educationItems/{eduId}` | CMS Collection | `get`/`list` (`visibility == 'public'`) | Full CRUD | Academic degree timeline entries in the About section |
| `trainingCourses/{courseId}` | CMS Collection | `get`/`list` (`visibility == 'public'`) | Full CRUD | Training courses and certificate image/PDF URLs & filenames |
| `experiences/{expId}` | CMS Collection | `get`/`list` (`visibility == 'public'`) | Full CRUD | Work experience roles, badges, tags, and highlights |
| `projects/{projectId}` | CMS Collection | `get`/`list` (`visibility == 'public'`) | Full CRUD | Portfolio projects, architecture highlights, deliverables, stack, and repo URLs |
| `skillCategories/{catId}` | CMS Collection | `get`/`list` (`visibility == 'public'`) | Full CRUD | Grouped technical skill cards and skill tag arrays |
| `blogPosts/{postId}` | CMS Collection | `get`/`list` (`public`); restricted `views`/`likes` `update` | Full CRUD | Engineering blog posts, optional media, engagement counters, takeaways, and body paragraphs |
| `blogPosts/{postId}/comments/{commentId}` | Subcollection | `get`/`list`/`create` (on `public` parent post only) | `get`/`list`/`delete` | Public reader comments on published blog posts (`update` disabled) |
| `contactMessages/{messageId}` | Protected PII | `create` only (`status == 'unread'`) | `get`, `list`, `update` (`status` only), `delete` | Visitor inquiries submitted via the Contact form |
| `admins/{adminUid}` | Role Registry | `get` own doc (if email verified) | `get`, `list`, `create`, `delete` (`update` disabled) | UID-based administrator allowlist extending email allowlist |
| `test/connection` | Health Probe | `get` only | `get` only | Connectivity check document queried by `src/firebase.ts` in non-Express mode |

*(In `server/localDb.ts`, the same 9 CMS collections and `settings` live inside `content`, while `blogComments`, `contactMessages`, `adminCredentials`, and `deletedDocIds` are top-level properties in `data/portfolio-db.json`.)*

---

## 7. Project Directory Structure

Generated directly from the actual repository contents:

```text
.
├── .env.example                    # Environment variable template (no secret values)
├── .gitignore                      # Git ignore rules
├── eslint.config.mjs               # ESLint flat config with Firebase security rules plugin
├── firebase-applet-config.json     # Firebase Web client config & Firestore database ID
├── firebase-blueprint.json         # JSON schema blueprint for all 13 Firestore entity paths
├── firebase.json                   # Firebase CLI config pointing to firestore.rules
├── firestore.rules                 # Cloud Firestore security & schema validation rules
├── index.html                      # HTML entry point, metadata, favicon, Google Fonts
├── metadata.json                   # Application metadata
├── package.json                    # Scripts and dependencies
├── README.md                       # Project documentation (this file)
├── security_spec.md                # Security invariants & adversarial test payload spec
├── server.ts                       # Express REST API, upload handler, Vite dev middleware & prod static server
├── tsconfig.json                   # TypeScript compiler configuration
├── vercel.json                     # Vercel SPA rewrite rules (excluding /api/*)
├── vite.config.ts                  # Vite config (React, Tailwind, src/assets copy plugin, HMR toggle)
├── api/                            # Optional Vercel serverless authentication endpoints
│   ├── _vercelAuth.ts              # Constant-time checks & HMAC session token helpers
│   ├── vercelAuth.test.ts          # Unit tests for Vercel auth helpers & handlers
│   └── auth/
│       ├── login.ts                # POST /api/auth/login
│       ├── session.ts              # GET /api/auth/session
│       └── status.ts               # GET /api/auth/status
├── data/
│   └── portfolio-db.json           # File-backed JSON database used in Express mode
├── public/
│   ├── favicon.svg                 # Custom SVG monogram favicon
│   ├── assets/
│   │   └── aistudio/               # Static media assets & resume PDF (85 files)
│   └── certificates/               # Default SVG certificates (4 files)
│       ├── ccna-atova.svg
│       ├── devops-cloud-bongodev.svg
│       ├── mtcna-atova.svg
│       └── system-security-cisco.svg
├── server/
│   ├── localDb.ts                  # Local JSON DB engine, sanitization, scrypt auth & tombstones
│   └── localDb.test.ts             # Unit tests for localDb
├── uploads/                        # Runtime directory for Express binary uploads (created at startup)
└── src/
    ├── App.tsx                     # Root component wrapped in ErrorBoundary & PortfolioProvider; SPA routing & theme state
    ├── firebase.ts                 # Firebase App, Auth, Firestore initialization & connection test
    ├── index.css                   # Tailwind CSS v4 import, keyframes, Light/Dark theme rules
    ├── main.tsx                    # React root mount rendering <App />
    ├── assets/
    │   └── images/                 # Bundled hero, blog banner, and project architecture images (5 files)
    ├── components/
    │   ├── AboutSection.tsx        # About, career goal, education, training & certificate preview modal
    │   ├── BlogSection.tsx         # Engineering blog feed (12/page), reader modal, likes, views & comments
    │   ├── ContactSection.tsx      # Contact details, copy-email button & validated inquiry form
    │   ├── ErrorBoundary.tsx       # React class error boundary fallback UI
    │   ├── ExperienceSection.tsx   # Mobile stacked list & desktop tabbed experience showcase
    │   ├── HeroDevOpsVisual.tsx    # Custom SVG DevOps cloud/server cluster & 4 orbital stack tiles
    │   ├── HeroSection.tsx         # Hero banner, animated name, CTAs, KPI bar & resume modal
    │   ├── Navbar.tsx              # Sticky navbar, theme toggle, dynamic CTA & mobile sub-nav
    │   ├── PdfCanvasViewer.tsx     # pdfjs-dist canvas PDF renderer with download/open fallback
    │   ├── ProjectArchitecturePage.tsx # Dedicated project case-study route (/projects/:id or ?project=:id)
    │   ├── ProjectsSection.tsx     # Responsive projects grid linking to architecture pages
    │   ├── SkillsSection.tsx       # Categorized skill cards with highlight support
    │   └── TechIcons.tsx           # Brand logo mark, stack icons & skyline backdrop SVGs
    ├── components/admin/
    │   ├── AccountSecurityEditor.tsx # Admin login credentials & session summary panel
    │   ├── AdminAnalyticsCharts.tsx  # Responsive 2×2 SVG analytics charts grid
    │   ├── AdminDashboard.tsx        # Admin login screen, KPI overview, sync/backup & sidebar tabs
    │   ├── CollectionEditors.tsx     # CRUD editors for all collections + blog comment moderation
    │   ├── InboxEditor.tsx           # Contact form copy editor & visitor inquiry inbox
    │   ├── MediaUploadField.tsx      # PC upload / Data URL / URL field with live image, video & PDF preview
    │   ├── NavEditor.tsx             # Navigation preview, CRUD & up/down position reordering
    │   └── SiteSettingsEditors.tsx   # Profile, Hero, About & reusable section heading editors
    ├── context/
    │   └── PortfolioContext.tsx    # React context for content, auth state & CMS actions
    ├── data/
    │   └── resumeData.ts           # TypeScript interfaces & DEFAULT_PORTFOLIO_CONTENT seed data
    ├── services/
    │   └── portfolioService.ts     # Hybrid Express/Firestore API, auth, uploads, vault & sync layer
    └── utils/
        ├── cmsValidation.ts        # Validation, sanitization, safe URL/Data URL checks & vault merge
        ├── cmsValidation.test.ts   # Unit tests for CMS validation & merge logic
        ├── portfolioLogic.ts       # Route parsing, theme resolution, contact validation & UI selectors
        └── portfolioLogic.test.ts  # Unit tests for routing, filtering, theme & metadata logic
```

---

## 8. Installation and Local Development

### Prerequisites

- **Node.js** `20+` (verified locally with `v22.24.0`)
- **npm** `10+` (verified locally with `10.9.9`)
- **Git**

### Step 1: Clone the Repository

```bash
git clone https://github.com/shagor78/shagor-protfolio-university-1.1.git
cd shagor-protfolio-university-1.1
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Configure Environment Variables

Copy the template file and fill in any values needed for your environment:

```bash
cp .env.example .env
```

For basic local Express development, no secrets are strictly required to browse the portfolio or create initial local admin credentials through First-Time Setup on `/admin`. See [Section 9: Environment Variables](#9-environment-variables) for details on every variable.

### Step 4: Optional Firebase Configuration

- The repository includes `firebase-applet-config.json` targeting the project configured for this app. To connect your own Firebase project, either replace `firebase-applet-config.json` with your Firebase Web App config or set the `VITE_FIREBASE_*` environment variables in `.env` (which take priority over `firebase-applet-config.json` in `src/firebase.ts`).
- Enable **Google Sign-In** (and optionally **Email/Password**) in Firebase Console → Authentication → Sign-in method.
- Add `localhost` to **Authorized domains** in Firebase Console → Authentication → Settings if testing Google Sign-In locally.

### Step 5: Start the Development Server

The `dev` script in `package.json` runs `tsx server.ts`, mounting Vite middleware inside Express on port `3000` (`0.0.0.0`):

```bash
npm run dev
```

### Step 6: Access Local URLs

- **Portfolio Home:** `http://localhost:3000/`
- **Engineering Blog:** `http://localhost:3000/blog` (or `/#blog`)
- **Project Architecture Page:** `http://localhost:3000/?project=<project-id>` (or `/projects/<project-id>`)
- **Admin CMS Dashboard:** `http://localhost:3000/admin` (also `/#admin` or `/?admin=1`)

### Available `package.json` Scripts

| Command | Script Definition | Description |
| --- | --- | --- |
| `npm run dev` | `tsx server.ts` | Starts the Express backend with Vite middleware on port `3000` |
| `npm run build` | `vite build` | Builds the production frontend bundle into `dist/` |
| `npm run preview` | `vite preview` | Serves the built `dist/` bundle locally via Vite |
| `npm start` | `node server.ts` | Starts `server.ts` directly with Node.js (use `NODE_ENV=production`) |
| `npm run lint` | `tsc --noEmit` | Runs TypeScript type checking without emitting files |
| `npm run clean` | `rm -rf dist server.js` | Removes build output artifacts |

> **Runtime Note:** `npm start` invokes `node server.ts` directly. On Node.js 22, native TypeScript execution depends on type-stripping compatibility (verified on `server/localDb.ts`, while full production runtime execution of `node server.ts` was not started during this documentation review). If your Node.js version requires a loader, run `NODE_ENV=production npx tsx server.ts`.

---

## 9. Environment Variables

All variables below were verified from `.env.example` and source code references (`process.env.*` / `import.meta.env.*`). **Never commit real passwords, signing secrets, or service account credentials.**

| Variable | Scope | Template (`.env.example`) | Required | Purpose |
| --- | --- | --- | --- | --- |
| `ADMIN_USERNAME` | Server (Express & Vercel) | Yes | Optional | Administrator username for `/api/auth/login` in Express or Vercel serverless auth |
| `ADMIN_EMAIL` | Server (Vercel) | Yes | Optional | Fallback identifier read by `api/_vercelAuth.ts` if `ADMIN_USERNAME` is unset |
| `ADMIN_PASSWORD` | Server (Express & Vercel) | Yes | Optional | Administrator password for `/api/auth/login` in Express or Vercel serverless auth |
| `SESSION_SECRET` | Server (Express & Vercel) | Yes | Recommended | Secret key used to sign HMAC-SHA256 admin session tokens (`24h` TTL). Without it, Express uses a random per-process secret (sessions reset on restart) and Vercel derives a key from credentials |
| `DISABLE_HMR` | Vite Dev Server | Yes | Optional | Set to `true` to disable Vite HMR and file watching (used in hosted preview sandboxes) |
| `PORT` | Server (`server.ts`) | Not in template | Optional | HTTP listening port for Express (defaults to `3000`) |
| `NODE_ENV` | Server (`server.ts`) | Not in template | Optional | When set to `production`, Express serves static files from `dist/` instead of Vite dev middleware |
| `VITE_FIREBASE_API_KEY` | Client (`src/firebase.ts`) | Yes | Optional* | Overrides `firebase-applet-config.json` `apiKey` |
| `VITE_FIREBASE_APP_ID` | Client (`src/firebase.ts`) | Yes | Optional* | Overrides `firebase-applet-config.json` `appId` |
| `VITE_FIREBASE_AUTH_DOMAIN` | Client (`src/firebase.ts`) | Yes | Optional* | Overrides `firebase-applet-config.json` `authDomain` |
| `VITE_FIREBASE_DATABASE_ID` | Client (`src/firebase.ts`) | Yes | Optional* | Overrides Firestore database ID (uses default database when empty or `(default)`) |
| `VITE_FIREBASE_MEASUREMENT_ID` | Client (`src/firebase.ts`) | Yes | Optional* | Overrides `firebase-applet-config.json` `measurementId` |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Client (`src/firebase.ts`) | Yes | Optional* | Overrides `firebase-applet-config.json` `messagingSenderId` |
| `VITE_FIREBASE_PROJECT_ID` | Client (`src/firebase.ts`) | Yes | Optional* | Overrides `firebase-applet-config.json` `projectId` |
| `VITE_FIREBASE_STORAGE_BUCKET` | Client (`src/firebase.ts`) | Yes | Optional* | Overrides `firebase-applet-config.json` `storageBucket` |

*\*Optional when `firebase-applet-config.json` is already present in the repository root.*

---

## 10. REST API Documentation

### A. Express Backend Endpoints (`server.ts`)

Protected endpoints accept an `Authorization: Bearer <token>` header containing either a valid HMAC-signed admin session token (issued by `/api/auth/login` or `/api/auth/setup`) **or** a verified Firebase ID token belonging to an email-verified administrator in the allowlist.

#### Authentication & Credentials

| Method | Endpoint | Auth Required | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/auth/status` | Public | Returns `{ backend: "express", hasCustomCredentials, envConfigured }` |
| `GET` | `/api/auth/session` | Admin (`Bearer`) | Validates current session token and returns `{ authenticated, method, username }`; `401` if invalid |
| `POST` | `/api/auth/setup` | Public (one-time) | Creates initial salted-`scrypt` admin credentials when neither DB credentials nor `ADMIN_PASSWORD` exist; returns `403` once configured |
| `POST` | `/api/auth/login` | Public | Authenticates username/password against local DB hash or `ADMIN_USERNAME`/`ADMIN_PASSWORD` env vars; issues 24h signed token |
| `PUT` | `/api/auth/credentials` | Admin (`Bearer`) | Updates admin username & password (requires `currentPassword` when already using password auth) and returns a refreshed token |

#### Portfolio & CMS Management

| Method | Endpoint | Auth Required | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/portfolio` | Optional Admin | Returns portfolio content, `isSeeded`, `needsNavSeed`, and `deletedDocIds`. Unauthenticated callers receive `"public"` items only; admins receive drafts too |
| `POST` | `/api/portfolio/seed` | Admin (`Bearer`) | Non-destructive restore of missing default portfolio items while preserving custom content |
| `GET` | `/api/portfolio/backup` | Admin (`Bearer`) | Exports full JSON backup bundle (`version`, `exportedAt`, `content`, `blogComments`) |
| `POST` | `/api/portfolio/sync` | Admin (`Bearer`) | Syncs/imports portfolio content and comments into local DB using `mode: "merge"` (default) or `"replace"` |
| `PUT` | `/api/settings` | Admin (`Bearer`) | Validates and saves global `SiteSettings` |
| `PUT` | `/api/cms/navItems/order` | Admin (`Bearer`) | Reorders navigation bar items in bulk based on supplied array order |
| `PUT` | `/api/cms/:collection/:id` | Admin (`Bearer`) | Creates or updates a sanitized document in any allowed CMS collection (`navItems`, `heroStats`, `heroStackTiles`, `educationItems`, `trainingCourses`, `experiences`, `projects`, `skillCategories`, `blogPosts`) |
| `DELETE` | `/api/cms/:collection/:id` | Admin (`Bearer`) | Deletes a document from an allowed CMS collection and records its ID in `deletedDocIds` |

#### Blog Engagement & Comments

| Method | Endpoint | Auth Required | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/blog/:id/view` | Public | Increments `views` by 1 on a `"public"` blog post |
| `POST` | `/api/blog/:id/like` | Public | Updates `likes` on a `"public"` blog post (`body: { delta: 1 \| -1 }`, clamped `>= 0`) |
| `GET` | `/api/blog/comments` | Optional Admin | Lists all comments (public posts only unless authenticated as admin) |
| `GET` | `/api/blog/:id/comments` | Optional Admin | Lists comments for a specific blog post sorted newest-first |
| `POST` | `/api/blog/:id/comments` | Public | Posts a validated comment (`authorName` 2–80 chars, `text` 2–1,000 chars) on a `"public"` post |
| `DELETE` | `/api/blog/:id/comments/:commentId` | Admin (`Bearer`) | Deletes a visitor comment by post ID and comment ID |

#### Contact Inquiries & File Uploads

| Method | Endpoint | Auth Required | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/contact` | Public | Submits a contact inquiry (forces initial status `"unread"`) |
| `GET` | `/api/contact` | Admin (`Bearer`) | Lists all submitted contact messages newest-first |
| `PATCH` | `/api/contact/:id` | Admin (`Bearer`) | Updates a contact message's `status` (`"unread"`, `"read"`, or `"archived"`) |
| `DELETE` | `/api/contact/:id` | Admin (`Bearer`) | Permanently deletes a contact message |
| `POST` | `/api/upload?kind=<kind>` | Admin (`Bearer`) | Accepts raw binary body (`X-File-Name` header) for `kind` in `resume`, `certificate`, `blog`, `project`, or `general`. Enforces MIME allowlist and size caps (`30 MB` for `blog`, `15 MB` for others); stores under `/uploads/` |

#### Static Routes

- `GET /uploads/*` — Serves uploaded assets with `X-Content-Type-Options: nosniff`, `Content-Disposition: inline` for `.pdf` files, and a sandboxed CSP (`default-src 'none'; style-src 'unsafe-inline'; sandbox`) for `.svg` files (`maxAge: '7d'`).
- `GET *` (when `NODE_ENV === 'production'`) — Serves `dist/index.html` for SPA client-side routes.

### B. Vercel Serverless Endpoints (`api/auth/*`)

These lightweight Node.js serverless handlers operate independently of Express when deployed to Vercel:

| Method | Endpoint | Source File | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/auth/status` | `api/auth/status.ts` | Reports `{ backend: "vercel", hasCustomCredentials, envConfigured }` based on `ADMIN_USERNAME`/`ADMIN_EMAIL` and `ADMIN_PASSWORD` |
| `POST` | `/api/auth/login` | `api/auth/login.ts` | Compares credentials in constant time and issues a 24h HMAC-SHA256 Bearer token (`503` if env vars unset, `401` if invalid) |
| `GET` | `/api/auth/session` | `api/auth/session.ts` | Verifies the Bearer token and returns `{ authenticated, method: "password", username }` |

> **Important Architectural Distinction:** On Vercel, only `/api/auth/*` serverless routes exist. Portfolio content operations use Firebase Cloud Firestore directly, which requires a verified **Firebase Auth** session (e.g., Google Sign-In) for admin writes under `firestore.rules`. A Vercel env-var Bearer token authenticates `/api/auth/session` and unlocks the local vault UI, **not** Cloud Firestore writes.

---

## 11. Admin Dashboard & CMS

Navigating to `/admin` (or `/#admin` / `/?admin=1`) loads `src/components/admin/AdminDashboard.tsx`.

### Authentication Flow

- **Express Mode:** Supports username/password login (backed by `data/portfolio-db.json` or `ADMIN_USERNAME`/`ADMIN_PASSWORD`), one-time First-Time Setup if no password is configured yet, and Firebase Google Sign-In.
- **Static / Firebase Cloud Mode:** Uses **Firebase Authentication** with Google Sign-In (`signInWithPopup`) or linked Email/Password auth. Access is granted only when `user.emailVerified` is `true` and the account matches the administrator allowlist or exists at `/admins/{uid}` in Cloud Firestore.
- **Private Credentials Policy:** Administrator email addresses, passwords, and login credentials are not published in this README.

### CMS Sidebar Modules

| Group | Tab | Component(s) | Responsibilities |
| --- | --- | --- | --- |
| **Overview** | Dashboard Overview | `AdminDashboard.tsx`, `AdminAnalyticsCharts.tsx` | Traffic/engagement KPI cards, 2×2 SVG charts, quick-edit summary cards, default seed restore, local-to-cloud sync, and JSON backup export/import |
| **Overview** | Username & Password | `AccountSecurityEditor.tsx` | Displays active auth mode and provides credential change form (Express `scrypt` or Firebase password/email update) |
| **Content** | Navigation Bar | `NavEditor.tsx` | Live mini preview, add/edit/hide/delete nav links, section presets, `link`/`cta` placement, and up/down reordering |
| **Content** | Brand & Resume PDF | `SiteSettingsEditors.tsx` (`ProfileNavbarEditor`) | Branding, name, role, location, contact links, social handles, and Resume PDF upload/URL |
| **Content** | Hero & Tech Grid | `SiteSettingsEditors.tsx` (`HeroCopyEditor`), `CollectionEditors.tsx` (`HeroStatsEditor`, `HeroStackTilesEditor`) | Hero greeting, bio, CTAs, portrait upload, KPI strip items, and stack tile links |
| **Content** | About, Edu & Certs | `SiteSettingsEditors.tsx` (`AboutCopyEditor`), `CollectionEditors.tsx` (`EducationEditor`, `TrainingCoursesEditor`) | Biography paragraphs, career goal, section visibility toggles, degrees, and training certificate uploads |
| **Portfolio** | Experience Tabs | `SiteSettingsEditors.tsx`, `CollectionEditors.tsx` (`ExperienceEditor`) | Work experience roles, badges, tags, highlights, ordering, and draft/public status |
| **Portfolio** | Projects | `SiteSettingsEditors.tsx`, `CollectionEditors.tsx` (`ProjectsEditor`) | Project cards, cover images, repo URLs, stack lists, architecture highlights, and deliverables |
| **Portfolio** | Technical Skills | `SiteSettingsEditors.tsx`, `CollectionEditors.tsx` (`SkillsEditor`) | Skill categories, groups, skill badge lists, ordering, and draft/public status |
| **Publish** | Blog Posts | `SiteSettingsEditors.tsx`, `CollectionEditors.tsx` (`BlogPostsEditor`) | Create/edit/publish/draft articles with image/video upload, key takeaways, body paragraphs, and per-post visitor comment moderation |
| **Publish** | Contact & Inbox | `InboxEditor.tsx` | Editable contact section copy and inquiry inbox with `all`/`unread`/`read`/`archived` tabs, reply links, and deletion |

---

## 12. Security Implementation

The project documents security invariants and adversarial test cases in `security_spec.md`. Note that this application **has not undergone a formal third-party security audit**.

### Implemented Protections

- **Default-Deny Firestore Rules (`firestore.rules`):** Global `match /{document=**} { allow read, write: if false; }` ensures any unmatched path is denied by default.
- **Verified Administrator Authorization:**
  - `firestore.rules` (`isAdmin()`), `server.ts` (`verifyAdminAuth`), and `src/utils/cmsValidation.ts` (`isAuthorizedAdminEmail`) require `email_verified == true` before granting allowlist-based admin access.
  - Cloud Firestore also supports dynamic UID-based admin records under `/admins/{adminUid}` (non-admins cannot self-create or escalate privileges).
- **Cryptographic Token & Password Handling:**
  - Express verifies Firebase ID tokens server-side with `firebase-admin` (`adminAuth.verifyIdToken`).
  - Local Express passwords use salted `crypto.scryptSync` (16-byte random salt, 64-byte hash) verified with `crypto.timingSafeEqual`.
  - Bearer session tokens (`24h` TTL) are HMAC-SHA256 signed and compared in constant time (`constantTimeStringEqual` via SHA-256 digest + `crypto.timingSafeEqual`).
- **Strict Schema & Bounds Validation:**
  - Firestore rules check `hasAll()`, `hasOnly()` (blocking shadow/ghost fields), exact string length caps (up to `750,000` bytes for permitted inline Data URLs), `request.time` server timestamp equality on writes, and strict document ID regex (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
  - Client and server helpers (`src/utils/cmsValidation.ts`, `server/localDb.ts`) clamp string lengths, restrict array sizes, and validate safe URL/Data URL schemes (blocking `javascript:` and unpermitted MIME types).
- **Protected Engagement & PII Isolation:**
  - Public visitors can only modify `views` (`+1` max per write) and `likes` (`-1` to `+1` per write, non-negative) on `"public"` blog posts while preserving all other fields and `updatedAt`.
  - `contactMessages` enforces write-only public creation (`status == 'unread'`, `createdAt == request.time`) and restricts `get`, `list`, status `update`, and `delete` strictly to verified admins.
  - Blog comments cannot be edited after creation (`allow update: if false;`) and can only be deleted by admins.
- **File Upload Hardening:** Both client (`validateUploadFile`) and server (`POST /api/upload`) restrict uploads to an explicit MIME allowlist per upload `kind` and enforce size limits (`30 MB` for blog media, `15 MB` for others). Stored files use generated random filenames and sanitized original display names. Served `/uploads/*` responses include `X-Content-Type-Options: nosniff`, `Content-Disposition: inline` for PDFs, and a sandboxed CSP header for SVGs.
- **Environment Variable Protection:** Private server credentials (`ADMIN_USERNAME`, `ADMIN_PASSWORD`, `SESSION_SECRET`) are read exclusively server-side (`server.ts`, `api/_vercelAuth.ts`) and are never prefixed with `VITE_`. `.env.example` contains empty placeholders only.

### Recommended Future Security Improvements

- Migrate hardcoded administrator allowlist emails entirely to server-managed configuration / Firebase Custom Claims or the `/admins/{uid}` collection.
- Add server-side rate limiting and CAPTCHA/bot protection on public endpoints (`POST /api/contact`, `POST /api/blog/:id/comments`, `POST /api/auth/login`, `POST /api/blog/:id/like`, `POST /api/blog/:id/view`).
- Store admin session tokens in `HttpOnly`, `Secure`, `SameSite` cookies rather than in-memory JS variables (note: in-memory tokens already avoid `localStorage` XSS exposure, though they clear on page refresh).
- Enforce magic-byte file signature inspection on `POST /api/upload` in addition to MIME header/extension checks.
- Require a mandatory `SESSION_SECRET` in production rather than falling back to random or credential-derived keys.
- Test `firestore.rules` dynamically using the Firebase Local Emulator Suite against the 12 adversarial payloads in `security_spec.md`.

---

## 13. Testing and Validation

All commands below were actually executed during this documentation verification pass.

### Test Suites Executed

```bash
npx tsx --test server/localDb.test.ts src/utils/cmsValidation.test.ts src/utils/portfolioLogic.test.ts api/vercelAuth.test.ts
```

**Verified Result:** `31 passed, 0 failed` (`duration_ms: 1282.52 ms`).

| Test File | Test Count | Coverage Verified |
| --- | --- | --- |
| `api/vercelAuth.test.ts` | 2 | Constant-time credential matching, HMAC token signing/tamper rejection, and `/api/auth/status`, `/login`, `/session` handler responses |
| `server/localDb.test.ts` | 6 | Auto-seeding, `updateSettings` URL safety, CRUD/reordering/visibility filtering/delete, blog views/likes clamping & contact inbox lifecycle, salted `scrypt` credential hashing/update, and non-destructive reset preserving tombstones |
| `src/utils/cmsValidation.test.ts` | 13 | Document ID/slug safety, URL/nav target filtering, sanitization bounds across entities, analytics computation, upload MIME/size limits, sorting/filtering, Data URL checks, vault/non-destructive merge, login identifier checks, and Firebase Auth error formatting |
| `src/utils/portfolioLogic.test.ts` | 10 | Project/skill filter helpers, resume metadata invariants, contact form validation, SPA route resolution (`/`, `/blog`, `/projects/:id`, `/admin`), blog illustration uniqueness, name animation splitting, theme defaulting, orbital tile mapping, and mobile nav selection |

### Static Validation & Build Commands Executed

| Check | Command | Verified Result |
| --- | --- | --- |
| **TypeScript Type Check** | `npm run lint` (`tsc --noEmit`) | Passed (exit code `0`) |
| **Firestore Security Rules Lint** | `npx eslint firestore.rules` | Passed (exit code `0`, no warnings/errors) |
| **Production Build** | `npm run build` (`vite build`) | Passed (exit code `0`, built `1709` modules in `1.06s`) |

**Observed Informational Build Notes:**
- Vite 8 emitted a deprecation notice regarding `__dirname` in `vite.config.ts` (`import.meta.dirname` recommended in future Vite majors).
- Vite reported a client bundle chunk size notice (`dist/assets/index-*.js` ~1,913.77 kB raw / 526.98 kB gzip; `pdf.worker.min-*.mjs` ~1,271.91 kB) and suggested dynamic imports/code-splitting.

### Not Executed in This Review

- End-to-end browser automation (Playwright/Cypress) and Firebase Emulator dynamic rules tests against `security_spec.md` are **not included** in this repository and were not run.
- Live production endpoint verification against `https://www.shagor-portfolio.bond` was not performed.

---

## 14. Deployment Guide

### Deployment Architecture Summary

| Deployment Mode | Hosting | Database | Primary Admin Auth | File Uploads |
| --- | --- | --- | --- | --- |
| **Cloud Production** | Vercel (Static SPA + `/api/auth/*`) | Firebase Cloud Firestore (`(default)`) | Firebase Authentication (Google Sign-In / Email+Password) | Compressed inline Data URLs (`<= 750 KB` chars) or external HTTPS links |
| **Full-Stack Node.js** | Node.js server (`server.ts`) | `data/portfolio-db.json` (plus optional Firestore mirror) | Express `scrypt` login, env vars, or Firebase ID token | Inline Data URLs for images/compact PDFs; `/uploads/` disk for large PDFs/videos |

### 1. GitHub & Vercel Deployment

1. Push the repository to GitHub (`main` branch):
   ```bash
   git add .
   git commit -m "Update documentation and project files"
   git push origin main
   ```
2. Import the repository in **Vercel** (`Framework Preset: Vite`, `Build Command: npm run build`, `Output Directory: dist`).
3. Add required Environment Variables under **Vercel Project Settings → Environment Variables** (`VITE_FIREBASE_*` if overriding `firebase-applet-config.json`; optionally `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and a strong `SESSION_SECRET` for `/api/auth/*`).
4. Connect the custom domain (`shagor-portfolio.bond` / `www.shagor-portfolio.bond`) in **Vercel → Settings → Domains** and configure DNS records as instructed by Vercel.

### 2. SPA Routing Configuration (`vercel.json`)

Direct requests and page refreshes on routes like `/admin`, `/blog`, or `/projects/:id` are rewritten to `/index.html` while keeping `/api/*` serverless routes untouched:

```json
{
  "rewrites": [
    {
      "source": "/((?!api/).*)",
      "destination": "/index.html"
    }
  ]
}
```

### 3. Firebase Configuration & Security Rules Deployment

1. Ensure the Cloud Firestore database `(default)` is created in the Firebase Console for your target project.
2. Under **Firebase Console → Authentication → Settings → Authorized domains**, add your live domains (`shagor-portfolio.bond`, `www.shagor-portfolio.bond`, and any Vercel preview domains) so Google Sign-In popups succeed.
3. Deploy `firestore.rules` via the Firebase CLI:
   ```bash
   npx firebase-tools login
   npx firebase-tools deploy --only firestore:rules --project <YOUR_FIREBASE_PROJECT_ID>
   ```
4. **Authentication Note for Vercel:** Use **Google Sign-In** (or a linked Firebase Email/Password admin account) on `/admin` when editing live Cloud Firestore data. Vercel's optional `ADMIN_USERNAME`/`ADMIN_PASSWORD` endpoints issue an app session token for `/api/auth/session`, which cannot authorize Firestore writes under `firestore.rules`.

---

## 15. Screenshots

> Replace the placeholder blocks below with actual captured screenshots before submitting to your instructor. Suggested storage location: `docs/screenshots/`.

| # | Screen / View | Suggested Capture | Placeholder |
| --- | --- | --- | --- |
| 1 | **Portfolio Homepage (Hero)** | Light & Dark mode views showing navbar, animated name, CTAs, DevOps SVG visual, and KPI bar | `<!-- ![Portfolio Homepage](docs/screenshots/01-homepage.png) -->` |
| 2 | **About & Experience Sections** | Bio, career goal, education, training certificates, and desktop tabbed experience view | `<!-- ![About and Experience](docs/screenshots/02-about-experience.png) -->` |
| 3 | **Projects Showcase** | Responsive 3-column projects grid with architecture links and GitHub links | `<!-- ![Projects Showcase](docs/screenshots/03-projects.png) -->` |
| 4 | **Project Architecture Page** | Dedicated `/?project=<id>` or `/projects/<id>` case study page | `<!-- ![Project Architecture](docs/screenshots/04-project-architecture.png) -->` |
| 5 | **Engineering Blog** | Blog feed with hero banner, post cards, view/like counters, and expanded comments | `<!-- ![Engineering Blog](docs/screenshots/05-blog.png) -->` |
| 6 | **Resume & Certificate Viewer** | Inline `PdfCanvasViewer` modal displaying the resume PDF and a certificate preview | `<!-- ![Resume and Certificate Viewer](docs/screenshots/06-pdf-viewer.png) -->` |
| 7 | **Admin Login** | `/admin` authentication screen | `<!-- ![Admin Login](docs/screenshots/07-admin-login.png) -->` |
| 8 | **Admin Dashboard Overview** | KPI cards, sync/backup toolbar, and quick-jump section summary | `<!-- ![Admin Dashboard](docs/screenshots/08-admin-dashboard.png) -->` |
| 9 | **CMS Content Management** | One or more editors (e.g., Projects editor, Nav reorder, Blog editor with comment moderation) | `<!-- ![CMS Management](docs/screenshots/09-cms-management.png) -->` |
| 10 | **Analytics Dashboard** | 2×2 custom SVG charts (Views line chart, Engagement bars, Category donut, Visibility bars) | `<!-- ![Analytics Dashboard](docs/screenshots/10-analytics.png) -->` |

---

## 16. Limitations

1. **No Cloud Object Storage Integration:** Large PDFs (`> 750 KB` Data URL) and video uploads require the local Express server (`POST /api/upload`) or an external HTTPS URL. Firebase Storage or S3 is not wired up.
2. **Ephemeral Local Filesystem on Serverless/Container Hosts:** `data/portfolio-db.json` and `/uploads/` persist reliably only on persistent disks. Container restarts without mounted volumes can wipe local files (partially mitigated by the client-side Persistent Vault and Cloud Firestore mirroring).
3. **Dual Auth Nuance on Vercel:** The optional Vercel env-var login (`api/auth/*`) does not mint a Firebase Auth ID token and therefore cannot write to Cloud Firestore under `firestore.rules`. Live cloud edits require Firebase Auth sign-in.
4. **In-Memory Session Tokens:** Password-based admin session tokens are stored in memory (`memoryAdminToken`) and reset when the browser tab reloads.
5. **Unmounted Public Filter/Search UI:** Although `filterProjectsByCategory` and `filterSkillCategories` exist and are unit-tested in `src/utils/portfolioLogic.ts`, interactive filter/search toolbars are not currently rendered in `ProjectsSection.tsx`, `SkillsSection.tsx`, or `BlogSection.tsx`.
6. **Hardcoded Allowlist & Config Presence:** Two administrator email addresses appear in client/server source files and `firestore.rules`, and `firebase-applet-config.json` resides in the repository (standard for Firebase Web client config, but best managed carefully across environments).
7. **Array Validation Limit in Firestore Rules:** Due to Firestore Security Rules not supporting loops, `isStrList()` validates element `0` alongside array length bounds rather than every element.
8. **No Rate Limiting or CAPTCHA:** Public write endpoints (`/api/contact`, `/api/blog/:id/comments`, `/api/blog/:id/view`, `/api/blog/:id/like`, `/api/auth/login`) do not implement request throttling, CAPTCHA, or server-side bot protection.
9. **Bundle Size & Unused Dependencies:** `motion` and `@google/genai` are listed in `package.json` but unused; the main production JS chunk exceeds `500 kB` because routes and `pdfjs-dist` are not yet code-split with dynamic imports.
10. **No Email Notifications:** Submitting the Contact form persists inquiries to the inbox database, but does not send automated email notifications via SMTP or a transactional email service.
11. **Single-Tenant Design & No Full E2E Suite:** Built for a single portfolio owner without multi-user workspace isolation, automated Playwright/Cypress E2E tests, or automated Firebase Emulator security-rules tests.
12. **Unverified Assets & Production Startup:** `public/assets/aistudio/` contains 85 files (it requires manual audit to confirm whether all files are actively referenced). Additionally, `node server.ts` (`npm start`) was not runtime-tested in production mode during this documentation pass.

---

## 17. Future Improvements

The following items are **proposed enhancements** and are **not currently implemented**:

- **Cloud Object Storage:** Integrate Firebase Storage, Cloudflare R2, or AWS S3 for direct scalable uploads of high-resolution images, large PDF resumes, certificates, and blog videos.
- **Public Search & Filtering Controls:** Connect the existing `filterProjectsByCategory` and `filterSkillCategories` helpers (plus blog category/tag search) to interactive UI bars in `ProjectsSection.tsx`, `SkillsSection.tsx`, and `BlogSection.tsx`.
- **Rate Limiting, CAPTCHA & Email Alerts:** Add Express rate limiting, Turnstile/reCAPTCHA validation, and transactional email alerts (e.g., Resend or SMTP) for Contact form submissions.
- **Dynamic Role Management & Cookie Sessions:** Migrate from hardcoded allowlist emails to Firebase Custom Claims / pure `/admins/{uid}` management, and store session tokens in `HttpOnly; Secure; SameSite` cookies with a mandatory `SESSION_SECRET`.
- **Code Splitting & Dependency Cleanup:** Lazy-load `/admin`, `BlogSection`, and `PdfCanvasViewer` (`React.lazy`), remove unused dependencies (`motion`, `@google/genai`) if no longer planned, and switch `vite.config.ts` from `__dirname` to `import.meta.dirname`.
- **Automated CI/CD & Testing:** Add GitHub Actions workflows running `tsc --noEmit`, `tsx --test`, `eslint firestore.rules`, Firebase Emulator adversarial tests from `security_spec.md`, and Playwright E2E checks.
- **SEO & Accessibility Enhancements:** Add dynamic OpenGraph meta tags per blog post/project, generate a `sitemap.xml`, and support Markdown/rich-text editing in blog posts.
- **Database Migration Option:** Provide an optional PostgreSQL backend adapter for environments preferring relational persistence over JSON/Firestore.

---

## 18. Learning Outcomes

Developing this full-stack Portfolio and CMS project provided practical hands-on experience in:

1. **Full-Stack Architecture Design:** Structuring a single codebase to operate cleanly in both Node.js/Express and static SPA + BaaS (Vercel + Firebase) environments through a clean service abstraction layer.
2. **Database Modeling & Data Safety:** Designing schema-validated NoSQL collections in Cloud Firestore alongside an atomic file-backed JSON database, non-destructive merging, cursor pagination, and tombstone deletion tracking.
3. **Authentication & Security Engineering:** Implementing salted `scrypt` password hashing, HMAC-SHA256 signed tokens with constant-time comparisons, Firebase ID token verification via `firebase-admin`, and default-deny Firestore Security Rules.
4. **Defensive Validation & Media Handling:** Enforcing URL/Data URL allowlists, MIME type restrictions, file size caps, client-side canvas image compression, and safe HTTP response headers for uploaded assets.
5. **Modern Frontend Engineering:** Managing global state with React 19 Context, integrating `pdfjs-dist` canvas rendering, building accessible modals and responsive Light/Dark themes in Tailwind CSS v4, and visualizing analytics with custom SVGs.
6. **Automated Quality Assurance & Deployment:** Writing unit tests with Node's native test runner (`node:test` + `tsx --test`), validating security rules via ESLint plugins, configuring Vercel SPA rewrites, and managing Git/GitHub workflows.

---

## 19. Conclusion

This project delivers a complete, maintainable, full-stack **Personal Portfolio & Content Management System (CMS)** tailored for a DevOps & Cloud Engineering profile. By combining a responsive public showcase, dedicated project architecture case studies, an interactive engineering blog with engagement tracking and reader comments, inline PDF/certificate rendering, and a full-featured administrative CMS behind a hybrid persistence layer, the application achieves dynamic content management across both local Node.js development and cloud deployment on Vercel and Firebase.

From an academic perspective, the repository demonstrates end-to-end software engineering practices including modular architecture, schema-driven validation, layered security controls, documented limitations, and automated unit and security-rule testing—providing a practical foundation for future DevOps enhancements such as CI/CD automation, cloud object storage, and relational database integration.

---

## 20. Author Information

- **Name:** MD. Shagor Islam
- **Professional Focus:** DevOps & Cloud Engineering
- **Location:** Mirpur, Dhaka, Bangladesh
- **Live Portfolio:** https://www.shagor-portfolio.bond
- **GitHub:** https://github.com/shagor78
- **LinkedIn:** https://www.linkedin.com/in/shagor-islam-cst/
- **Email:** shagor.cst@gmail.com
