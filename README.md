# MD. Shagor Islam — DevOps & Cloud Engineer Portfolio + CMS

A full-stack DevOps & Cloud Engineering portfolio web application with an integrated Content Management System (CMS) Admin Panel, interactive project architecture pages, blog feed with visitor comments & analytics, certificate/resume PDF viewer, and dual-mode persistence (Express local DB + Firebase Cloud Firestore).

---

## 1. Tech Stack Overview

### Frontend
- **Framework & Language:** React `19.0.1` + TypeScript (`~7.0`)
- **Build Tool & Dev Server:** Vite `8.3.0` (`@vitejs/plugin-react`, `base: '/'`)
- **Styling & Theme:** Tailwind CSS `4.3` (`@tailwindcss/vite`) with Light Mode as default and persisted Light/Dark toggle (`localStorage`)
- **Animations & Icons:** `motion` (`12.x`), `lucide-react` (`0.546+`), and custom DevOps SVG icons (`src/components/TechIcons.tsx`)
- **PDF Rendering:** `pdfjs-dist` (`6.x`) via custom canvas viewer (`src/components/PdfCanvasViewer.tsx`) for resumes and certificates
- **Analytics Charts:** Custom responsive SVG 2×2 dashboard charts (`src/components/admin/AdminAnalyticsCharts.tsx`)

### Backend (Local / Node.js Server)
- **Runtime & Server:** Node.js + Express `4.21.2` (`server.ts`) executed with `tsx`
- **Dev Middleware:** Vite middleware mounted directly inside Express during development (`npm run dev`)
- **Auth Verification:** `firebase-admin` verifies Google Firebase ID tokens (`Authorization: Bearer <token>`) against the admin allowlist (`infopersonal.wrok@gmail.com`, `shagor.cst@gmail.com`)
- **File Uploads:** Raw binary upload endpoint (`POST /api/upload`, up to `30MB` for blog media, `15MB` for PDFs/certificates) storing assets in `/uploads` with MIME validation and safe response headers
- **REST API Endpoints:**
  - `GET /api/portfolio` & `POST /api/portfolio/seed`
  - `PUT /api/settings`
  - `PUT /api/cms/navItems/order`, `PUT /api/cms/:collection/:id`, `DELETE /api/cms/:collection/:id`
  - `POST /api/blog/:id/view`, `POST /api/blog/:id/like`
  - `GET /api/blog/comments`, `GET /api/blog/:id/comments`, `POST /api/blog/:id/comments`, `DELETE /api/blog/:id/comments/:commentId`
  - `POST /api/contact`, `GET /api/contact`, `PATCH /api/contact/:id`, `DELETE /api/contact/:id`

### Database & Authentication (Hybrid Architecture)
`src/services/portfolioService.ts` automatically detects whether the Express backend is running or the app is deployed as a static SPA (e.g., on Vercel):
1. **Cloud Database (Static Hosting / Vercel):**
   - **Firebase Cloud Firestore** (Project: `shagor-portfolio`, Database: `(default)`)
   - **Firebase Authentication** (Google Sign-In popup for Admin Panel)
   - **Firestore Collections:** `siteSettings`, `navItems`, `experiences`, `projects`, `skills`, `trainingCourses`, `blogPosts`, `blogPosts/{postId}/comments`, and `contactMessages`
   - **Security Rules:** Defined in `firestore.rules` (validated with `@firebase/eslint-plugin-security-rules`) and documented in `firebase-blueprint.json` and `security_spec.md`
   - **Static Media Uploads:** Automatic client-side image compression and bounded Data URL encoding (`<= 750 KB`) when `/api/upload` is unavailable
2. **Local Database (Node/Express Mode):**
   - **File-Backed JSON Store:** `server/localDb.ts` persists all portfolio collections, settings, blog comments, and contact inquiries in `data/portfolio-db.json`

