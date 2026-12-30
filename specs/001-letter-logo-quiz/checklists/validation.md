# Validation: Single-Letter Team Logo Quiz

**Run on**: 2026-12-30, with 108 logos and 191 teams. One duplicate logo was then
removed, and every test was run again with 107.

Scenarios are from [quickstart.md](../quickstart.md). The browser tests run on the built site in
Chromium, Firefox, WebKit (the engine in Safari) and at phone size.

| # | Result | Checked by |
|---|---|---|
| 1 | Pass | `QuestionScreen.test.tsx`, `round.spec.ts` |
| 2 | Pass | `order.test.ts`, `round.spec.ts` (all 108 logos in every browser) |
| 3 | Pass | `round.test.ts`, `QuestionScreen.test.tsx`, `round.spec.ts` |
| 4 | Pass | `round.test.ts`, `QuestionScreen.test.tsx`, `round.spec.ts` |
| 5 | Pass | `round.test.ts`, `QuestionScreen.test.tsx` |
| 6 | Pass | `hints.test.ts`, `hints.spec.ts` |
| 7 | Pass | `hints.test.ts`, `hints.test.tsx` |
| 8 | Pass | `TeamPicker.test.tsx` |
| 9 | Pass | `hints.test.tsx`, `no-spoilers.spec.ts` |
| 10 | Pass | `storage.test.ts`, `round.spec.ts`, `hints.spec.ts` |
| 11 | Pass | `round.spec.ts` |
| 12 | Pass | `devices.spec.ts` (real key presses, and 320 pixels wide), all tests at phone size |
| 13 | Pass | `no-spoilers.spec.ts` (every logo) |
| 14 | Pass | `npm run check:launch` fails only because the rights decision is pending |

## Accessibility

Every screen, dialog and suggestion list passes the automated WCAG 2.2 AA check, and every control is at
least 44 by 44 pixels (`accessibility.spec.ts`).

- **One exception:** while the suggestions are open, the combobox hides the rest of the page from screen
  readers, so the check for hidden but focusable controls is off in that state. A test proves that moving
  on with Tab closes the list and shows the controls again.
- **Not done:** nobody has listened to the quiz with a real screen reader. The tests only check that the
  right text is announced. This is the open part of T047.

## Needs people

- **SC-001 and SC-002** (T051): not tried with test players.
- **Real phones**: phone size was tested in a desktop browser, so the on-screen keyboard has not been seen.
