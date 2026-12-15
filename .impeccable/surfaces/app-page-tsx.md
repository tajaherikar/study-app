---
version: 1
slug: "app-page-tsx"
primary_target: "app/page.tsx"
related_targets: ["components/Header.tsx","app/globals.css","app/topics/page.tsx","app/topics/[topicId]/page.tsx","app/topics/[topicId]/subtopics/[subtopicId]/page.tsx","app/topics/[topicId]/subtopics/[subtopicId]/SubtopicContent.tsx","app/interview/page.tsx","app/playground/page.tsx"]
---

## Scope
Home and shared visual system, carried through Topics, topic and lesson detail, Interview Q&A, and Playground.

## Mode
Operate.

## Audience and job
Aspiring full-stack developers browse development concepts, study lessons across programming languages, practice JavaScript, Java, C, and C++, and prepare with interview questions.

## Proof
The page should show the relationship between topic study, multi-language code practice, and interview preparation using the app's real routes and controls.

## Constraints
Keep StudyHub, all three activities, existing factual lesson and interview content, database-backed behavior, filters, expandable answers, code examples, and code execution. Add Java, C, and C++ learning alongside JavaScript. Keep code execution in browser-local runtimes rather than sending source to an external compiler API. Make Topics the easiest starting point. Do not invent progress, topic availability, outcomes, or commercial claims.

## Direction contract

### THESIS
Course Atlas makes the topic path legible as a route from concept to practice; it refuses a generic feature-card landing page.

### OWN-WORLD
Use the approved sketch's survey-paper ground, deep blue ink, coral route marks, and restrained gold. Repeated route lines, open stops, printed index rows, and clear sans-serif labels carry the same grammar across navigation, lists, and lesson content.

### STORY
The visitor sees Topics as the first stop, can browse the topic index, and can still reach Interview Q&A and Playground directly from the shared navigation and relevant next steps.

### FIRST VIEWPORT
At desktop width, retain a simple top bar, then place a concise course introduction and two direct actions on the left beside a labeled, vertical topic-route illustration on the right. Begin the next section below with topic study and practice destinations. Keep all three activity links visible without implying completion or learner progress.

### FORM
Course Atlas, the assigned direction, position 1. SEED REFERENCE: seed:7baf50c6153b765c.

### FINISH
"unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
