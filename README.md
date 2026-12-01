# bmis235-html-4

**StudyFlow — Learn smarter. Remember longer.**

StudyFlow is a personal study tool for university courses. It is designed around two everyday decisions. Students choose what to study in the time available, and when to revisit a question after trying it. Accounting is the first subject. The public assignment page will give classmates access to a sample workspace.

## Project status

This branch contains the foundation documents. The initial repository held just its title. The assignment page, planner, review tool, offline app and Cloudflare deployment are pending. There is no live URL to submit at this stage.

| Document | What to use it for |
| --- | --- |
| [Product requirements](PRD.md) | See the study workflow, assignment rules and limits of each version. |
| [Architecture](ARCHITECTURE.md) | Follow data from a review answer to the planner and dashboard. |
| [Roadmap](ROADMAP.md) | Find the next build task and the checks needed to finish it. |
| [Testing](TESTING.md) | Run a review-to-planner example and capture real test evidence. |
| [Agent instructions](AGENTS.md) | Check project rules before editing. |

## Local development

Get the planning branch with Git.

```sh
git clone --branch studyflow-v1-foundation https://github.com/pnguyen11-hub/bmis235-html-4.git
cd bmis235-html-4
```

Once the first build adds `public/index.html`, run `python3 -m http.server 8000 --directory public` from the repository root and open `http://localhost:8000`. Serving the page from localhost lets the service worker run during development. Version 1 is planned as static HTML, CSS and browser JavaScript with no install or AI key required for studying. The planned unit-test command is `node --test`. Results belong in [the test record](TESTING.md) when tests exist.

## Cloudflare deployment

The planned host is Cloudflare Pages. Use these steps after the static site and tests exist.

1. Open Workers & Pages in Cloudflare, choose Pages, and import this GitHub repository. Reuse an existing Pages project if one is already connected.
2. Set the production branch to `main`, select no framework preset, use `exit 0` for the build command and `public` for the build output directory. Leave the repository root as the root directory. The assignment page must be `public/index.html`.
3. Enable a preview of the development branch. Test both tools at the preview URL and use only sample files there. Personal records belong to the origin where they were created.
4. After the owner's merge approval and a successful production deploy, open the actual HTTPS `.pages.dev` URL in a fresh browser. Follow both tool links and complete the offline test. Record the exact address and tested commit here before submission.

Version 1 needs access to the owner's Cloudflare Pages project and GitHub repo for deployment. It needs no paid AI service or backend secrets. Keep access tokens, class materials, backups and study history out of this public repo.

[Cloudflare static HTML guide](https://developers.cloudflare.com/pages/framework-guides/deploy-anything/) · [Branch previews](https://developers.cloudflare.com/pages/configuration/preview-deployments/)

## Assignment handoff

The student defines the problem, evidence and success criteria independently before implementation. The exact wording may be added to the page later. Real use, a classmate's feedback, an improvement based on that feedback and checks against actual course materials are separate steps before submission.
