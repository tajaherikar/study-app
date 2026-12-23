---
title: Behavioural Interview Guide for Java Developers
description: Prepare for the non-coding half of the interview, with the STAR method, a story bank built from your own projects, model answers for the usual questions, and the mistakes that cost offers.
difficulty: INTERMEDIATE
estimatedTime: 60
order: 64
---

## Why this matters

Many candidates who pass the coding rounds are rejected in the conversation rounds. Behavioural questions ("tell me about a time when...") test what code cannot: how you handle disagreement, failure, ambiguity and deadlines, and whether people would want to work with you. Interviewers use past behaviour as the best predictor of future behaviour. The good news is that this is the most *preparable* part of an interview: with about two hours of work you can have a small bank of true, well-structured stories that answer almost any question.

## Prerequisites

* At least one project you can talk about: a job, an internship, a university project, an open-source contribution, or the capstones in this course ([Capstone 2](lesson:capstone-task-manager-rest-api), [Capstone 3](lesson:capstone-concurrent-order-processor)).
* No Java knowledge beyond that; this lesson is about communication.

## Concept: the STAR method and your story bank

**STAR** gives every answer the same shape:

| Letter | Means | Share of your answer |
|---|---|---|
| **S**ituation | The context, in one or two sentences: where, when, what was at stake | 10% |
| **T**ask | *Your* responsibility or goal in that situation | 10% |
| **A**ction | What *you* did, step by step, and why (use "I", not "we") | 55% |
| **R**esult | The outcome with numbers if possible, and what you learned | 25% |

**The story bank.** Do not prepare 40 answers; prepare **6 to 8 stories** and learn which questions each one can answer. Good stories cover:

1. A **technical challenge** you solved (a hard bug, a slow query, a race condition).
2. A **mistake or failure** and what changed afterwards.
3. A **disagreement** with a teammate or a lead, and how it ended.
4. A time you **took ownership** beyond your task.
5. A project with a **tight deadline** or changing requirements.
6. A time you **learned something quickly**.
7. A time you **helped or mentored** someone, or received hard feedback.
8. A project you are **proud of**, and why.

Write each story as five bullet points (S, T, A, R, lesson), not as a script. Read them aloud until each takes about two minutes.

## Worked examples

**Question: "Tell me about a difficult bug you fixed."**

> *Situation:* In our order service, about one in a thousand orders was shipped twice, and only under load. *Task:* I was the developer on call and had to find the cause before the next sale. *Action:* I first made it reproducible instead of guessing: I wrote a stress test that fired 500 concurrent orders, and it reproduced the duplicates in a minute. The log showed two threads passing the same `if (!processed.contains(id))` check. I replaced the check-then-act with an atomic `putIfAbsent`, added the stress test to the build, and wrote the cause up for the team. *Result:* No duplicates in the following three months and about 40,000 orders; the test caught a similar bug in another service. *Lesson:* make races reproducible first, then fix the design, not the symptom.

Notice: a concrete number, a clear personal contribution, a method (reproduce, fix, prevent), and a lesson. If you have no job experience yet, tell the same kind of story about a project: [the capstone](lesson:capstone-concurrent-order-processor) forces exactly this bug on purpose.

**Question: "Tell me about a time you failed."** Choose a real, moderate failure (not "I work too hard"), take responsibility without blaming others, and spend most of the time on what you changed afterwards. Example shape: you deployed a migration without a rollback plan, the release was delayed by three hours, and since then you always write and rehearse the rollback first.

**Question: "Tell me about a disagreement with a teammate."** Show that you listen, use data, and can commit: "We disagreed about adding a cache. I measured the query first: it took 40 ms, so we agreed it was not the bottleneck. We spent the time on the real one instead." Never present the other person as stupid.

## Common mistakes

**Saying "we" for everything.** The interviewer is hiring you, so make your own actions and decisions clear, and still give credit to the team.

**Stories without results.** "...and then we shipped it" is not a result. Say what changed: time saved, errors removed, a customer unblocked, a process adopted.

**Rambling for five minutes.** Aim for about two minutes; the interviewer can ask follow-ups.

**Inventing or inflating.** Follow-up questions ("what did you personally write?", "what would you do differently?") expose invented stories quickly. Real stories survive questions.

**Blaming others** (a previous employer, a lead, a "bad" codebase). It signals that you will blame the next team too.

**Fake weaknesses** ("my weakness is that I care too much"). Name a real, manageable weakness and what you do about it.

**No questions at the end.** "Do you have questions for us?" is part of the evaluation. Prepare three.

**Skipping the lesson.** Every story, good or bad, should end with what you learned or now do differently.

## Under the hood: what interviewers actually score

Most companies use a **structured rubric**: each question is tied to a competency (ownership, collaboration, handling ambiguity, quality, learning), and the interviewer fills in evidence for each from your answers, then compares with the other interviewers. This means: (1) you are not being judged on charisma, but on **evidence**: specific actions and outcomes; (2) answering the *question asked* matters, so listen for the competency behind it ("a time you disagreed" is about collaboration and influence, not about who was right); (3) a **follow-up** question is not a sign that you failed, it is the interviewer collecting more evidence; (4) a strong story can be reused for a different competency, but tune the emphasis.

