# YouTube Release Idea Machine

A lightweight studio utility built for AI film and music teams to turn a raw song concept or short film brief into a complete YouTube release metadata kit in seconds.

**Live Demo:** https://moon-studio-idea-machine.vercel.app

## What It Does
- **Format-Aware Generation:** Tailors titles, tone, and structure for Original Songs / Music Videos, AI Short Films / Trailers, or Behind-the-Scenes / YouTube Shorts.
- **Structured JSON Output:** Returns 5 distinct title angles with live mobile character-limit indicators (`<= 60 chars`), a ready-to-paste description with Credits/Timestamp placeholders, 10 hashtags, and 12 CSV YouTube Studio tags.
- **One-Click Workflow:** Sample prompts for instant testing, per-section and full-kit copy buttons, and persistent local run history.

## Technical Highlights
- **Server-Side AI Proxy (`/api/generate`):** Keeps `GROQ_API_KEY` off the client, validates inputs, enforces JSON output via Groq (`llama-3.3-70b-versatile`), and applies in-memory IP rate limiting (10 req/min).
- **Hydration-Safe History:** Uses React 19's `useSyncExternalStore` to sync run history with `localStorage` across tabs without triggering SSR hydration mismatches or cascading `useEffect` renders.

## Local Setup

1. Clone the repository and install dependencies:
   ```bash
   git clone https://github.com/afkshreshtha/moon-studio-idea-machine
   cd moon-studio-ideas
   npm install"# moon-studio-idea-machine" 
