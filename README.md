# Ainius Studio — AI News Article to Short Video MVP

Full-stack TypeScript web application inspired by `ainius.net` that transforms news URLs, topics, or social posts into vertical 9:16 (plus 16:9 / 1:1 / 3:4) broadcast-style short news videos with synchronized subtitles, motion graphics, guardrails, pre-render review mode, and real H.264 MP4 rendering.

## Features Implemented
- **3 Input Modes:** News URL scraping (`cheerio`), Free-form Topic, and Pasted Text / Social Post + **1-click Vietnamese Trending News Feed**.
- **5-Step Async Video Pipeline:** `Queued` → `Preparing` → `Ready to Render (Review Mode)` → `Rendering (Remotion MP4)` → `Done`.
- **Multi-Agent Storyboard Director:** Supports **Gemini (`gemini-2.5-flash`)** and **OpenAI (`gpt-4o-mini`)** with structured JSON output, plus a built-in zero-key Vietnamese journalistic engine so everything works immediately out of the box.
- **2-Layer Guardrails & Pronunciation Dictionary:** Fact-check number verification against source text, image filtering, and Vietnamese acronym pronunciation rules (`TPHCM`, `CSGT`, `BHXH`, etc.) that adjust TTS speech without altering captions.
- **Remotion Broadcast Video Engine:** 9 animated React scene types (`hook`, `photo_scene`, `article_highlight` with animated yellow highlight sweep, `key_figure`, `bullet_list`, `chart`, `timeline`, `compare`, `outro`), 8 visual themes, 6 hook layouts, word-synced karaoke subtitles, Brand Kit overlay, and server-side H.264 MP4 rendering.
- **Live Interactive Review Mode (`/app/jobs/[id]`):** Edit headlines, narration, durations, images, theme, hook layout, and subtitle style with instant `<RemotionPlayer>` preview before exporting MP4.
- **Full Studio App Shell:** Create Studio (`/app`), Interactive Orbital Tools (`/app/tools`), Workspace Config & Brand Kit (`/app/config`), Video Library (`/app/library`), Credits & VietQR Demo Plans (`/app/credits`, try gift code `AINIUS50`).

## Quick Start
```bash
npm install
npm run dev
```
Open `http://localhost:3000`.

## Optional AI Keys
Add keys either in `.env.local` (see `.env.example`) or directly inside the app at `/app/config?tab=api`:
- `GEMINI_API_KEY` — Gemini scriptwriting & scene director
- `OPENAI_API_KEY` — OpenAI scriptwriting & TTS
- `ELEVENLABS_API_KEY` — ElevenLabs Multilingual v2 voice synthesis