Senior roles add **scope** as a signal: did you influence beyond your own tasks (design decisions, mentoring, cross-team work, trade-offs between cost and speed)?

## Best practices

* Build the **story bank** once, then map stories to the competencies of the company (read its values or the job description).
* **Practise out loud**, ideally with a friend or a recording; two minutes per story.
* Start with a **one-sentence headline** ("This is a time I found a race condition under load") so that the listener knows where you are going.
* Use **numbers** (latency, error rate, users, hours saved) even if approximate, and say that they are approximate.
* Be honest about **what you did not know** and how you found out.
* For "tell me about yourself", prepare a 60-second summary: present (what you do), past (how you got here, one highlight), future (why this role).
* Prepare **questions** for the interviewer: how success is measured in the first six months, how the team handles on-call and incidents, how code review works, what the biggest technical challenge is.
* Treat the interviewer as a future colleague, not an opponent.

## Practice

**Exercise 1.** Write your six to eight stories in STAR bullet form, one for each category in the list above.

:::hint
No story for a category? Use university, side or open-source projects. Even a capstone from this course counts if you describe your real decisions.
:::

:::solution
There is no single solution, but a good check: each story has a *number* in the result, an "I did" in the action, and one lesson. If a story fails one of these three, rewrite it.
:::

**Exercise 2.** Improve this answer: "We had a performance problem and the team looked at it and fixed it and it was better."

:::solution
It has no situation, no personal action and no result. Rewritten: "Our search endpoint took about 3 seconds under load (S). I owned making it under 500 ms before the launch (T). I profiled it, found 200 queries per request (an N+1 problem), replaced the lazy loading with one `JOIN FETCH` query and added a test that counts SQL statements (A). The endpoint dropped to 180 ms and the test stopped the problem from returning (R)."
:::

**Exercise 3.** Prepare answers to "Why do you want to leave your current role / why this company?" without criticising anyone.

:::solution
Frame it as moving *towards* something: "I have learned a lot about X in my current role. I want to work on Y at larger scale, and your team does exactly that (a specific product or engineering fact you researched)." Specific, positive and researched beats generic flattery.
:::

**Mini-challenge.** Run a mock interview: a friend picks three random questions from the interview corner below; you answer each in under two minutes, and your friend writes down the situation, your action and the result they heard. Compare with what you intended.

## Quick quiz

**1.** What do the letters in STAR stand for?

:::answer
Situation, Task, Action, Result.
:::

**2.** Which part of the answer should be the longest?

:::answer
The Action: what you personally did and why, followed by a clear result.
:::

**3.** How many stories should you prepare?

:::answer
About six to eight real stories, each reusable for several questions, rather than dozens of scripted answers.
:::

**4.** A follow-up question in the middle of your story means...

:::answer
Nothing bad: the interviewer is gathering more evidence. Answer directly and honestly.
:::

**5.** Why avoid blaming others in your stories?

:::answer
It suggests you will blame colleagues in the new team too, and it takes attention away from your own actions and learning.
:::

## Interview corner

Typical questions, with what each tests:

* Tell me about yourself. *Clear summary, relevance to the role.*
* Tell me about a challenging technical problem you solved. *Method, depth, ownership.*
* Tell me about a mistake or failure. *Honesty, accountability, learning.*
* Describe a disagreement with a colleague. *Collaboration, use of data, ability to commit.*
* Tell me about a time you had to learn something quickly. *Learning speed and approach.*
* Tell me about a time you worked under a tight deadline or with unclear requirements. *Prioritisation, communication, trade-offs.*
* How do you handle code review feedback you disagree with? *Humility and professionalism.*
* How do you keep up with changes in Java and the ecosystem? *Curiosity: release notes, JEPs, conference talks, side projects.*
* Where do you see yourself in five years? *Ambition that fits the role.*
* Do you have questions for us? *Preparation and real interest.*

## Summary

* Behavioural answers are judged on **evidence**: specific actions and results from your past.
* Use **STAR**, spend most of the time on *your* actions, and end with a measurable result and a lesson.
* Build a bank of **six to eight true stories** and learn which competencies each one can answer.
* Practise aloud, keep answers near **two minutes**, never blame others, and prepare questions of your own.

**Next:** the cheat sheets, starting with [Cheat Sheet - Collections and Complexity](lesson:cheat-sheet-collections-and-complexity), the quick reference you will want the night before an interview.

## References

* Gayle Laakmann McDowell, *Cracking the Coding Interview* (book), behavioural chapter
* [Google re:Work, Structured interviewing](https://rework.withgoogle.com/guides/hiring-use-structured-interviewing/steps/introduction/)
* Amazon, [Leadership Principles](https://www.amazon.jobs/en/principles) (an example of competencies behind behavioural questions)
