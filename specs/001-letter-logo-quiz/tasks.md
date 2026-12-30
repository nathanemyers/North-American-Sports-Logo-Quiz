# Tasks: Single-Letter Team Logo Quiz

**Input**: Design documents from `specs/001-letter-logo-quiz/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: Included, because constitution principle IV requires them for game rules and the catalog. They can be written before or alongside the code they cover.

## Format

`- [ ] [ID] [P?] [Story?] Description`

- **[P]**: Can run at the same time as other [P] tasks in the same group (different files, no unfinished dependency)
- **[US1]**, **[US2]**, **[US3]**: The user story the task belongs to

## Phase 1: Setup

**Purpose**: A running, empty app with styling and test tools

- [X] T001 Create the React and TypeScript app with Vite at the repository root, without overwriting `.specify/`, `.claude/` or `specs/`: `package.json`, `index.html`, `vite.config.ts`, `tsconfig.json`, `src/main.tsx`, `src/App.tsx`. Add `.nvmrc` (22), the Node.js range from research.md and a `.gitignore`.
- [X] T002 Add Tailwind CSS through its Vite plugin in `vite.config.ts` and `src/index.css`
- [X] T003 Set up shadcn/ui on Base UI with the `@/` import shortcut in `components.json`, `tsconfig.json`, `vite.config.ts` and `src/lib/utils.ts`. Resolve the `baseUrl` question noted in research.md.
- [X] T004 Add the button, combobox, label, card, badge and alert dialog components in `src/components/ui/`, then remove any package they do not use from `package.json`
- [X] T005 Set up Vitest, jsdom and Testing Library in `vite.config.ts` and `tests/setup.ts`
- [X] T006 Set up Playwright with axe in `playwright.config.ts`, covering Chromium, Firefox, WebKit and one phone size
- [X] T007 Add the `dev`, `build`, `test`, `test:e2e`, `check` and `check:launch` commands from quickstart.md to `package.json`

**Checkpoint**: `npm run dev` shows a styled page, and both test tools run.

---

## Phase 2: Foundational

**Purpose**: The catalog, rules and theme that every story needs. No story can start before this is done.

- [X] T008 Define the Team, Logo, Rules, Round and Result types in `src/game/types.ts`, following `Team`, `Logo`, `Round` and `Result` in data-model.md
- [X] T009 [P] Create `src/data/teams.json` with every team in the inventory's league lists (NFL 32, NBA 30, MLB 30, NHL 32, MLS 30, WNBA 16, CFL 9, PWHL 12). Follow data-model.md for `Team.id`, `Team.league`, `Team.name`, `Team.location`, `Team.nickname` and `Team.shortNames`.
- [X] T010 Create `src/data/logos.json` with every entry in logo-inventory.csv whose status starts with `qualifies`. Check each description by eye for words that hint at the team. Follow data-model.md for `Logo.id`, `Logo.teamId`, `Logo.letter`, `Logo.image`, `Logo.description`, `Logo.type`, `Logo.source` and `Logo.checkedOn`.
- [X] T011 Create `scripts/make-placeholders.ts` and use it to generate a clearly marked placeholder letter for each logo in `public/logos/`. It must never overwrite an existing image.
- [X] T012 Test every validation rule in contracts/catalog-format.md in `tests/unit/catalog.test.ts`, counting the expected logos from logo-inventory.csv
- [X] T013 [P] Define the point values and the hint type list in `src/game/rules.ts`, following the Rules table in data-model.md. Include the league hint so its cost has one home.
- [X] T014 [P] Set theme colors that meet AA contrast, a visible focus outline, 44 pixel controls and reduced motion in `src/index.css` and `src/components/ui/`
- [X] T015 [P] Create the non-affiliation notice in `src/components/Notice.tsx` and show it on every screen from `src/App.tsx`

**Checkpoint**: The catalog test passes with 191 teams and every approved logo in the catalog (107 today).

---

## Phase 3: User Story 1 - Play a round (Priority: P1) 🎯 MVP

**Goal**: Play every logo in A to Z order by picking teams or passing, with a running score. End early or resume later.

**Independent Test**: Start a round, play it to the end, and confirm that every logo appeared once, in letter order, with the right final score.

### Game rules

- [X] T016 [P] [US1] Order logos by letter, with random order inside each letter, in `src/game/order.ts`
- [X] T017 [P] [US1] Find teams for the autocomplete box in `src/game/search.ts`, following "Guessing a team" in research.md
- [X] T018 [US1] Implement start, guess, pass, image failure, continue, end round and the calculated score in `src/game/round.ts`, following the states table in data-model.md and `Round.order`, `Round.position`, `Round.results`, `Round.hints`, `Result.logoId`, `Result.outcome`, `Result.guessTeamId` and `Result.points` there
- [X] T019 [US1] Save, load, check and delete the unfinished round in `src/game/storage.ts`, following "Loading a saved round" and `Round.version` in data-model.md. The game must still work when storage is blocked.

### Rule tests

- [X] T020 [P] [US1] Test letter order, no repeats, and random order within a letter using a fixed random source rather than chance, in `tests/unit/order.test.ts`
- [X] T021 [P] [US1] Test search for every team's full name, nickname and short names, plus accents, capitals, searches across words, the 2-character minimum and no matches, in `tests/unit/search.test.ts`
- [X] T022 [P] [US1] Test every move, image failure, scores below 0, one guess per logo and ending early in `tests/unit/round.test.ts`
- [X] T023 [P] [US1] Test resuming before and after an answer, damaged data, unknown versions, blocked storage and removed logos in `tests/unit/storage.test.ts`

### Screens

- [X] T024 [P] [US1] Build the autocomplete box in `src/components/TeamPicker.tsx` with the combobox, following the Question section of contracts/ui-contract.md
- [X] T025 [P] [US1] Build the start screen with the rules, point values, logo count, **Resume** and **Start new round** in `src/components/StartScreen.tsx`
- [X] T026 [US1] Build the question screen in `src/components/QuestionScreen.tsx`: logo, position, score, team box, **Guess**, **Pass**, result, **Continue** and **End round** with confirmation. Load the next image early, and skip a logo whose image fails.
- [X] T027 [P] [US1] Build the end screen with the final score, a basic review (each logo played, its team and the result in words) and **Play again** in `src/components/ReviewScreen.tsx`
- [X] T028 [US1] Connect the screens to the round and save after every move in `src/App.tsx`
- [X] T029 [US1] Add focus movement, screen reader announcements and protection against holding Enter in `src/components/QuestionScreen.tsx`

### Screen tests

- [X] T030 [P] [US1] Test the team box in `tests/components/TeamPicker.test.tsx`: picking does not submit, no leagues are shown, and changing the text clears the pick
- [X] T031 [P] [US1] Test guess, pass, result and end round in `tests/components/QuestionScreen.test.tsx`
- [X] T032 [US1] Test a full round, a reload before and after an answer, ending early with a review of the logos played, and results appearing within 1 second (SC-004) in `tests/e2e/round.spec.ts`

**Checkpoint**: The quiz is playable from start to finish without hints. This is the MVP.

---

## Phase 4: User Story 2 - Buy a hint (Priority: P2)

**Goal**: Spend 3 points to see the current logo's league.

**Independent Test**: Buy a hint, guess correctly, and confirm the league was shown, the score fell by 3 and then rose by 5.

- [X] T033 [US2] Add buying a hint to `src/game/round.ts`: charge once per logo and hint type, allow scores below 0, refund only when the logo can no longer be shown (FR-022), and record the cost paid in `Round.hints` as defined in data-model.md
- [X] T034 [US2] Add the hint button with its cost, and the revealed league, to `src/components/QuestionScreen.tsx`, announced to screen readers
- [X] T035 [P] [US2] Show the hint cost in the rules in `src/components/StartScreen.tsx`
- [X] T036 [P] [US2] Test every combination of hint with correct, wrong, pass, end early and image failure, and that a second hint type can be added through `src/game/rules.ts` alone, in `tests/unit/hints.test.ts`
- [X] T037 [P] [US2] Test in `tests/components/hints.test.tsx` that a hint does not change the suggestions
- [X] T038 [US2] Test buying a hint, reloading and guessing in `tests/e2e/hints.spec.ts`

**Checkpoint**: Scores match FR-022 with and without a hint.

---

## Phase 5: User Story 3 - Review the round (Priority: P3)

**Goal**: Turn the basic review from User Story 1 into the full one, with league, hint and points.

**Independent Test**: Finish a round with known answers and compare them with the review.

- [X] T039 [US3] Add each logo's league, hint, net points and a result icon to the review in `src/components/ReviewScreen.tsx`, and handle failed and removed logos as contracts/ui-contract.md describes
- [X] T040 [P] [US3] Test the list for correct, wrong, passed and hinted logos, failed and removed logos, and after ending early, in `tests/components/ReviewScreen.test.tsx`
- [X] T041 [US3] Compare the review with a played round in `tests/e2e/review.spec.ts`

**Checkpoint**: All three stories work.

---

## Phase 6: Polish and Launch Checks

- [X] T042 [P] Run axe on every screen, dialog and open suggestion list in `tests/e2e/accessibility.spec.ts`
- [X] T043 [P] Play with only the keyboard, at phone size and at 320 pixels wide in `tests/e2e/devices.spec.ts`
- [X] T044 [P] Check in `tests/e2e/no-spoilers.spec.ts` that visible text, descriptions, image names and the title never show the correct team before an answer
- [X] T045 [P] Create `content/rights-decision.json` as pending and `scripts/check-launch.ts`, which fails while the decision is pending or any placeholder image remains
- [X] T046 [P] Write `README.md` with setup, commands, and how to change point values, add a hint type and remove a logo
- [ ] T047 Run every scenario in quickstart.md, and finish scenarios 4 and 5 in `specs/002-logo-catalog/quickstart.md`, do a manual keyboard and screen reader check, and record the results in `specs/001-letter-logo-quiz/checklists/validation.md`. Done except for listening with a real screen reader, which needs a person.

---

## Needs the Project Owner

These do not block building, but they do block a public launch.

- [X] T048 Approve where the real logo images come from, then replace the placeholders in `public/logos/` and check that every image matches its team and the single-letter rule (SC-003).
- [X] T049 Record the decision on look-alike logos in `specs/001-letter-logo-quiz/logo-inventory.md`. Decided 2026-12-30: look-alikes stay, and no logo is removed for looking like another.
- [ ] T050 Record the rights decision in `content/rights-decision.json`
- [ ] T051 Try the quiz with test players against SC-001 and SC-002, and record the results in `specs/001-letter-logo-quiz/checklists/validation.md`
- [ ] T052 Ask someone other than the owner to spot check 20 logos: each image must match its team, letter and description (SC-006 in the logo catalog spec). Record the results in `specs/002-logo-catalog/checklists/validation.md`. Moved from T050 in the catalog's task list.

---

## Dependencies

- **Setup → Foundational → User Story 1.** Each phase needs the one before it.
- **User Story 2 and User Story 3** both build on User Story 1. They do not need each other, but T040 and T041 cover hinted logos, so finish User Story 2 first or add those cases later.
- **Polish** follows all three stories. T045 and T046 can start after Setup.
- T010 needs T009. T011 needs T010. T012 needs T009 to T011.
- T018 needs T008 and T013. T019 needs T018. T024 needs T017. T026 needs T018 and T024. T028 needs T019 and T025 to T027.
- T049 is done. T051 needs T048, so test players only see real logos. T052 can be done now.

## Parallel Examples

- **Setup**: none, because these tasks change the same settings files
- **Foundational**: T009, T013, T014 and T015, once T008 is done
- **User Story 1**: T016 and T017; then T020 to T023; T024, T025 and T027
- **User Story 2**: T035 to T037, once T033 and T034 are done
- **Polish**: T042 to T046

## Implementation Strategy

1. Finish Setup, Foundational and User Story 1, then stop and play it. This is a complete quiz without hints.
2. Add User Story 2, then User Story 3, checking each before moving on.
3. Finish the polish tasks. The owner's tasks can happen at any point before launch.

Run `npm run check` before merging each phase.
