# StudyFlow product requirements

**Learn smarter. Remember longer.** StudyFlow is for a university student who learns much of the material at home and often has three days to prepare for an exam. The goal is to keep strong grades while starting earlier, spending less time on familiar material and protecting sleep. This background guides the product. The student supplies the official assignment statement.

## What the first release must do

A student can add a course, record an exam, enter today's available time and see a plan they can actually finish. From a suggested review, they try a question, receive feedback and see when it will return. A missed question affects the next plan. A returning student can do this offline after setup. A classmate can try the same flow with clearly marked sample Accounting materials.

| Area | Version 1 requirements | Evidence the feature works |
| --- | --- | --- |
| Dashboard and access | Assignment home, separate dashboard, personal workspace, no-account guest sample, light/dark/system appearance and responsive navigation. Surface the next study action, reason, time, exams, due reviews, weak topics, recent activity and offline status. | A new visitor opens either tool from the home page. A new personal space starts empty. |
| Courses and materials | Create, edit and remove courses, chapters and topics. Move materials, manage notes and support editable topic grouping. Record the file and page or slide for a question. Clearly state file support. | A student can replace a guest-style example with a question based on their own material, privately, and reopen it after refresh. |
| Smart Study Planner | Weekly availability, days off, daily overrides, preferred hours, bedtime, exam scope and date, topic weights, editable task lengths and course priorities. Support manual activities, rescheduling and a custom session. | A change to today's budget rebuilds the outstanding plan, keeps completed work, explains priorities and shows what will miss its deadline. |
| Smart Review | Create, edit and delete cards and questions. Mix topics and filter due, weak, missed and bookmarked items. Support recall, numeric practice and journal entries. Give the student an attempt before feedback. Save an Again/Hard/Good/Easy rating and the next review time. | A wrong answer, a hint and a correct independent answer affect history and future practice as distinct events. |
| Accounting | Demonstrate numerical and multi-row journal-entry checks using labeled sample data. Support multiple rows per side, valid row reordering, partial feedback and exact amounts in cents. | A balanced entry using the wrong accounts fails. A correct entry entered in a different row order passes. |
| Progress and mistakes | Store answers, attempts, hints, elapsed active time, question versions and review dates. Let the student correct the reason for a mistake. Show first-attempt and delayed accuracy with counts, repeated errors, time by course/topic, plan completion, preparation start dates and optionally self-entered exam grades. | The same committed answer updates the dashboard, review queue and planner. A retry cannot erase the first answer. Empty data displays an empty state. |
| Local work and recovery | Saved materials, practice, planner, settings and progress work offline after the app and content are saved. Provide a versioned export, checked import and scoped deletion. | An offline review survives closing and reopening the app. A bad import leaves current data usable. |

## Learning rules

- Let students skip an initial check for a brand-new topic. Present examples, practice and feedback in that order when teaching something new. Regular study offers hints and another try. Exam preparation focuses on weak and important topics with concise feedback.
- Space practice across days. Consider elapsed time, previous reviews, difficulty, mistakes, hints and exam date. Show a reason for each suggested activity. A confidence rating alone cannot establish accuracy.
- Group and mix topics when choosing the right method is part of the skill. Support review after a delay. Students control subjects, topics, duration and study mode.
- Use the statuses Not studied, Learning, Practicing, Strong and Review needed. Evidence for Strong must span several questions and study sessions. Show topic coverage and the evidence behind readiness. Avoid predicted grades.

## Content, design and access

Personal learning content comes only from the student's professor materials, homework, practice exams, answer keys, study guides and notes. Retain source versions. Prefer the professor's key when grading and show any conflict with the student's notes. Generated practice must be labeled and traceable. When sources are insufficient, say what is missing. Allow corrections. Uploading a file and understanding it are different steps.

Use navy, blue and teal with muted gold where it helps the eye. The assignment page gives a visitor a direct route to each tool. The dashboard lets a returning student start the next task. Desktop navigation and phone controls must support keyboard, screen reader and touch use. Provide readable contrast, reduced motion, meaningful charts and useful empty, loading and error states. Show only features that work.

Guest content and progress stay separate. The personal workspace belongs to the student on that browser. Future multi-user accounts require server-side access checks. Keep public examples free of real records. The product should work without a subscription or API key in Version 1.

## Assignment acceptance

| Order on the home page | Student-facing content |
| --- | --- |
| 1. The Problem | “The problem”, “How I know it's real”, and “What ‘fixed’ looks like”. Leave the student's wording open. |
| 2. My Tools | Links to every working study tool, including Smart Study Planner and Smart Review, and why each one should help. |
| 3. Did It Work? | “How I used it”, “Did it fix the problem? How do I know”, “Tested by (classmate's first name), and what I changed”, and “What I decided vs. what AI built”. Leave room for real answers. |

The 10-point rubric assigns 3 points to the problem, evidence and success criteria, 2 to real testing, feedback and improvement, 2 to working and accurate tools, and 1 each to GitHub/Cloudflare deployment, home page structure and a working live site. The student checks real course content and writes both personal sections. A second person tests the site, one change follows their feedback, and someone retests it. A public repo and verified Cloudflare URL are required for submission.

## Later releases

The [roadmap](ROADMAP.md) preserves the AI tutor, Exam Center, connected services, smart assistant and future integrations. Version 1 should give a student a full study session while those services are still pending.
