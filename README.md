# CareerPulse — AI Resume Analyzer & Career Intelligence System

A full-stack SaaS web application for intelligent resume parsing, transparent ATS compatibility evaluation, evidence-based skill authenticity verification, semantic job description matching, and personalized 30/60/90-day career roadmaps.

## Architecture

- **Frontend (`/src/`)**: React 19, TypeScript, Tailwind CSS v4, Recharts, Lucide React
  - `components/`: Reusable visualizations (`ScoreGauge`, `UploadAnalyzeModal`)
  - `layouts/`: Enterprise SaaS sidebar & contextual top bar (`DashboardLayout`)
  - `pages/`: 8 dedicated views (`OverviewPage`, `ResumeAnalysisPage`, `AtsEvaluationPage`, `AuthenticityCheckPage`, `JobMatcherPage`, `CareerIntelligencePage`, `HistoryPage`, `SettingsPage`)
  - `services/`: Typed REST API client (`api.ts`)
- **Backend (`/server/`)**: Node.js, Express, TypeScript, SQLite (`better-sqlite3`)
  - `routes/api.ts`: Multipart PDF/DOCX upload, JD matching, SQLite CRUD, PDF report streaming, settings
  - `services/resumeParser.ts`: PDF (`pdf-parse`) & DOCX (`mammoth`) extraction, section segmentation, quality diagnostics
  - `services/skillExtractor.ts`: Curated technical & soft skill ontology with canonical normalization
  - `services/atsEngine.ts`: Transparent 5-category weighted ATS scoring (0–100) with anti-keyword-stuffing protection
  - `services/authenticityAnalyzer.ts`: Skill-to-project evidence verification (`Strongly Supported`, `Partially Supported`, `Not Demonstrated`) & credibility diagnostics
  - `services/semanticMatcher.ts`: Local TF-IDF cosine, bigram, and domain-concept vector similarity
  - `services/jobMatcher.ts`: Job description comparison & genuine resume update guidance
  - `services/careerRecommender.ts`: Career profile detection, prioritized learning plan, & 30/60/90-day roadmap
  - `services/reportGenerator.ts`: Multi-section downloadable PDF report via `pdfkit`
  - `database/db.ts`: SQLite persistence (`data/career_intel.db`)

## Install & Run

```bash
npm install
npm run dev
```

For production build:

```bash
npm run build
NODE_ENV=production npm start
```
