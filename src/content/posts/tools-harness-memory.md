---
title: Tools, a harness and a memory for our agents
description: 'Three things we built for the AI agents we work with: tools over MCP, a harness for migrating legacy code, and the start of a shared memory.'
date: 2026-12-23
---

Over the last year we built three things for the AI agents we work with: tools they can act with, a harness that checks their work, and the start of a memory. Here is what each one is and where it stands.

## Tools: test data first, then the rest of the ERP

Everyone who tests in our ERP needs test data. For years that meant clicking through the same page and guessing parameters, item by item. The generators behind that page already existed, so we put them behind a small set of tools an agent can call over MCP, in test and development only. Since October 2026 a pilot group, including people who are not developers, asks for test data in plain language.

Test data is only the first case. What we are really piloting is MCP in our ERP as a whole.

And it already adds up with what was there before. Our agents were connected to the issue tracker, where our stories and test cases live. Now an agent can read a story, create the data its test cases need and test with it. That used to be the tedious part.

## A harness: migrating legacy code

In our warehouses people work through guided, step-by-step screens. Over the years these were built on many different home-grown engines, and we are moving them to one.

The first try, in late summer 2026, was one small flow our own team owned. Doing the whole migration in a single agent session did not work, the context ran full. One phase per session did.

<figure class="figure">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 592" role="img" aria-labelledby="fa-t fa-d" font-family="'IBM Plex Sans', system-ui, sans-serif">
<title id="fa-t">The session forgets, the system learns</title>
<desc id="fa-d">A tracking app holds the state, facts and lessons of every migration. Instructions describe how to do each phase. In the centre a temporary agent session, fresh and for one phase only, gets what is known so far from the tracking app and only the instructions that fit this phase. It runs the checks, the same test for the old and the new version, until they are green, which leads to a proposed change that people review, test and merge. The session writes results and lessons back to the tracking app, and the lessons become reviewed changes to the instructions. People start each phase and review and improve the instructions.</desc>
<defs><marker id="fa-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#66675f"/></marker><marker id="fa-b" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#7d5e03"/></marker></defs>
<text x="200" y="18" font-size="12" fill="#7d5e03" text-anchor="middle" font-weight="500">lessons become reviewed changes</text>
<path d="M100 56 C112 24 288 24 300 55" fill="none" stroke="#7d5e03" stroke-width="2" marker-end="url(#fa-b)"/>
<rect x="8" y="56" width="184" height="76" rx="6" fill="#fafaf7" stroke="#dcdbd2"/>
<text x="20" y="79" font-size="13" fill="#23241f" text-anchor="start" font-weight="600">Tracking app</text>
<text x="20" y="98" font-size="11.5" fill="#66675f" text-anchor="start" font-weight="400">state, facts and lessons</text>
<text x="20" y="113" font-size="11.5" fill="#66675f" text-anchor="start" font-weight="400">of every migration</text>
<rect x="208" y="56" width="184" height="76" rx="6" fill="#fafaf7" stroke="#dcdbd2"/>
<text x="220" y="79" font-size="13" fill="#23241f" text-anchor="start" font-weight="600">Instructions</text>
<text x="220" y="98" font-size="11.5" fill="#66675f" text-anchor="start" font-weight="400">how to do each phase</text>
<rect x="110" y="208" width="180" height="60" rx="6" fill="#fafaf7" stroke="#66675f" stroke-dasharray="5 4"/>
<text x="124" y="232" font-size="13" fill="#23241f" text-anchor="start" font-weight="600">Agent session</text>
<text x="124" y="251" font-size="11.5" fill="#66675f" text-anchor="start" font-weight="400">fresh, one phase only</text>
<path d="M130 132 V207" fill="none" stroke="#66675f" stroke-width="1.2" marker-end="url(#fa-a)"/>
<text x="122" y="166" font-size="11.5" fill="#66675f" text-anchor="end" font-weight="400">what is known</text>
<text x="122" y="181" font-size="11.5" fill="#66675f" text-anchor="end" font-weight="400">so far</text>
<path d="M160 208 V133" fill="none" stroke="#66675f" stroke-width="1.2" marker-end="url(#fa-a)"/>
<text x="168" y="166" font-size="11.5" fill="#66675f" text-anchor="start" font-weight="400">results and</text>
<text x="168" y="181" font-size="11.5" fill="#66675f" text-anchor="start" font-weight="400">lessons</text>
<path d="M270 132 V207" fill="none" stroke="#66675f" stroke-width="1.2" marker-end="url(#fa-a)"/>
<text x="278" y="166" font-size="11.5" fill="#66675f" text-anchor="start" font-weight="400">only what fits</text>
<text x="278" y="181" font-size="11.5" fill="#66675f" text-anchor="start" font-weight="400">this phase</text>
<rect x="110" y="324" width="180" height="60" rx="6" fill="#fafaf7" stroke="#dcdbd2"/>
<text x="124" y="348" font-size="13" fill="#23241f" text-anchor="start" font-weight="600">Checks</text>
<text x="124" y="367" font-size="11.5" fill="#66675f" text-anchor="start" font-weight="400">same test for old and new</text>
<path d="M170 268 V323" fill="none" stroke="#66675f" stroke-width="1.2" marker-end="url(#fa-a)"/>
<text x="162" y="300" font-size="11.5" fill="#66675f" text-anchor="end" font-weight="400">runs</text>
<path d="M230 324 V269" fill="none" stroke="#66675f" stroke-width="1.2" marker-end="url(#fa-a)"/>
<text x="238" y="300" font-size="11.5" fill="#66675f" text-anchor="start" font-weight="400">not green yet</text>
<rect x="110" y="434" width="180" height="44" rx="6" fill="#fafaf7" stroke="#dcdbd2"/>
<text x="124" y="461" font-size="13" fill="#23241f" text-anchor="start" font-weight="600">Proposed change</text>
<path d="M200 384 V433" fill="none" stroke="#66675f" stroke-width="1.2" marker-end="url(#fa-a)"/>
<text x="208" y="413" font-size="11.5" fill="#66675f" text-anchor="start" font-weight="400">green</text>
<rect x="8" y="528" width="384" height="56" rx="6" fill="#fafaf7" stroke="#dcdbd2"/>
<text x="20" y="551" font-size="13" fill="#23241f" text-anchor="start" font-weight="600">People</text>
<text x="20" y="570" font-size="11.5" fill="#66675f" text-anchor="start" font-weight="400">choose, answer, review and merge</text>
<path d="M200 478 V527" fill="none" stroke="#66675f" stroke-width="1.2" marker-end="url(#fa-a)"/>
<text x="208" y="507" font-size="11.5" fill="#66675f" text-anchor="start" font-weight="400">review, test, merge</text>
<path d="M24 528 V238 H109" fill="none" stroke="#66675f" stroke-width="1.2" marker-end="url(#fa-a)"/>
<text transform="translate(40 384) rotate(-90)" text-anchor="middle" font-size="11.5" fill="#66675f">start one phase</text>
<path d="M376 528 V133" fill="none" stroke="#66675f" stroke-width="1.2" marker-end="url(#fa-a)"/>
<text transform="translate(366 400) rotate(-90)" text-anchor="middle" font-size="11.5" fill="#66675f">review and improve</text>
</svg>
<figcaption>The session forgets, the system learns. Each agent session is short and starts fresh. The state and the lessons stay, so the next run starts better than the last.</figcaption>
</figure>

