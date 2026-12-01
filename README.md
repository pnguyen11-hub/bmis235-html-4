# StudyFlow

**Learn smarter. Remember longer.**

BMIS 235 · HTML-4 · Version 1.1 (with offline cache maintenance)

[**Open the live website**](https://bmis235-html-4-56u.pages.dev/) · [Try the guest workspace](https://bmis235-html-4-56u.pages.dev/app.html#dashboard)

## About the project

StudyFlow helps university students plan their study time, practice from memory, and revisit mistakes. It began with a specific learning problem in ACCT 260: relying on several long study sessions just before an exam, with too little time for repeated review.

The two main tools are Smart Study Planner and Smart Review. The workspace also includes course organization, mistake tracking, progress analytics, local file storage, and settings. A guest workspace allows visitors to try sample Accounting exercises without creating an account.

## Tools

| Tool | Purpose |
| --- | --- |
| [Smart Study Planner](https://bmis235-html-4-56u.pages.dev/app.html#planner) | Builds a study plan around available time, exams, difficult topics and bedtime. |
| [Smart Review](https://bmis235-html-4-56u.pages.dev/app.html#review) | Supports active recall, Accounting practice, answer feedback and spaced repetition. |
| [Mistake Notebook](https://bmis235-html-4-56u.pages.dev/app.html#mistakes) | Saves errors and supports focused review. |
| [Learning Analytics](https://bmis235-html-4-56u.pages.dev/app.html#analytics) | Shows study activity, accuracy, topic coverage and review history. |
| [My Courses](https://bmis235-html-4-56u.pages.dev/app.html#courses) | Organizes topics, notes, files and practice questions. |
| [Dashboard](https://bmis235-html-4-56u.pages.dev/app.html#dashboard) | Highlights upcoming exams, suggested study blocks and due reviews. |
| [Settings](https://bmis235-html-4-56u.pages.dev/app.html#settings) | Manages study preferences, appearance and local backups. |

## Design and implementation

- Responsive HTML, CSS and JavaScript; light, dark and system appearance.
- IndexedDB for local study records, with separate guest and personal workspaces.
- Service worker for offline access; the assignment home checks for the latest online page first.
- No runtime API key, paid service or account required for Version 1.1.
- Live AI tutoring and cloud synchronization are future features, not part of this release.

## Testing and development

The Version 1.1 development record reports 32 passing automated tests and 39 local Chromium checks. The [testing record](TESTING.md) separates those results from later live observations and student-reported learning evidence.

The assignment home page presents the problem, tool links and reflection. The student reported using actual Accounting material, checking answers against class notes, and receiving feedback from a friend. Version 1.1 improved feedback, recommendations, scheduling, analytics and layout. Long-term learning improvement has not yet been measured. AI assisted development and wording; the assignment's independent-writing and classmate-identification requirements remain distinct from technical completion.

## Run locally

```sh
git clone https://github.com/pnguyen11-hub/bmis235-html-4.git
cd bmis235-html-4
python3 -m http.server 8000 --bind 127.0.0.1 --directory public
```

Open [localhost:8000](http://localhost:8000). Use the same address and browser profile to retain saved work. Wait for Offline ready before disconnecting. Export a backup before clearing browser data.

With Node.js 22 or later, run `node --test` from the repository root. For the browser checks, install Playwright locally, run `npx playwright install chromium`, then run `node tests/browser-check.cjs`.

## Deployment

The Cloudflare Pages production branch is `studyflow-v1-foundation`; the main branch contains the submitted source. The build command is `exit 0`, and the output directory is `public`. This static deployment does not need secrets.

If an older app shell remains open after a release, finish the session, close all StudyFlow tabs, and reopen while online. Do not clear browser data unless you have a backup.

## Documentation

| File | Purpose |
| --- | --- |
| [PRD.md](PRD.md) | Original product requirements and assignment acceptance criteria |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Data, review rules, planning and offline design |
| [ROADMAP.md](ROADMAP.md) | Current release and future development |
| [TESTING.md](TESTING.md) | Test history, observations and remaining checks |
| [AGENTS.md](AGENTS.md) | Development, privacy and accuracy guidelines |
