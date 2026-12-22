# English Path

A daily English course from **A2 to B2**, built as a static website with .NET. It focuses on what most adult learners need most: **listening**, **shadowing** and **speaking** for work and job interviews in tech.

Every lesson takes about 60 minutes and follows the same rhythm: listen before you read, check what you understood, write what you hear, repeat it with the same rhythm, then use it in your own words.

## Features

- **Course in units:** 12 units of the A2 stage, 5 lessons each, with a checkpoint at unit 12. The full plan to B2 (36 units) is in the syllabus guide.
- **Interactive exercises**, written as simple Markdown blocks:
  - **Listen:** text to speech, sentence by sentence, with different voices for each speaker, adjustable speed and hidden text.
  - **Quiz:** multiple choice with instant feedback and explanations.
  - **Gap fill:** blanks with accepted alternatives and hints.
  - **Dictation:** listen and type, then a word-by-word comparison.
  - **Shadowing:** listen, record yourself, play it back, and (in Chrome and Edge) see which words were understood.
  - **Fix the sentence**, **word order** with clickable chips, **speaking** with a timer, transcript, words per minute and target words, and **writing** with a saved answer and a model answer.
- **Grammar pages** explained in Spanish, with their own exercises.
- **Verbs:** 176 regular and irregular verbs with past, participle, meaning, IT-focused examples, a memory sentence, every tense of the course and a practice mode that repeats the verbs you miss.
- **Flashcards** for every unit's vocabulary, with spaced repetition (Leitner boxes).
- **Progress:** daily streak, minutes per week, finished lessons and words learned. Progress is saved in the browser and can be exported and imported as JSON.
- **External resources per unit:** YouTube searches and channels, a series or movie that fits the topic, YouGlish phrases and a weekend plan.
- **No account, no tracking, no backend.** The site is static HTML, CSS and one JavaScript file.

## Tech stack

