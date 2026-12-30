# Quickstart: Validate the Quiz

These commands will work once the project has been implemented.

## Setup

Requires Node.js 22.22.2 or later in the 22 line.

```bash
nvm use
npm install
npx playwright install
```

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Run the site locally |
| `npm test` | Rules, catalog and screen tests |
| `npm run test:e2e` | Full rounds in real browsers |
| `npm run check` | Type check, all tests and a build. Must pass before merging. |
| `npm run check:launch` | Fails until the rights decision is recorded |

## Scenarios

| # | Do this | Expect | Covers |
|---|---|---|---|
| 1 | Start a round | First logo, "1 of 107", score 0 | FR-002, FR-007 |
| 2 | Play every logo | Letters run A to Z, logos within a letter are not sorted by league, each logo appears once | FR-004, FR-010 |
| 3 | Guess correctly | +5, team and league shown | FR-006, FR-022 |
| 4 | Guess wrong | -3, correct team shown | FR-022 |
| 5 | Pass | No change, correct team shown | FR-021 |
| 6 | Buy the hint, then guess correctly | -3, then +5 | FR-022, FR-024 |
| 7 | Buy the hint with a score of 0 | Score is -3 | FR-022 |
| 8 | Type "pack", then pick the Packers | The box is filled, but nothing is submitted until Guess | FR-005, FR-020 |
| 9 | Type "chicago" on several logos, with and without a hint | The same full list of Chicago teams each time, without leagues | FR-018, FR-019 |
| 10 | Reload after a hint, and again after a guess | Same logo, score, hint and result | FR-027 |
| 11 | End early, then reload | Review first, then no round to resume | FR-026, FR-028 |
| 12 | Play using only the keyboard, then at phone size | Everything works | SC-005 |
| 13 | Inspect the page before answering | Nothing shows which team is correct in text, descriptions, image names or title | FR-003, SC-006 |
| 14 | Run `npm run check:launch` with the decision pending | It fails and says why | FR-016 |

Before launch, also do a manual keyboard and screen reader check.

Rules for each move are in [data-model.md](./data-model.md). Screen details are in
[contracts/ui-contract.md](./contracts/ui-contract.md).
