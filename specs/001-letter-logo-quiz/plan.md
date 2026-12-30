# Implementation Plan: Single-Letter Team Logo Quiz

**Branch**: `001-letter-logo-quiz` | **Date**: 2026-12-29 | **Spec**: [spec.md](./spec.md)

## Summary

A browser quiz that shows 108 single-letter team logos in A to Z order, mixed across eight leagues.
Players pick a team from an autocomplete box, pass, or buy a league hint, and a running score follows each move.

It is a static single-page app built with React and Vite, with shadcn/ui components, Tailwind CSS
styling and no server. The game rules are plain
TypeScript functions, separate from the React screens, so they can be tested alone. The logo catalog
ships with the site as JSON. An unfinished round is kept in the browser's local storage.

## Technical Context

**Language/Version**: TypeScript 7.1 (strict), Node.js 22.22.2 or later in the 22 line for development

**Primary Dependencies**: React 19.3, React DOM 19.3, Vite 8.4, @vitejs/plugin-react 6.4, Tailwind CSS 4.3 with @tailwindcss/vite, shadcn/ui components built on Base UI (@base-ui/react 1.10)

**Storage**: Browser `localStorage` for one unfinished round. Catalog data is static JSON. No database.

**Testing**: Vitest 5.1 with jsdom and Testing Library for rules and screens; Playwright 1.66 with axe for full rounds, phone size, keyboard use and accessibility

**Target Platform**: Current Chrome, Edge, Firefox and Safari on phones and desktops

**Project Type**: Static single-page web app

**Performance Goals**: Answer result shown within 1 second (SC-004); first question reachable within 15 seconds of the start page appearing (SC-001)

**Constraints**: No accounts, no personal information, no server; WCAG 2.2 AA; no public launch before a recorded rights decision

**Scale/Scope**: 108 logos, 80 teams with logos, 191 teams in the autocomplete list, 3 screens

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design.*

| Principle | How the plan meets it | Before research | After design |
|---|---|---|---|
| I. Accurate Logos | Catalog entries require team, league, letter, source and check date. A validation test enforces this and one correct team per logo. | Pass | Pass |
| II. Rights Before Launch | `npm run check:launch` fails until the owner records a rights decision. A logo is removed by deleting its catalog entry and image. The site shows a non-affiliation notice. | Pass | Pass |
| III. Playable by Everyone | Accessible shadcn/ui controls sized for touch, managed focus, live result announcements, results in words as well as color, and image descriptions that never name the team. Automated axe checks plus a manual check. | Pass | Pass |
| IV. Tested Game Rules | Order, team search, answer checking, scoring, hints, resume and the catalog all have Vitest tests. `npm run check` must pass before merging. | Pass | Pass |
| V. Keep It Simple | No router, state library or server. Only the shadcn/ui components the screens use are added. Each dependency and the one stored data type are justified below. | Pass | Pass |

### Justified additions (Principle V)

| Addition | Reason |
|---|---|
| React, React DOM, Vite, @vitejs/plugin-react | Chosen by the project owner |
| Tailwind CSS, @tailwindcss/vite | Chosen by the project owner for styling |
| shadcn/ui components | Chosen by the project owner as the component library. Their code is copied into `src/components/ui/`, so the project owns it. |
| Packages the shadcn/ui components need: @base-ui/react, class-variance-authority, cn, lucide-react, tw-animate-css | Behavior, style variants, class name merging, icons and animation used by the copied components. Any the chosen components do not use are left out. |
| TypeScript and type packages | Catches mistakes in catalog data and scoring before the game runs |
| Vitest, jsdom, Testing Library, jest-dom, user-event | Principle IV requires automated tests; Vitest reuses the Vite setup |
| Playwright, @axe-core/playwright | Tests real browsers, phone size, keyboard play and accessibility (SC-005, Principle III) |
| Stored data: one unfinished round | Rounds are 108 logos long, and FR-027 requires resuming. It stays on the device and is deleted when the round ends. |

## Project Structure

### Documentation (this feature)

```text
specs/001-letter-logo-quiz/
├── spec.md
├── logo-inventory.md
├── logo-inventory.csv
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── catalog-format.md
│   └── ui-contract.md
└── tasks.md              # Created later by /speckit-tasks
```

### Source Code (repository root)

```text
index.html
package.json
components.json           # shadcn/ui settings
vite.config.ts
playwright.config.ts
tsconfig.json
.nvmrc
content/
└── rights-decision.json  # Launch gate, starts as "pending"
public/
└── logos/                # Images with neutral file names
scripts/
├── make-placeholders.ts  # Letters to use until real logos are approved
└── check-launch.ts       # Fails until rights are recorded and placeholders are gone
src/
├── main.tsx
├── App.tsx               # Chooses the screen from the round state
├── index.css             # Tailwind import and theme colors
├── lib/
│   └── utils.ts          # Class name helper used by shadcn/ui
├── data/
│   ├── teams.json        # All 191 teams and their short names
│   └── logos.json        # The 108 quiz logos
├── game/                 # Plain functions, no React
│   ├── types.ts
│   ├── rules.ts          # Point values and hint types
│   ├── order.ts
│   ├── search.ts         # Finds teams for the autocomplete box
│   ├── round.ts          # Moves and score
│   └── storage.ts        # Save, load and delete the unfinished round
└── components/
    ├── ui/               # shadcn/ui: button, combobox, input, input-group, textarea, label, card, badge, alert-dialog
    ├── StartScreen.tsx
    ├── TeamPicker.tsx    # Autocomplete box
    ├── QuestionScreen.tsx
    ├── ReviewScreen.tsx
    └── Notice.tsx
tests/
├── unit/                 # Game rules and catalog
├── components/           # Screens
└── e2e/                  # Full rounds, resume, accessibility
```

**Structure Decision**: One project at the repository root. Game rules sit in `src/game/` with no React
imports, so scoring and hints can change without touching the screens (FR-025).

## Risks and Open Items

- **Logo images**: none exist in the project yet. The owner must approve where they come from. Development uses generated placeholder letters until then.
- **Rights decision**: blocks public launch, not development.
- **Autocomplete makes the quiz easier**: typing a city lists all its teams. The list is the same for every logo, and players must type 2 characters, so it helps with spelling more than with answers.
- **shadcn/ui defaults**: the standard button and input sizes may be under the 44 pixel touch target, and theme colors may not all meet AA contrast. Both must be checked and adjusted.
- **Hosting**: not chosen. Any static host works, so this can wait until launch.
- **Answers are visible in the site's code**: with no server, a determined player can find them. This is accepted because there are no leaderboards or prizes.

## Complexity Tracking

No constitution violations.
