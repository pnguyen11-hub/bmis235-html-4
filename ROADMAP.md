# Roadmap

## Current position

Version 1.1 is the current release, with the 1.1.2 offline cache maintenance update. The assignment home, core study tools, guest workspace and local data system are implemented. Main and the Cloudflare production branch contain the website. The focus for this submission is the existing study workflow, not additional features. [TESTING.md](TESTING.md) records release checks, later observations and outstanding verification. Versions 2–4 remain future plans.
## Version 1 — Works on one device

| Order | Deliverable | Ready when |
| --- | --- | --- |
| 1 | Build the assignment page and a thin workspace with dashboard, courses, settings, themes and local storage. | All required assignment sections are in order. Personal starts empty. A guest sees only sample content. Reload restores the selected workspace safely. |
| 2 | Add course, chapter and topic editing, notes, file management, source references and backups. | A question can point to an exact source. Rename, move, merge, split, deletion and import preserve valid links. |
| 3 | Build the first working Smart Study Planner. Support exams, daily and weekly budgets, bedtime, task edits and sessions. | The student can accept or change a plan. A conflicting deadline shows the shortfall. Zero availability yields zero scheduled minutes. |
| 4 | Build Smart Review. Add manual cards and questions, accounting checks, hints, bookmarks, ratings and due dates. | Both right and wrong attempts give accurate feedback. Multi-row journal entries accept valid alternatives. Scores and next dates survive a reload. |
| 5 | Connect planner, review, mistakes and progress. Add custom and suggested sessions. | A real saved mistake changes a recommendation. A retry preserves first-attempt accuracy. Actual study time and exam dates support early-preparation measures. |
| 6 | Finish the PWA, offline flow, backup round trip, mobile layout and accessibility. | A fresh browser can prepare offline access, reopen without network, finish a review and export its work. Verify this on the deployed URL. |
| 7 | Run technical, course-accuracy, student and classmate tests. Apply and retest a change. Verify Cloudflare. | Record the tested commit, devices, live links and results. The student supplies independent writing, actual feedback and evidence of use. |

The two main study tools are Smart Study Planner and Smart Review. Both are linked from the assignment home, alongside the other implemented workspace features. The table above describes the original delivery plan and acceptance targets; it is not a claim that every optional check has passed.

## Version 2 — AI that uses the student's materials

After Version 1 has been implemented, tested and reviewed, evaluate Workers AI and other compatible server-side options for cost, accuracy and privacy. Obtain approval before paid use or sending private materials. Start with source extraction and topic suggestions the student can change. Generate explanations, cards, new practice and assessments on demand. Save the results, trace each item to a source, and flag results when the source changes.

Add the adaptive tutor. Assess or skip assessment, teach, offer worked examples, try a problem, give feedback and schedule a review. Support regular study and focused exam preparation. Check written feedback and complex mistake labels against sources.

Add the Exam Center with covered chapters, topic weights, formats, duration and question count. Support timed or untimed practice, navigation, flagging and submission. Keep answers hidden until submission during a timed exam. Provide score details, corrections and targeted practice. Include multiple-choice/select, true/false, short answers, formulas, calculations, journal entries and scenarios as their validators pass testing. Test varied examples against professor materials before expanding access.

## Version 3 — Connected workspaces

Add secure accounts, private cloud data and file storage, cross-device sync and backups. Test duplicate, interrupted and conflicting updates as well as account deletion. Preserve offline study. Add analytics for weekly comparisons, repeated errors, readiness evidence and changing workload. Support self-entered grades and voluntary sleep records. Keep estimates clearly labeled.

Introduce the smart assistant with in-app reminders for exams, due reviews, unfinished topics, changes to the plan and sleep limits. Let the student choose types, frequency, timing and quiet hours. Add supported push only after consent, real delivery and device tests.

## Version 4 — Expansion

Evaluate Canvas and calendar connections with the user's and institution's permission. Support additional student accounts, subject-specific exercises and improved time estimates based on each student's history. Expand only after reviewing the prior release.

## Dependencies and decisions

| Item | Handling |
| --- | --- |
| Accurate Accounting material | Use labeled public fixtures for engineering. The student privately checks actual course examples and answer keys before submission. |
| Before-build assignment requirement | The student can confirm they already defined the problem or provide their original three lines. Do not substitute the study-habit background. |
| Browser storage and shared devices | Test quotas, backups, a local personal lock, and guest import/export isolation with two tabs. |
| Deployment and costs | Use a static Pages deployment for Version 1. Record an actual preview and production URL. Later AI, paid services and changes to hosting cost need approval. |
| Measuring success | The student defines the target. The app records actual attempts, time and plan completion, and keeps guest sample metrics separate. |