### Hosting, Routing & Quality Tooling
- **Vercel Serverless Admin Auth (`/api/auth/*`):** Supports simple username & password sign-in on Vercel via `ADMIN_USERNAME` and `ADMIN_PASSWORD` environment variables (`/api/auth/status`, `/api/auth/login`, `/api/auth/session`)
- **SPA Routing & Hosting:** `vercel.json` excludes `/api/*` from the SPA catch-all rewrite and routes `/admin`, `/projects/:slug`, etc. to `/index.html` so direct URL visits and browser refreshes never return `404` on Vercel
- **Testing & Linting:** `tsx --test` unit test suites, `tsc --noEmit` TypeScript checking, and ESLint (`eslint.config.mjs`)

---

## 2. Project Directory Tree

```text
.
├── .env.example                    # Environment variable template (PORT, NODE_ENV, DISABLE_HMR)
├── .gitignore
├── eslint.config.mjs               # ESLint config including Firebase security rules plugin
├── firebase-applet-config.json     # Firebase client & Firestore named database configuration
├── firebase-blueprint.json         # Firestore schema & collection structure blueprint
├── firestore.rules                 # Cloud Firestore security rules
├── index.html                      # HTML entry point, favicon link, OpenGraph metadata
├── metadata.json                   # AI Studio / app metadata
├── package.json                    # Scripts & dependencies
├── README.md                       # Project documentation
├── security_spec.md                # Security design specification
├── server.ts                       # Express API + Vite dev middleware + static production server
├── tsconfig.json                   # TypeScript configuration
├── vercel.json                     # Vercel SPA fallback rewrite rules
├── vite.config.ts                  # Vite configuration (base: '/', asset copy plugin, HMR control)
├── data/
│   └── portfolio-db.json           # Local JSON database (created/updated in Express mode)
├── public/
│   ├── favicon.svg                 # Custom "S" monogram favicon
│   ├── assets/
│   │   └── aistudio/               # Uploaded profile, resume PDF, and admin banner images
│   └── certificates/               # Default SVG certificate files
├── server/
│   ├── localDb.ts                  # Local JSON DB engine, validation, and comment/CMS helpers
│   └── localDb.test.ts             # Unit tests for localDb
├── uploads/                        # Uploaded files when running the Express server locally
└── src/
    ├── App.tsx                     # Root app, SPA route handling (/ , /admin, /projects/:slug), theme state
    ├── firebase.ts                 # Firebase App, Auth, and Firestore initialization + error handling
    ├── index.css                   # Global Tailwind CSS styles, Light & Dark theme variables
    ├── main.tsx                    # React entry point wrapped in ErrorBoundary & PortfolioProvider
    ├── assets/
    │   └── images/                 # Bundled hero and project architecture images
    ├── components/
    │   ├── AboutSection.tsx        # About, education, & certificates with inline PDF/image preview modal
    │   ├── BlogSection.tsx         # Engineering blog feed, like/view counters, and visitor comments
    │   ├── ContactSection.tsx      # Contact details & inquiry form
    │   ├── ErrorBoundary.tsx       # React error fallback UI
    │   ├── ExperienceSection.tsx   # Work experience timeline
    │   ├── HeroDevOpsVisual.tsx    # Interactive DevOps hero illustration
    │   ├── HeroSection.tsx         # Hero landing section & Resume PDF modal
    │   ├── Navbar.tsx              # Top navigation, Light/Dark theme toggle, Blog trigger
    │   ├── PdfCanvasViewer.tsx     # PDF.js canvas renderer
    │   ├── ProjectArchitecturePage.tsx # Dedicated case-study architecture route (/projects/:slug)
    │   ├── ProjectsSection.tsx     # Featured projects grid
    │   ├── SkillsSection.tsx       # Categorized technical skills
    │   ├── TechIcons.tsx           # Brand & stack SVG icons
    │   └── admin/
    │       ├── AdminAnalyticsCharts.tsx # 2x2 SVG analytics charts grid
    │       ├── AdminDashboard.tsx  # Split-card Google login UI, KPI summary, CMS tabs
    │       ├── CollectionEditors.tsx # Editors for Projects, Experience, Skills, Certificates, Blog (+ comment moderation)
    │       ├── InboxEditor.tsx     # Visitor contact inquiry inbox
    │       ├── MediaUploadField.tsx # File upload / Data URL / URL selector widget
    │       ├── NavEditor.tsx       # Navigation bar link & order editor
    │       └── SiteSettingsEditors.tsx # Hero, Contact, and Site Settings editors
    ├── context/
    │   └── PortfolioContext.tsx    # Global CMS state & live actions provider
    ├── data/
    │   └── resumeData.ts           # TypeScript interfaces & default portfolio seed data
    ├── services/
    │   └── portfolioService.ts     # Hybrid Express + Firestore data/auth/upload service layer
    └── utils/
        ├── cmsValidation.ts        # Input sanitization, Data URL validation, admin allowlist
        ├── cmsValidation.test.ts   # Unit tests for CMS validation
        ├── portfolioLogic.ts       # Route resolution (/, /admin, /projects/:slug), theme, & sorting helpers
        └── portfolioLogic.test.ts  # Unit tests for routing & portfolio logic
```

