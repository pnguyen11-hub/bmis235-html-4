# Test plan and evidence

## Current record

### December 1, 2026 — assignment and live follow-up

- Live guest testing showed detailed journal feedback for incorrect amounts, wrong debit/credit sides, missing and unnecessary accounts, and unbalanced entries. A $100 monthly insurance expense answer was accepted for a $1,200 annual policy.
- The dashboard suggested a morning journal review at 8:00 AM instead of a late-night session. Analytics showed three demonstration attempts (one correct first attempt, two misses), 37 seconds of study activity and 27 seconds of answer time. These intentionally wrong inputs were technical tests, not a measure of Accounting knowledge.
- The student reported reviewing actual Accounting material and checking answers against class notes; the answers checked were correct. The student attributed earlier feedback to a friend. Their first name and classmate status were not supplied. The home page explains the resulting Version 1.1 improvements.
- The student reported that the assignment-home navigation worked after the cache fix. The cache is now `studyflow-shell-1.1.2`: assignment-home navigation fetches the latest page online and falls back to a saved copy offline. The fix did not change the study database.
- The problem, seven workspace links and reflection are present in the source. Both project branches contain the same assignment home and service worker. Later wording changes were committed; a fresh end-to-end check of the final deployment and all links has not been independently repeated.
- These observations do not constitute a new full automated test run or prove improved long-term recall. AI assisted the home-page wording, which is disclosed on the page.

### Version 1.1 test run (original release record)

