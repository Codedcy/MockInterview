# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

MockInterview is an AI-powered mock interview platform with a Chinese (zh-CN) UI. It simulates the full interview lifecycle: resume upload → interview configuration → AI-driven Q&A session → scored assessment report → knowledge library. The app is currently a **frontend-only prototype** with all AI behavior simulated via timers (no backend/API integration).

## Tech Stack

- **Vanilla HTML/CSS/JS** — no framework, no build step, no package manager
- **No dependencies** — files are served as static assets directly
- **Design system:** Apple-inspired (SF Pro fonts, custom properties, `color-mix()`)
- **Target language:** zh-CN (Chinese Simplified)

## Running the App

```bash
# Serve from the front_end directory (any static server works)
cd front_end
python -m http.server 8080
# Or: npx serve .
```

Open `http://localhost:8080` — the launcher page (`index.html`) is the entry point.

No build, lint, or test commands exist — this is a pure static HTML prototype.

## Architecture

### Page Structure (Multi-Page, Not SPA)

Each screen is a standalone `.html` file navigated via `<a>` links and `window.location.href` redirects:

| File | Purpose |
|---|---|
| `front_end/index.html` | Landing page with card-based launcher grid |
| `front_end/screens/dashboard.html` | Stats overview + recent interviews table |
| `front_end/screens/resumes.html` | Resume upload (mock) and list management |
| `front_end/screens/resume-preview.html` | Formatted resume view (reads `?id=` from URL) |
| `front_end/screens/create-interview.html` | Form to configure company/level/position |
| `front_end/screens/interview-session.html` | Chat interface with simulated AI streaming |
| `front_end/screens/report.html` | Score visualization, dimensions, strengths/weaknesses |
| `front_end/screens/library.html` | Searchable, filterable knowledge base with inline editing |

### Data Layer (`front_end/js/store.js`)

`MockStore` is a global singleton (revealing module pattern, IIFE) that manages all state:

- **`localStorage`** (key: `mockinterview:data`) — persistent data: resumes, interviews, library items, auto-increment IDs. Seeded with demo data on first load.
- **`sessionStorage`** — transient state: active interview (`mockinterview:activeInterview`) and active report (`mockinterview:activeReport`). Used to pass data between pages.

APIs: `getResumes()`, `addResume()`, `deleteResume()`, `getInterviews()`, `addInterview()`, `updateInterview()`, `getLibrary()`, `updateLibraryItem()`, `getActiveInterview()`, `setActiveInterview()`, `clearActiveInterview()`, `getActiveReport()`, `setActiveReport()`, `clearActiveReport()`.

### Icon System (`front_end/js/icons.js`)

Injects an inline SVG sprite (`<svg style="display:none"><defs>...`) into `document.body` on load. Icons are referenced via `<use href="#icon-name"/>`. All icons use 24×24 viewBox, 1.6px stroke, monoline style.

### CSS (`front_end/css/styles.css`)

Single stylesheet with:
- **Design tokens** in `:root` (colors, fonts, spacing, radii, shadows, motion)
- **Component classes**: `.app-shell` (sidebar + main grid), `.sidebar` / `.nav-item`, `.card`, `.btn-*`, `.field` / `.form-grid`, `.upload-zone`, `.interview-layout` (chat + question panel), `.report-header`, `.lib-accordion`, `.launcher-card`, badges, empty states
- **Responsive** breakpoint at 1024px (collapses sidebar, stacks grids)

### Sidebar Pattern (Duplicated Across Screens)

Every screen file constructs its own sidebar via inline `<script>` that:
1. Defines a `SCREENS` array (same 6 entries across all pages)
2. Determines the current page from `window.location.pathname`
3. Generates nav HTML with `active` class on the matching item

This is intentionally copy-pasted — there is no shared templating or component system.

### Simulated AI (interview-session.html)

The interview chat uses `setInterval` to simulate streaming text (30ms per tick, 2-3 chars at a time). After all 6 hardcoded questions are answered, it generates a mock report object, saves it via `MockStore`, and redirects to the report page. No real API calls exist.

### Artifact JSON Files

`.artifact.json` files (e.g., `index.html.artifact.json`) are metadata markers from a design-to-code export pipeline (likely claude.ai artifacts). They record `kind: "html"`, `status: "complete"`, and `exports: ["html", "pdf", "zip"]`. They are not used at runtime — ignore them during development.

## Key Conventions

- **All JS is inline** in `<script>` tags or IIFE modules in `js/` — no ES modules, no `import`/`export`
- **ES5-style JS** — `var` declarations, anonymous functions, no arrow functions (except in template literals inside `.map()` callbacks where they're mixed inconsistently)
- **No framework** — DOM manipulation is direct (`innerHTML`, `querySelector`, `addEventListener`)
- **Chinese text** throughout the UI, with mixed Chinese/English for technical terms
- **Data seeding** — `store.js` contains hardcoded demo data that populates on first load if localStorage is empty
