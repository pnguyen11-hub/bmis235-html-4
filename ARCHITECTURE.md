# Version 1 architecture

Versions 1.0 and 1.1 use the static layout below. The data layer saves each workspace as a versioned record in IndexedDB. The dashboard, planner and review share that record.

## Runtime and page layout

Use static HTML, CSS and JavaScript modules on Cloudflare Pages. Keep the assignment home at `public/index.html` and the study workspace at `public/app.html`. Give each tool a stable link such as `/app.html#planner`. Hash routes allow direct links and offline reloads without a server rewrite. Keep icons, styles and scripts local and use installed fonts. Use no runtime dependencies on third-party sites.

| Location | Responsibility |
| --- | --- |
| `public/js/domain/` | Pure review, planner, accounting and progress functions. Pass the current time, timezone and settings into calculations so tests can reproduce results. |
| `public/js/data/` | Workspace access, IndexedDB transactions, schema upgrades, source versions and checked backups. |
| `public/js/views/` | Dashboard, courses, planner, review, progress and settings. Views request changes through the data layer. |
| `public/sw.js`, manifest and icons | Save the app shell, manage updates and support installation. |
| `tests/` | Unit tests and cross-tool cases with public fixtures. Keep test files outside the deploy folder. |

## Shared records

Every stored record has a stable ID, a workspace, a schema version and timestamps. Record local dates for recurring availability and store an instant plus timezone for exam deadlines. Keep objective answers and self-ratings in separate fields.

| Records | Key fields and relationships |
| --- | --- |
| Workspace, preferences | Guest/personal kind, timezone, appearance, bedtime, preferred windows, weekly limits and date overrides. |
| Course, chapter, topic | Parent ID, title, display order and topic importance. Moving content keeps stable IDs. |
| Material, source reference | Topic links, filename, type, origin (professor/notes/sample), content revision and optional page, slide or section. Keep original bytes in IndexedDB. |
| Learning item and version | Topic, kind, prompt, answer rule, accepted alternatives, source references, difficulty, sample flag and bookmark. Preserve old versions referenced by attempts. |
| Exam and plan task | Exam instant, course, covered topics and weights. Tasks have estimated and remaining minutes, topic, deadline, reason and completion state. |
| Study session and attempt | Session start/end or pause, question version, answer, checked outcome, first-try flag, hint count and rating. Use a submission ID that survives retries. |
| Review state and mistake | Last and next review, review count, repeat misses, interval and reason. Link each mistake to its attempt and leave the cause unknown unless supported. |
| Progress, notifications and future generation | Compute topic evidence and dashboard totals from history. Later notifications reference a real task or exam. Generated content carries source revisions, purpose and review status. |

**One write connects both tools.** Opening a review pins the question version. Answer submission saves the attempt and any mistake, calculates the next due time and updates review state in one transaction. Finishing a session closes its timer and updates its plan task. The planner and dashboard read from those records. Duplicate events reuse the first result. A failed transaction leaves the item available to retry. Reject or reload stale edits from another tab. A missing confidence rating must still preserve an already submitted answer.

When deleting a course, show the counts of affected records, offer a backup and confirm the scope. Topic merges preserve source references and attempt history. A split requires the student to choose which questions and files move. Editing an answer key creates a new version. Past attempts retain the question and key they used.

## Planner and review rules

1. Build study windows in the student's local timezone. Intersect available windows, the daily maximum, actual remaining time, days off, bedtime and any exam deadline. Reserve already completed or fixed study blocks.
2. Rank the remaining activities deterministically. Consider an approaching exam, topic importance, recurring mistakes, overdue reviews, unstudied topics and course preference. Give each recommendation a reason the student can read. Break ties by due date and stable ID so the plan does not jump on refresh.
3. Fit tasks into free windows. Split only activities that support stopping partway. Show unscheduled minutes separately and label work that cannot fit before the exam. Changing a day rebuilds future incomplete work. Never move a completed session or count it twice.
4. Schedule each question separately. A missed independent answer returns sooner even when rated Easy. A hinted answer gets less weight than independent recall. Repeated independent success can lengthen the interval. Consider question difficulty, elapsed time and the next relevant exam. Keep ordinary retention scheduling after the exam. Store the reason for the next date.
5. Grade money in integer cents. Compare journal lines by normalized account, debit/credit side and amount. Accept row reordering and supported equivalent line splits. Check balance as well as the expected accounts and amounts. Require an attempt before feedback. Report objective accuracy only for items with a validated answer. Keep self-graded cards in their own count.