| Part | Technology |
|---|---|
| Site | ASP.NET Core 10, Blazor static server rendering |
| Content | Markdown with front matter, rendered with [Markdig](https://github.com/xoofx/markdig) |
| Interactivity | Vanilla JavaScript, Web Speech API, MediaRecorder |
| Hosting | Cloudflare Workers (static assets) |
| CI | GitHub Actions: build, test and validate content |

## Project structure

```
english-path/
├── content/
│   ├── units/
│   │   └── u01-my-job-and-my-week/
│   │       ├── _unit.md              Unit description, vocabulary and resources
│   │       ├── l1-a-normal-day.md    One file per lesson
│   │       └── ...
│   ├── grammar/                      One file per grammar topic
│   └── guides/                       Syllabus, how to study, resources...
├── src/
│   ├── EnglishPath.Core/             Content model, loader, validation, Markdown
│   └── EnglishPath.Web/              Pages, export command, CSS and JavaScript
├── tests/EnglishPath.Tests/
├── scripts/cloudflare-build.sh       Build script used by Cloudflare
└── wrangler.jsonc                    Cloudflare configuration
```

## Run it locally

You need the [.NET 10 SDK](https://dotnet.microsoft.com/download).

```bash
dotnet run --project src/EnglishPath.Web
```

Open <http://localhost:5090>. In development the content is read again on every request, so you can edit a Markdown file and refresh the page.

Other commands:

```bash
# Check that all content is valid
dotnet run --project src/EnglishPath.Web -- validate

# Run the tests
dotnet test

# Export the static site to ./dist
dotnet run --project src/EnglishPath.Web -c Release -- export --out dist
```

`validate` reports every problem at once, with the file name: missing fields, duplicated numbers, links to grammar pages that don't exist, and badly written exercises.

## Writing content

### A unit

Create a folder in `content/units/` with a `_unit.md` file:

````markdown
---
title: What happened?
number: 2
level: A2
icon: history
summary: Tell stories about your weekend or a problem at work.
grammar: [past-simple, irregular-verbs]
---
## What you will learn

...

```vocab
yesterday | ayer | Yesterday I worked until seven.
```
````

Every line in a `vocab` block becomes a flashcard. `icon` is the name of an icon in `src/EnglishPath.Web/wwwroot/icons.svg` ([Lucide](https://lucide.dev) icons).

### A lesson

Add a Markdown file to the unit folder. The file name is the URL.

```markdown
---
title: Last weekend
number: 1
minutes: 60
summary: Daniel tells a colleague about his weekend.
---
```

### Exercises

Exercises are fenced code blocks. Markdown shows them as code, and the browser turns them into widgets.

````markdown
```listen
Laura: Hi Daniel! How was your weekend?
Daniel: Really good, thanks.
```

```quiz
? Who did Daniel go with?
- With Laura
+ With his sister
> Optional explanation shown after answering.
```

```gap
She {works|work} from home.
I {'m/am} testing the fix.
```

```dictation
I usually get up at six thirty.
```

```shadow
I check my messages and I read the tickets for the day.
```

```fix
He work from home. => He works from home.
```

```order
I'm working on the new API this week
```

```speak
Describe a normal workday for you.
---
use: usually, start, finish
```

```write
Write 5 sentences about your workday.
---
A model answer goes here.
```
````

| Block | Format |
|---|---|
| `listen` | One paragraph per line. `Name:` at the start of a line makes it a dialogue with a different voice for each speaker. |
| `quiz` | Questions start with `? `. Options start with `- ` and the correct one with `+ `. An optional `> ` line explains the answer. Leave a blank line between questions. |
| `gap` | Answers in braces: `{answer}`. Alternatives with `/`, a hint after `\|`: `{'m/am\|be}`. |
| `dictation`, `shadow`, `order` | One sentence per line. |
| `fix` | `wrong sentence => right sentence`. Several right answers separated by ` / `. |
| `speak` | The prompt, then `---` and an optional `use:` line with target words. |
| `write` | The prompt, then `---` and a model answer. |
| `vocab` | `word \| meaning \| example`. |

### Verbs

Verbs live in `content/verbs.txt`, one per line:

```
base | past | participle | meaning | present example | past example | present perfect example | memory sentence
```

The memory sentence uses the three forms in a row ("I write tests, I wrote ten today, and I've written a hundred"). On the verb page, every form of the verb is highlighted in the examples. Use ` / ` for alternatives (`gotten / got`). The site works out the -ing and he/she forms, whether the verb is regular, and how its -ed sounds.

### A grammar page or guide

Add a file to `content/grammar/` or `content/guides/` with `title`, `summary` and `order` (grammar pages also have `level`).

## Deployment

The site is deployed to Cloudflare Workers on every push to `main`.

In the Cloudflare dashboard: **Workers & Pages → Create → Import a repository**, then:

| Setting | Value |
|---|---|
| Project name | `english-path` (must match `name` in `wrangler.jsonc`) |
| Build command | `bash scripts/cloudflare-build.sh` |
| Deploy command | `npx wrangler deploy` |

The Cloudflare build image doesn't include .NET, so the script installs it first and then exports the site to `dist/`.

## Privacy

- Progress, settings and written answers are stored only in your browser (`localStorage`).
- Recordings are never uploaded. They stay in the page until you reload it.
- Pronunciation checking uses the browser's speech recognition. In Chrome and Edge this sends the audio to the browser vendor's service for transcription.

## Browser support

| Feature | Chrome / Edge | Safari | Firefox |
|---|---|---|---|
| Lessons, exercises, flashcards | ✅ | ✅ | ✅ |
| Text to speech | ✅ | ✅ | ✅ |
| Recording and playback | ✅ | ✅ | ✅ |
| Pronunciation checking | ✅ | Partial | ❌ |

Voices depend on the device. Voices with *Natural*, *Online* or *Neural* in their name sound much better: choose one in **Progress**.

## Content sources

All lessons, dialogues and exercises are original. External resources (YouTube channels, podcasts, series and movies) are linked, never copied.