- 32 tests pass for answer validation, study intervals, planning limits, date ranges, old records and the offline cache. The journal tests include the $150 answer to the $125 sample, wrong sides, missing and extra accounts, unbalanced amounts, and valid split lines.
- 39 local Chromium checks on macOS cover the assignment home, themes, the collapsible desktop sidebar, planner edits, journal feedback and retries, mistake categories, adding two files at once, saved courses, phone and tablet widths, guest isolation, and the encrypted backup API.
- The hosted Chromium browser test used a real service worker on localhost, then disabled the network and reopened the app in a new tab. It passed offline navigation, review and scheduling, planner edits, backup downloads and imports, workspace isolation, and the phone layout.
- A separate browser case started from the actual Version 1.0 files, saved a guest answer and an encrypted personal course, updated to Version 1.1, and reopened both records. A dashboard shortcut test also verified that a study block starts working before the planner has been opened. [GitHub Actions results](https://github.com/pnguyen11-hub/bmis235-html-4/actions/runs/46603392764)
- At the time of this test run, course accuracy checks, independent writing and classmate feedback were still pending. See the December 1 follow-up above for later evidence. A physical iPhone, screen reader and drag-and-drop with the system file manager remain unchecked.

### Version 1 test run (historical)

- **23 automated tests passed.** They cover journal entries, numeric and short answers, review dates, retry history, planning windows and deadlines, backup validation and the offline shell under simulated network failure. HTML references, manifest icons and the service worker asset list resolved.
- **37 browser checks passed** in the Chromium engine included with Qt WebEngine 6.9.2 on macOS. The run used 1280-pixel desktop, 768-pixel tablet and 390-pixel phone widths. It covered the assignment sections, navigation, a rest day and exam edits, a balanced but wrong journal entry, the correct retry, pause and resume, review rating, mistake notes, accuracy after a reload, dark appearance, personal course and note creation, a recall card, guest isolation, a wrong passphrase and an encrypted backup round trip. The printed dashboard was visually inspected. The test browser loaded the local files.
- **Still to verify on a real host.** This session could not start a local HTTP server. Service worker registration and a full offline browser reload, PWA installation, a real iPhone, screen reader use, two-tab behavior and the Cloudflare preview and production URLs still need a run. The browser tested the backup service directly. File picker import/export and PDF and Office retrieval need manual checks.
- **Assignment evidence remains pending.** Sample questions check the tool's behavior. The professor's materials, the student's results, and a classmate's feedback require real use.

The remaining cases below are a release checklist.

## Cross-tool acceptance case

Use this synthetic fixture for functional testing only. It makes no claim about a professor's exam.

1. In Guest, create an Accounting topic, a practice item and an exam at 9 a.m. tomorrow. Give today a 20-minute budget, 8:45–9:00 p.m. of availability and a 9 p.m. bedtime. Use a fixed test clock before 8:45 p.m. Add 30 minutes of work due before the exam and leave tomorrow morning unavailable.
2. Open Smart Study Planner. Expect at most 15 minutes scheduled today and at least 15 minutes visibly unfinished. Open a review from its task link. Verify that the answer starts hidden.
3. Use a sample item that says the business receives $125 in cash for services already performed, with an explicit sample key of debit Cash and credit Service Revenue. Submit a balanced entry with reversed accounts. The validator must report the error. Submit the correct rows in a different order. They must pass. The first attempt remains incorrect. The retry stays visible.
4. Mark the question Easy after a miss. Check the scheduled date and its reason. Compare with a matched item answered independently and correctly. The miss should return sooner under the same exam and difficulty settings, unless the same hard deadline caps both. Reopen the planner and check the recommendation reflects the miss.
5. Refresh, finish the session and reopen the dashboard. Verify one session, both attempts and exactly one first attempt. Double-submit the last action and check the counts again. Repeat the flow offline after initial setup, then reopen online.
6. Open Personal. Verify the guest course, review history and results are absent. Add a distinctive private test note, switch to Guest, and check all lists, search, history, exports and back navigation for leakage. Repeat with another tab open.

## Automated cases to add during implementation

| Area | Inputs to cover | Expected result |
| --- | --- | --- |
| Planner capacity | Zero time, rest day, a missed session, an early finish, bedtime inside an availability window, overlapping windows and a task longer than any free window. | No overlap, negative time or work past bedtime. Each unfinished task keeps its remaining minutes. Replanning preserves completed work. |
| Exams and priorities | Tomorrow's exam, two exams with competing priorities, a passed exam, a repeatedly missed question and a changed daily limit. | Results stay reproducible. Each recommendation has a reason. Work after the deadline is identified and excluded from exam prep totals. |
| Local time | A late-night study window, midnight, a change of timezone and daylight-saving transitions. | Compare actual instants for deadlines. Use local dates for the selected weekly budget. No repeated one-hour window. |
| Review | Again/Hard/Good/Easy, correct and incorrect outcomes, hints, new items, long gaps, delayed reviews and duplicate submission. | A correct independent response has more weight than a hint or self-rating. Retries preserve first answers and never create duplicate review events. |
| Accounting | Reversed accounts, wrong side, wrong amounts, missing rows, extra nonzero rows, equivalent split lines and reordered multi-line answers. | Compare accounts, sides and amounts. Reject a balanced but incorrect entry. Accept equivalent rows at the stated precision. |
| Numeric answers | Currency marks, valid separators, decimals, negative values when allowed, blank, malformed or non-finite input, wrong units and stated rounding. | Show a clear result with the rounding rule. Blank input cannot become zero. A malformed value produces a validation message. |
| Analytics | Empty history, only self-ratings, multiple tries, independent delayed practice, a paused session, a manual exam grade. | Show actual counts and denominators. A self-rating alone cannot mark a topic Strong or create a score. |
| Persistence and recovery | Concurrent edits, failed transaction, invalid file type/size, reached storage quota, corrupt backup, wrong passphrase and a newer schema. | Reject invalid records before saving. Keep usable data and surface the error. A valid backup restores files, source links and history together. |

## Browser and device checks

- Follow every link and use every visible button from the assignment page, dashboard and both study tools. Check direct links, Back/Forward, keyboard focus, confirmation dialogs, empty states and storage failures.
- Create, edit, move and delete course material and manual questions. Verify file types, offline viewing and revised source references. Confirm deletion affects only the intended records.
- Use a new browser profile on desktop, laptop, tablet and iPhone-sized screens. Include a real phone for install and offline checks if available. Record the browser, operating system, viewport and whether a real device or emulation was used.
- Check light, dark and system themes, text contrast, focus rings, reduced motion, a screen reader's form labels, touch actions and horizontal scrolling at narrow widths.
- Load the app once online and confirm it reports ready for offline use. Close all app tabs, disconnect, reopen the direct planner and review URLs, complete a review, change a plan and refresh. Reconnect and install an app update. Prior records and uncompleted tasks must survive. A fresh visitor without a saved shell should receive an accurate status whenever the app can display one.
- Import and export in both workspaces. Try a guest import with personal IDs and a private backup while locked. Attempt to open private routes by URL and browser history. Confirm no private note, filename or history is displayed or exported from Guest.
- On the actual Cloudflare preview and approved live site, repeat the home → tool → save → reload flow. Verify HTTPS, manifest, service worker scope, icons and offline deep links.

## Course accuracy and assignment evidence

Engineering tests can check arithmetic and answer handling. The student verifies actual prompts, accepted answers and page or slide references against their Accounting materials. Record the date and result privately. Do not publish copyrighted course files, a personal backup or identifying screenshots.

| Evidence needed | Who supplies it | Status |
| --- | --- | --- |
| Three original lines defining the problem, evidence and success criteria | Student | Published content; AI-assisted wording is disclosed, not independent writing |
| Actual study use and comparison with the student's own criteria | Student | Actual Accounting review reported; long-term learning results not yet measured |
| Accuracy check against actual course sources | Student | Answers checked against class notes reported correct; full source-by-source verification not independently recorded |
| A classmate's first name and observation from trying the tools | Participating classmate and student | Friend feedback reported; first name and classmate status unconfirmed |
| Improvement tied to the observation and result of retesting | Implementer and tester | Version 1.1 changes documented; live feedback and scheduling observed |
| Published reflection, decisions, public URL and working links | Student and release reviewer | Home and public URL in place; final full live link check pending |

For each run, record the build or commit, browser/device, fixture or private source reference, expected result, actual result, pass/fail and any follow-up. Keep personal test evidence local until the student supplies wording for publication.