For analytics, the denominator for first-attempt accuracy is independently gradable first attempts. Report hint use separately. Delayed accuracy uses the first scored attempt at a previously studied item in a later session after its scheduled delay. Exclude immediate retries. Display numerator, denominator and date range. Focus time excludes paused and idle time. Track voluntary exam results separately from practice accuracy.

## Material handling in the first release

The table describes how Version 1 handles local files.

| Material | Store on device | View or retrieve | Content processing |
| --- | --- | --- | --- |
| Typed notes and plain UTF-8 text | Yes | Editable note or text view | Read text locally, with manual topic links. |
| PNG and JPEG | Yes | Inline image with a user-supplied description | Manual source reference. OCR comes later. |
| PDF | Yes | Download a local copy to open in a PDF viewer | Manual page reference. Automatic extraction comes later. |
| DOCX and PPTX | Yes | Retrieve the original to open in a compatible app | Manual section/slide reference. Parsing comes later. |
| Other files or unsupported sizes | Reject before saving | Explain the accepted types and limit | None. |

Check type, size and available storage. Treat filenames and text as data, block active document types, and avoid rendering user-supplied HTML. Link a practice item to a source revision. If the source changes, flag dependent content for review before reuse.

## Guest access, storage and recovery

Keep a separate guest database seeded only with sample materials. The personal workspace starts empty. On a shared browser, a workspace selector alone cannot protect personal records. The local personal workspace uses a passphrase, with a randomly salted password-derived key and authenticated encryption for personal records, attachments and backups. Use Web Crypto, fresh nonces and a versioned record of the key settings. Keep the unlocked key in memory only. Switching to guest clears personal data from views and pending operations and locks personal tabs. A lost passphrase has no server-side recovery in Version 1. Document this before the first save. A local lock protects stored records and does not provide server accounts.

Exports contain one selected workspace, a schema version, records, source versions and attachments. Validate types, sizes, references and workspace scope before applying an import. Show a summary and require confirmation before replacing existing records. Perform replacement atomically. Handle blocked upgrades, quota errors and newer backup versions without erasing current data.

The service worker caches only an explicit list of public shell assets. Give each release its own cache. Install the whole shell before reporting offline readiness, and retain current study data on updates. A failed new cache leaves the previous shell usable. Handle deep links and reloads on the assignment and app routes. Cache keys and requests must never contain private prompts, files or answers. HTTPS or localhost is needed for service workers. Browsers may clear stored data, so expose export and storage status.

[IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB) · [Browser storage limits](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria) · [Service workers](https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerGlobalScope) · [Web Crypto key derivation](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveKey) · [AES-GCM parameters](https://developer.mozilla.org/en-US/docs/Web/API/AesGcmParams)

## Version 1.1 data compatibility

The database names, workspace schema version and encrypted backup envelope stay at Version 1. Old records are read as written. The planner uses the old single time window when there are no per-day periods. The default review budget is 15 minutes until the user chooses one. The analytics view converts older fractional minutes to seconds. New sessions track active time separately from time spent answering.

Journal checks group split lines by account and debit or credit side, then compare integer cents. Old miss details are recomputed from the answers and keys already saved. The app keeps detected answer errors separate from user-entered mistake categories. A mistake can clear after a successful independent delayed review or after independent success in two later sessions. A new miss reopens it. Sample question variations use fixed, local Accounting rules, with recalculated keys.

The public shell cache was advanced from `studyflow-shell-1.1.0` to `studyflow-shell-1.1.2` during assignment-home maintenance. The worker fills its new cache before activation and removes the previous shell cache only after activation. For assignment-home navigation, it requests the current published document without using the ordinary HTTP cache, refreshes the saved copy on success, and falls back to that copy if the network request fails. Other shell assets retain the cache-first approach. IndexedDB remains outside the cache, and the study database schema is unchanged.

## Later services

Version 2 may add a server-side Cloudflare Worker for source-based AI. Require consent before sending selected text to the provider. Limit requests and spending server-side. Cache generated items by source revisions and generation settings. Treat embedded instructions as untrusted. Keep credentials in server secrets. Guest access must have no unrestricted paid route.

Version 3 may add authentication, D1 for structured records and private R2 objects for files after cost and access review. Check ownership on every read and write. Use stable operation IDs, revisions and deletion markers for synchronization. Replayed operations must be safe. Surface conflicts instead of silently overwriting either edit. Keep local study available while disconnected. Version 4 integrations use authorized APIs and never request a Canvas password.
