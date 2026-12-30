# Tasks: Logo Catalog

**Input**: Design documents from `specs/002-logo-catalog/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: Included, because constitution principle IV requires them for the catalog. They can be written before or alongside the code they cover.

## Format

`- [ ] [ID] [P?] [Story?] Description`

- **[P]**: Can run at the same time as other [P] tasks in the same group (different files, no unfinished dependency)
- **[US1]** to **[US4]**: The user story the task belongs to

## Phase 1: Setup

**Purpose**: An empty review page that is safe to run

- [X] T001 Add sharp 0.35 as a development package in `package.json`, and confirm it can read an SVG and write a transparent WebP on this computer
- [X] T002 Create the empty review page in `catalog/index.html` and `catalog/main.tsx`, with `vite.catalog.config.ts` listening only on this computer. Add the `catalog` command to `package.json` and `catalog` to `tsconfig.json`.
- [X] T003 Set up the catalog's browser tests in `playwright.config.ts` and `tests/e2e/catalog/`. They run on a temporary copy of the catalog files, so tests never touch the real records or images.

**Checkpoint**: `npm run catalog` opens an empty page, and `npm run build` contains nothing from it.

---

## Phase 2: Foundational

**Purpose**: Records, rules and safe saving. No story can start before this is done.

- [X] T004 Define the record, decision, image, confirmation and pair types in `catalog/rules/types.ts`, following data-model.md
- [X] T005 [P] Write reading and safe saving (temporary file, then rename) in `catalog/server/files.ts`, refusing any path outside the catalog's folders and `src/data/`
- [X] T006 [P] Write the checks for new and changed records in `catalog/rules/validate.ts`, following data-model.md for `Logo.id`, `Logo.teamId`, `Logo.letter`, `Logo.type`, `Logo.description`, `Logo.source` and `Logo.checkedOn`. Move the team name check out of `tests/unit/catalog.test.ts` so the page and the tests share it.
- [X] T007 [P] Write the allowed status changes and their history in `catalog/rules/status.ts`, following data-model.md for `Logo.status`, `Logo.decisions`, `Decision.action`, `Decision.date` and `Decision.reason`
- [X] T008 [P] Write what each logo needs, and the totals by league, in `catalog/rules/readiness.ts`, following "What a logo needs" in data-model.md
- [X] T009 [P] Write the quiz's logo list from approved records in `catalog/rules/publish.ts`, keeping the format of `src/data/logos.json`
- [X] T010 Create `catalog/logos.json` and `catalog/pairs.json` from the inventory with `scripts/import-inventory.ts`, following "Starting data" and the starting pairs in data-model.md. Keep the 95 present ids, and refuse to run if the records already exist.
- [X] T011 Change `scripts/make-placeholders.ts` to write same-size `.webp` placeholders, still never replacing an image. Replace the present `.svg` placeholders.
- [X] T012 Update `tests/unit/catalog.test.ts` to compare the quiz's logos with `catalog/logos.json`, and update `specs/001-letter-logo-quiz/contracts/catalog-format.md` to match. Mark `logo-inventory.md` there as the record of the first review.
- [X] T013 [P] Test every allowed and refused status change, required reasons, and history that is never lost in `tests/unit/catalog/status.test.ts`
- [X] T014 [P] Test missing details, unknown teams, repeated sources and team names in descriptions (SC-004) in `tests/unit/catalog/validate.test.ts`
- [X] T015 [P] Test each need, their order, the 12-month check and the totals in `tests/unit/catalog/readiness.test.ts`
- [X] T016 [P] Test that the 98 inventory entries become 95 approved and 3 rejected records with nothing changed (FR-006), and that the quiz gets exactly the approved ones (SC-007), in `tests/unit/catalog/publish.test.ts`
- [X] T017 Write the local service in `catalog/server/service.ts` with `GET /api/catalog` and the rules in contracts/local-service.md: refuse other sites, check everything again, and save nothing when refused
- [X] T018 Test the service's refusals, and that a failed save leaves the old file intact, in `tests/unit/catalog/service.test.ts`

**Checkpoint**: The service returns 95 approved and 3 rejected logos, and the quiz data is unchanged apart from image names.

---

## Phase 3: User Story 1 - Give an approved logo its real image (Priority: P1) 🎯 MVP

**Goal**: Add an image, see it normalized, and confirm it.

**Independent Test**: Add an image to one approved logo, confirm it, and check that it counts as ready and that the quiz data points to that image.

### Images

- [X] T019 [US1] Write making backgrounds transparent, trimming, resizing and centering in `catalog/server/normalize.ts`, following "Image size and format" and "Transparency and fitting" in research.md and data-model.md for `Image.fingerprint` and `Image.small`
- [X] T020 [US1] Test normalizing in `tests/unit/catalog/normalize.test.ts` with shapes drawn in the test, not real logos: exact size and margin, wide and tall shapes, solid backgrounds made transparent, white inside letters kept, no colored outline left, existing transparency unchanged, uneven backgrounds refused, small originals marked, and the same result each time
- [X] T021 [US1] Add the image requests to `catalog/server/service.ts`: add, replace and discard, following data-model.md for `Logo.image`, `Image.original` and `Image.from`. Follow the file type, size and SVG rules in contracts/local-service.md.
- [X] T022 [US1] Add confirming to `catalog/rules/status.ts` and `catalog/server/service.ts`, following data-model.md for `Logo.confirmation`, `Confirmation.date` and `Confirmation.of`. Add correcting a logo's details.
- [X] T023 [P] [US1] Test in `tests/unit/catalog/images.test.ts` that changing the image, team, letter or description voids a confirmation, that an outdated page cannot confirm, that wrong file types are refused, and that the original is kept unchanged

### Page

- [X] T024 [P] [US1] Build the list with totals, filters and team search in `catalog/components/LogoList.tsx`
- [X] T025 [P] [US1] Build adding an image, its address, the result beside the original on a checkered pattern, and **Reject image** in `catalog/components/ImageEditor.tsx`
- [X] T026 [US1] Build the review view in `catalog/components/LogoReview.tsx`: phone and desktop previews, details, history, editing, the small image warning and **Confirm** with its list of checks
- [X] T027 [US1] Connect the views in `catalog/main.tsx`, opening the next logo in the current filter after confirming, with focus movement and screen reader announcements
- [X] T028 [P] [US1] Test the image editor and review view, including refused changes, in `tests/components/catalog/LogoReview.test.tsx`
- [X] T029 [US1] Test adding, correcting and confirming an image, then closing and reopening the page, in `tests/e2e/catalog/images.spec.ts`

**Checkpoint**: Real images can be added and confirmed. This is the MVP.

---

## Phase 4: User Story 2 - Add and decide on a new logo (Priority: P2)

**Goal**: Record candidates, then approve or reject them.

**Independent Test**: Approve one new candidate and reject another. Only the first joins the quiz data, and the second keeps its reason.

- [X] T030 [US2] Add recording a candidate and all decisions to `catalog/server/service.ts`. When the source belongs to a rejected or removed logo, return that record and its reason. Removing deletes the finished image but keeps the original, so make the image again when a restored logo is approved.
- [X] T031 [P] [US2] Build the new logo form with problems beside their fields, and the link to restore an earlier logo, in `catalog/components/NewLogo.tsx`
- [X] T032 [US2] Add **Approve**, **Reject**, **Remove** and **Restore**, asking for a reason where one is required, to `catalog/components/LogoReview.tsx`
- [X] T033 [P] [US2] Test the form and decision buttons in `tests/components/catalog/NewLogo.test.tsx`
- [X] T034 [US2] Test recording, approving, rejecting, and trying a rejected logo again in `tests/e2e/catalog/new-logo.spec.ts`

**Checkpoint**: The catalog can grow without editing files by hand.

---

## Phase 5: User Story 3 - Settle look-alike logos (Priority: P3)

**Goal**: Compare similar logos and decide which stay.

**Independent Test**: Keep one logo of a pair, and check that only that one stays in the quiz data.

- [X] T035 [US3] Write marking and deciding pairs in `catalog/rules/status.ts` and `catalog/server/service.ts`, following data-model.md for `Pair.logoIds`, `Pair.decision`, `Pair.date` and `Pair.reason`
- [X] T036 [P] [US3] Build the side-by-side view and its three decisions in `catalog/components/LookAlikes.tsx`
- [X] T037 [US3] Add marking another logo with the same letter as a look-alike to `catalog/components/LogoReview.tsx`
- [X] T038 [P] [US3] Test each decision, repeated pairs, different letters, and that undecided pairs are never ready in `tests/unit/catalog/pairs.test.ts`
- [X] T039 [US3] Test marking and deciding a pair in `tests/e2e/catalog/look-alikes.spec.ts`

**Checkpoint**: Every logo that is ready has one clear answer.

---

## Phase 6: User Story 4 - Keep the catalog current (Priority: P4)

**Goal**: Recheck logos and follow team changes.

**Independent Test**: Mark one logo as still current, replace another's image and remove a third. The records and quiz data show all three.

- [X] T040 [US4] Add the due-for-a-check filter to `catalog/components/LogoList.tsx` and **Still current** to `catalog/components/LogoReview.tsx`, changing only the date checked
- [X] T041 [US4] Add changing a team's names to `catalog/server/service.ts` and `catalog/components/Teams.tsx`. List descriptions that now give the team away, and void that team's confirmations.
- [X] T042 [US4] Test rechecking, replacing, removing, restoring and renaming a team in `tests/e2e/catalog/upkeep.spec.ts`

**Checkpoint**: All four stories work.

---

## Phase 7: Polish and Launch Checks

- [X] T043 [P] Make `scripts/check-launch.ts` fail and list every logo that is not ready. Create the script if the quiz's T045 has not been done yet, and otherwise extend it.
- [X] T044 [P] Test in `tests/unit/catalog/public-build.test.ts` that the built site contains no review page, records or originals
- [X] T045 [P] Run axe on every view and complete a review with only the keyboard in `tests/e2e/catalog/accessibility.spec.ts`
- [X] T046 Describe the review page and how to add, confirm and remove a logo in `README.md`
- [X] T047 Run every scenario in quickstart.md, time adding and confirming a logo against SC-002 and SC-003, and record the results in `specs/002-logo-catalog/checklists/validation.md`

---

## Needs the Project Owner

These use the finished page and do not block building it.

- [X] T048 Add and confirm images for the approved logos on the review page, and remove those with no usable image, so every approved logo in `catalog/logos.json` has a real image. This completes T048 in the quiz's task list.
- [X] T049 Record the starting look-alike pairs in `catalog/pairs.json`. Decided 2026-12-30: keep both logos of each pair. This completes T049 in the quiz's task list.
- T050 **Moved, not done.** The spot check of 20 logos by someone else (SC-006) is now T052 in the quiz's task list, because the catalog was closed on 2026-12-30.

---

## Dependencies

- **Setup → Foundational → User Story 1.** Each phase needs the one before it.
- **User Stories 2 and 3** build on the review view from User Story 1 and do not need each other. In User Story 3, "keep one" and "keep neither" use the removal rule from T007.
- **User Story 4** needs T032 for removing and restoring.
- T005 to T009 need T004. T010 needs T005 to T007. T011 needs T001 and T010. T012 needs T009 to T011. T016 needs T009 and T010. T017 needs T005 to T010.
- T020 needs T019. T021 needs T017 and T019. T022 needs T021. T023 needs T022. T026 needs T025. T027 needs T024 and T026.
- T043 needs T008. T044 needs T002 and T011. T045 needs all four stories.
- T048 and T049 are done. T050 moved to the quiz's T052.
- The quiz screens are not needed. Until the quiz's T026 is built, the previews on the review page show how a logo will look.

## Requirement Coverage

| Requirements | Tasks |
|---|---|
| FR-001 to FR-006 (records) | T004 to T010, T013, T014, T016, T030 |
| FR-007, FR-008 (logo rules) | T006, T014, T026 |
| FR-009, FR-020 to FR-022 (images) | T011, T019 to T021, T025 |
| FR-010, FR-011 (readiness) | T008, T015, T022, T023, T035, T038 |
| FR-012, FR-013 (what players see) | T021, T026 |
| FR-014, FR-017 (launch and privacy) | T002, T017, T043, T044 |
| FR-015, FR-016, FR-018 (owner's work) | T024 to T027, T032, T040, T041 |
| FR-019 (game unchanged) | T009, T012 |
| SC-001 | T043, T048 |
| SC-002, SC-003 | T047 |
| SC-004 | T014 |
| SC-005 | T013, T038 |
| SC-006 | T050, moved to the quiz's T052 |
| SC-007 | T016 |
| SC-008 | T020 |

## Parallel Examples

- **Foundational**: T005 to T009 once T004 is done, then T013 to T015
- **User Story 1**: T024 and T025 once T021 is done
- **User Story 2**: T031 alongside T030
- **User Story 3**: T036 and T038 once T035 is done
- **Polish**: T043 to T045

## Implementation Strategy

1. Finish Setup, Foundational and User Story 1, then stop and try it with a few real images. That tests background removal, the riskiest part of the plan.
2. User Stories 2, 3 and 4 can wait if you want to get back to the quiz.

Run `npm run check` before merging each phase.