Out of that grew a routine, and a tool that takes the agent through it phase by phase. We first check whether a flow is still used at all, because retiring is the cheapest migration. Then come tests around the old version, the new version next to it behind a switch, and the same scenarios against both. People review depending on risk, and the go-live belongs to people.

Human-in-the-loop usually means a person at the gate who approves every step. We work differently: we sit inside the loop. While the agent works, we improve its instructions and tests.

Every migration ends with a retro, and what we learn goes back into the agent's instructions. One catch: agents write more lessons than anyone can review, so we had to shorten them.

It has limits. Small, well-separated flows go well. Tangled code and one-off engines are still hard, and strong models cost tokens. We also stopped trusting the old specification, because the code was the truth.

The tool started as an experiment of mine, and a few migrations in, the team began to build on it. The engine we migrate to is the team's work.

## A memory: an idea we are trying

You know the feeling: after a few months, your agent "just knows" how we do things in a repo. Then a newcomer joins, and their agent knows nothing. It walks into the same traps we already paid for.

Today those learnings sit in local memory files, per person, per machine. In the migration tool, the lessons from every retro go back into the agent's instructions, and that raised the question why this should stop at one tool. So we are trying out a memory that a team and its agents share. It is early, and I will write about it once we know whether it works.

<figure class="figure">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 322" role="img" aria-labelledby="fb-t fb-d" font-family="'IBM Plex Sans', system-ui, sans-serif">
<title id="fb-t">One agent learns, the team remembers</title>
<desc id="fb-d">An agent that learned something proposes a lesson to a shared team memory. People in the team decide what stays. A newcomer's agent asks the shared memory and gets advice, not instructions.</desc>
<defs><marker id="fb-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#66675f"/></marker><marker id="fb-b" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#7d5e03"/></marker></defs>
<rect x="8" y="8" width="184" height="56" rx="6" fill="#fafaf7" stroke="#dcdbd2"/>
<text x="20" y="32" font-size="13" fill="#23241f" text-anchor="start" font-weight="500">An agent that</text>
<text x="20" y="49" font-size="13" fill="#23241f" text-anchor="start" font-weight="500">learned something</text>
<rect x="208" y="8" width="184" height="56" rx="6" fill="#fafaf7" stroke="#dcdbd2"/>
<text x="220" y="41" font-size="13" fill="#23241f" text-anchor="start" font-weight="500">People in the team</text>
<rect x="90" y="136" width="220" height="56" rx="6" fill="#fafaf7" stroke="#dcdbd2"/>
<text x="200" y="169" font-size="13.5" fill="#23241f" text-anchor="middle" font-weight="600">Shared team memory</text>
<rect x="90" y="258" width="220" height="56" rx="6" fill="#fafaf7" stroke="#dcdbd2"/>
<text x="200" y="291" font-size="13" fill="#23241f" text-anchor="middle" font-weight="500">A newcomer's agent</text>
<path d="M140 64 V135" fill="none" stroke="#66675f" stroke-width="1.2" marker-end="url(#fb-a)"/>
<text x="132" y="104" font-size="11.5" fill="#66675f" text-anchor="end" font-weight="400">proposes a lesson</text>
<path d="M260 64 V135" fill="none" stroke="#66675f" stroke-width="1.2" marker-end="url(#fb-a)"/>
<text x="268" y="104" font-size="11.5" fill="#66675f" text-anchor="start" font-weight="400">decide what stays</text>
<path d="M160 258 V193" fill="none" stroke="#66675f" stroke-width="1.2" marker-end="url(#fb-a)"/>
<text x="152" y="229" font-size="11.5" fill="#66675f" text-anchor="end" font-weight="400">asks</text>
<path d="M240 192 V257" fill="none" stroke="#7d5e03" stroke-width="2" marker-end="url(#fb-b)"/>
<text x="248" y="229" font-size="11.5" fill="#66675f" text-anchor="start" font-weight="400">advice, not instructions</text>
</svg>
<figcaption>The idea we are trying. What one agent learned the hard way can help everyone's agent, and people decide what stays.</figcaption>
</figure>

## Where that leaves us

None of the three needed anything fancy. We started from what was already there and drew a clear line for the agent each time. If you have built something similar, I would like to hear how it went.