---

## 3. Step-by-Step Guide to Run the Project Locally

### Step 1: Prerequisites
Make sure you have the following installed:
- **Node.js** `v20+` (LTS recommended)
- **npm** `v10+`

### Step 2: Install Dependencies
From the project root directory, install all required packages:
```bash
npm install
```

### Step 3: Configure Environment Variables
Create a local `.env` file based on `.env.example`:
```bash
cp .env.example .env
```
Default `.env` values:
```env
PORT=3000
NODE_ENV=development
DISABLE_HMR=false
```
> **Note:** In AI Studio or hosted environments, set `DISABLE_HMR=true`. For normal local development with live reload, keep `DISABLE_HMR=false`.

### Step 4: Start the Development Server
Run the full-stack Express + Vite server on port `3000`:
```bash
npm run dev
```
Open your browser at:
- **Portfolio Home:** `http://localhost:3000/`
- **Admin CMS Panel:** `http://localhost:3000/admin`
- **Project Case Study:** `http://localhost:3000/projects/eks-gitops-platform`

### Step 5: Run Tests, Type Check & Security Rules Lint
Verify everything passes before committing or deploying:
```bash
# Run unit tests (24 tests covering localDb, CMS validation, and routing/theme logic)
npx tsx --test server/localDb.test.ts src/utils/cmsValidation.test.ts src/utils/portfolioLogic.test.ts

# Run TypeScript type check
npm run lint

# Validate Firestore security rules
npx eslint firestore.rules
```

### Step 6: Build & Run in Production Mode
#### Option A — Static Frontend Build (for Vercel)
```bash
npm run build
npm run preview
```
#### Option B — Full-Stack Node.js Server
```bash
npm run build
NODE_ENV=production npm start
```

---

## 4. Deployment Guide (Vercel + Firebase)

### 1. Deploy Frontend to Vercel
1. Push all changes (including `vercel.json` and `public/favicon.svg`) to your GitHub `main` branch:
   ```bash
   git add .
   git commit -m "Update portfolio CMS, routing, analytics, comments, and light theme"
   git push origin main
   ```
2. Vercel automatically detects Vite (`npm run build` -> `dist/`) and uses `vercel.json` so routes like `/admin` and `/projects/*` work on direct load and refresh.

### 2. Deploy Firestore Security Rules
Whenever `firestore.rules` is updated, deploy the rules to your Firebase project (`shagor-portfolio`) using Firebase CLI:
```bash
npx firebase-tools login
npx firebase-tools deploy --only firestore:rules --project shagor-portfolio
```
> **Important:** In the Firebase Console (**Authentication → Settings → Authorized domains**), ensure your production domain (`shagor-portfolio.bond` and `www.shagor-portfolio.bond`) is added so Google Sign-In works on the live `/admin` page.

---

## 5. Admin Panel Access & Key Capabilities
- **Authorized Admin Accounts:** `infopersonal.wrok@gmail.com` and `shagor.cst@gmail.com`
- **Capabilities inside `/admin`:**
  - View traffic KPIs & 2×2 analytics charts (Post Views, Engagement by Post, Category Distribution, Content Uploads)
  - Upload/update Resume PDF and Training Certificates (with inline modal preview on the public page)
  - Create, publish, draft, and edit Blog Posts + moderate/delete visitor comments
  - Manage Navigation links, Experience, Projects, Skills, Site Settings, and Contact Inbox inquiries
