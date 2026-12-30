# Letter Logo Quiz Constitution

## Core Principles

### I. Accurate Logos

- Every logo in the quiz MUST have a recorded team, league, letter, source and date checked.
- A logo MUST meet the written single-letter rule in the feature spec before players see it.
- A question MUST have exactly one correct team.

Rationale: one wrong answer key makes players distrust every other question.

### II. Rights Before Launch

- The public site MUST NOT launch until the project owner records a rights decision for the logos.
- Every logo MUST be removable without changing how the game works.
- The site MUST NOT suggest that a team or league sponsors or endorses it.

Rationale: team logos are trademarks owned by others, and this quiz is meant to be public.

### III. Playable by Everyone

- Every game action MUST work by touch, by mouse and by keyboard alone.
- Pages MUST meet WCAG 2.2 level AA.
- Correct and incorrect results MUST NOT be shown by color alone.
- Text descriptions of a logo MUST describe the image without naming the team before the answer.

Rationale: a casual game has to work on whatever device and in whatever way the player uses it.

### IV. Tested Game Rules

- Question selection, answer checking and any scoring MUST have automated tests.
- The logo catalog MUST be checked automatically for missing fields and duplicates.
- A change MUST NOT be merged while these tests fail.

Rationale: these rules decide whether the game is fair, and mistakes in them are hard to spot by eye.

### V. Keep It Simple

- Each feature MUST trace to a requirement in an approved spec.
- A new dependency, service or stored data type MUST be justified in the plan.

Rationale: a small game stays easy to change only if parts are added when they are needed.

## Content and Privacy Constraints

- Playing MUST NOT require an account or personal information.
- Any future feature that collects personal information MUST be specified and approved first.

## Development Workflow

- Work follows this order: specify, clarify, plan, tasks, implement.
- Planning MUST NOT begin while the spec contains a `[NEEDS CLARIFICATION]` marker.
- Each plan MUST include a check against every principle above.

## Governance

- This constitution takes precedence over other project practices.
- Amendments MUST be approved by the project owner and state the reason for the change.
- Versions follow semantic versioning: MAJOR for removed or redefined principles, MINOR for added
  principles or sections, PATCH for wording fixes.
- Every plan and code review MUST check compliance. Exceptions MUST be written down in the plan.

**Version**: 1.0.0 | **Ratified**: 2026-12-29 | **Last Amended**: 2026-12-29
