# Project notes: English Path

Working notes so this project can be continued in a new session (with Claude or anyone else) without losing context. Last updated: 2026-12-22.

## Goal

A personal, interactive English course to go from **A2 to B2**, focused on what matters most for tech job interviews: **listening**, **shadowing** and **speaking**. One lesson a day, about 60 minutes.

### Starting point (EF SET, December 2026)

| Skill | Score | Level |
|---|---|---|
| Overall | 40 | A2 (top of the band; B1 starts at 41) |
| Reading | 47 | B1 |
| Listening | 32 | A2 |

The first goal is **listening 41+ (B1) in about 12 weeks**. That is why every lesson starts with audio and hides the text.

## Where things are

| What | Where |
|---|---|
| Local folder | `D:\carolina\Interview\english-path` |
| GitHub | `carocardonatdev/english-path` (personal account) |
| Live site | https://english-path.carocardonatirado.workers.dev/ |
| Hosting | Cloudflare Workers, Worker name `english-path` |
| Sister project | `senior-dotnet-handbook` (same tech and design) |

## Decisions we made

- **Same stack and design as the Senior .NET Handbook:** .NET 10, Blazor static SSR, Markdown content, static export, Cloudflare Workers. Same palette (zinc neutrals, indigo accent `#4338ca`), Inter font, same buttons, pill badges and card grid.
- **Content in Markdown files**, exercises as fenced code blocks (` ```quiz `, ` ```gap `, ...) that `site.js` turns into widgets. No database, no backend.
- **Progress lives in the browser** (`localStorage`, key `english-path:v1`). Export/import as JSON from the Progress page. No accounts. Syncing across devices would need Cloudflare storage and a sign-in: not done yet.
- **Audio uses the browser's text to speech** (Web Speech API). No copied audio from podcasts or videos: external resources are only linked.
- **Pronunciation check** uses the browser's speech recognition (Chrome/Edge only). Recordings never leave the page.
- **Language of the instructions changes gradually:** units 1–6 in Spanish, units 7–12 in simple English. Grammar explanations stay in Spanish until unit 13, then English.
- **Build units ahead, not the whole course:** the full A2 stage (12 units) is written. B1 and B2 units should be written later, adjusted to the mistakes seen in dictations and speaking.
- **All lesson content is original.** Model answers use generic people (Daniel, Priya, Laura, Leo, Maria, Carlos), not real personal details.

## What exists today

### Course (A2 stage, complete)

12 units × 5 lessons = 60 lessons of ~60 minutes. Lesson 5 of each unit is a review with a speaking test (most of them are real interview questions).

| # | Unit | Grammar | Speaking test |
|---|---|---|---|
| 1 | My job and my week | Present simple / continuous, -s, contractions | 2-minute self-introduction (baseline recording) |
| 2 | What happened? | Past simple, irregular verbs, -ed sounds | A difficult problem you solved |
| 3 | Plans and meetings | Going to, present continuous for future, will | Where do you see yourself in three years? |
| 4 | Comparing options | Comparatives, superlatives | Why did you choose X over Y? |
| 5 | Experience | Present perfect, already/yet | Your biggest achievement |
| 6 | Problems and solutions | can, could, have to, should | Advice for a new developer |
| 7 | Talking to customers | Polite requests | A difficult customer |
| 8 | Travel and conferences | Questions, there is/are | Small talk at the start of an interview |
| 9 | While I was working | Past continuous | Something unexpected at work |
| 10 | How long? | for/since, used to | Tell me about yourself (career timeline) |
| 11 | Health, sport and routine | Adverbs, phrasal verbs | You outside work |
| 12 | Checkpoint A2+ | Review of everything | Mock interview + EF SET again |

Each unit also has a **vocabulary block** (≈20 words → flashcards) and an **external resources section** (YouTube searches and channels, one series or movie, YouGlish phrases, weekend plan).

### Other sections

- **Grammar:** 22 pages in `content/grammar/`, explained in Spanish with exercises.
- **Verbs:** 176 verbs in `content/verbs.txt`, taken from the "English verbs - Carolina Cardona" Google Sheet (both tabs had the same 179 verbs; duplicates removed, wrong forms fixed: ridden, broken, prayed, swore/sworn, shone, doubt). Each verb has IT-focused examples for present, past and present perfect, a memory sentence with the three forms, and a page with every tense. Practice mode repeats the verbs you miss.
- **Words:** flashcards with spaced repetition (Leitner boxes 0, 1, 3, 7, 14, 30 days; 12 new cards a day).
- **Progress:** streak, minutes, lessons, words learned, voice and speed settings, export/import.
- **Guides:** how to study, course plan A2→B2 (36 units), how to learn with series and movies, resources, common mistakes.

### Exercise types

`listen`, `quiz`, `gap`, `dictation`, `shadow`, `order`, `fix`, `speak`, `write`, `vocab`. The format of each one is documented in the README.

## Code map

```
content/units/<unit>/_unit.md      unit front matter (title, number, level, icon, summary, grammar) + vocab + resources
content/units/<unit>/l1-*.md       lessons (title, number, minutes, summary)
content/grammar/*.md               grammar pages (title, level, order, summary)
content/guides/*.md                guides (title, order, summary)
content/verbs.txt                  verbs, 8 fields separated by " | "
src/EnglishPath.Core/              models, ContentLoader (validation), Widgets (exercise validation), Verbs (conjugation rules), Markdown
src/EnglishPath.Web/               Razor pages, WebHost (course.json, vocab.json, verbs.json), ExportCommand, wwwroot (site.js, site.css, icons.svg)
tests/EnglishPath.Tests/           content loader and verb rule tests
scripts/cloudflare-build.sh        installs .NET on Cloudflare and exports to dist/
```

## Everyday commands

```bash
dotnet run --project src/EnglishPath.Web                 # local site on http://localhost:5090
dotnet run --project src/EnglishPath.Web -- validate     # check all content
dotnet test
git add . && git commit -m "..." && git push             # Cloudflare builds and publishes
```

Git for this repo uses **local** `user.name` / `user.email` (personal account) and a remote URL with the personal user name, so the company Git credentials are not touched. Never use `--global`.

## Deployment notes and known issues

- Cloudflare settings: build command `bash scripts/cloudflare-build.sh`, deploy command `npx wrangler deploy`, production branch `main`, root `/`.
- **22 Dec 2026:** pushes were not being published. Cause: in Settings → Builds, Cloudflare said *"This project is disconnected from your Git account"*. It was reconnected, and an empty commit (`Trigger deploy`) was pushed to start a new build. If the site ever stops updating, check this first, then Deployments for failed builds.
- Commits appear as `carocardonatiradodev` on GitHub: check which GitHub account the Cloudflare app is authorized with if the connection breaks again.
- Optional, not done: protect the site with Cloudflare Access.

## Next steps

1. Confirm the new build is green and the live site shows the Verbs section and the new design.
2. Study units 1–3 and note the most common mistakes in dictation and speaking.
3. Write **B1 units 13–24** (plan in `content/guides/syllabus.md`), adjusted to those mistakes. Instructions and grammar in English from unit 13.
4. After unit 12: take the EF SET again and compare with the unit 1 baseline recording.
5. Ideas not built yet: progress sync between devices, audio for verbs in the practice list, a "mistakes" page that collects failed dictation words.

## How to continue with Claude

Start a new chat with something like:

> I'm continuing my English Path project (repo `carocardonatdev/english-path`, folder `D:\carolina\Interview\english-path`). Read `docs/PROJECT-NOTES.md` and the README first. Then [what you want to do].
