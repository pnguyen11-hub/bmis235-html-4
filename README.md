# bmis235-html-4

**StudyFlow — Learn smarter. Remember longer.**

StudyFlow is a personal study tool for university courses. It is designed around two everyday decisions. Students choose what to study in the time available, and when to revisit a question after trying it. Accounting is the first subject. The assignment page links to a guest workspace with sample Accounting questions.

## Project status

StudyFlow 1.1 adds detailed journal entry feedback, a searchable mistake notebook, multiple daily study periods, recommendations for topics without practice questions, and date filters for learning analytics. The current live site is [StudyFlow on Cloudflare Pages](https://bmis235-html-4-56u.pages.dev/). Release test results are in [TESTING.md](TESTING.md).

| Document | What to use it for |
| --- | --- |
| [Product requirements](PRD.md) | See the study workflow, assignment rules and limits of each version. |
| [Architecture](ARCHITECTURE.md) | Follow data from a review answer to the planner and dashboard. |
| [Roadmap](ROADMAP.md) | Find the next build task and the checks needed to finish it. |
| [Testing](TESTING.md) | Run a review-to-planner example and capture real test evidence. |
| [Agent instructions](AGENTS.md) | Check project rules before editing. |

## Local development

Get the development branch with Git.

```sh
git clone --branch studyflow-v1-foundation https://github.com/pnguyen11-hub/bmis235-html-4.git
cd bmis235-html-4
```

Start the site from the repository root.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory public
```

Open [StudyFlow on your computer](http://localhost:8000). Open the workspace to try the guest Accounting course or create your own space from Settings. Use the same address each time to see your saved work. On HTTPS or localhost, wait for **Offline ready** before disconnecting. Export a backup before clearing browser data or switching addresses.

Use Node.js 22 or later to run `node --test` from the repository root. The website itself needs no package install or API key. See [the test record](TESTING.md) for verified behavior. To repeat the browser test, install Playwright locally, run `npx playwright install chromium`, then run `node tests/browser-check.cjs`.

## Cloudflare deployment

The existing Pages project builds from `studyflow-v1-foundation`. Its build output is `public` and its build command is `exit 0`. Use the temporary QA branch to test releases before updating the deployed branch. The project uses static assets and needs no API keys or paid services.

### Updating from Version 1.0

Use the same website address and browser profile to keep your data. StudyFlow 1.1 reads the same guest and personal databases and accepts existing backups. Availability uses your original study window until you save new periods. Backups and personal data still use the existing passphrase. If the old screen is still open after a release, finish the session and close all StudyFlow tabs, then reopen the site while online.

[Cloudflare static HTML guide](https://developers.cloudflare.com/pages/framework-guides/deploy-anything/) · [Branch previews](https://developers.cloudflare.com/pages/configuration/preview-deployments/)

## Assignment handoff

The student defines the problem, evidence and success criteria independently before implementation. The exact wording may be added to the page later. Real use, a classmate's feedback, an improvement based on that feedback and checks against actual course materials are separate steps before submission.
