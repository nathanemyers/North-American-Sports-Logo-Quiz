# Research: Single-Letter Team Logo Quiz

Versions were checked against the npm registry on 2026-12-29.

## App framework and build

- **Decision**: React 19.3 with Vite 8.4, built as a static site.
- **Rationale**: Chosen by the project owner. The game needs no server, so static files are enough.
- **Alternatives considered**: None, since the owner specified the stack.

## Language

- **Decision**: TypeScript in strict mode.
- **Rationale**: The catalog and scoring rules have many small fields where a typo would create a wrong answer key.
- **Alternatives considered**: JavaScript, which has one less dependency but finds these mistakes only when tests or players hit them.

## Node.js version

- **Decision**: Node.js 22, pinned in `.nvmrc`, at 22.22.2 or later.
- **Rationale**: 22.24.0 is already installed through nvm and meets every tool's stated requirement. jsdom has the strictest one.
- **Alternatives considered**: Node.js 24 or 26, which will be supported for longer. Moving later should only change `.nvmrc`.

## Round state

- **Decision**: React's built-in `useReducer`, calling plain functions in `src/game/`.
- **Rationale**: There is one round with a few moves. Plain functions are easy to test for every scoring combination.
- **Alternatives considered**: Redux or Zustand, which add a dependency without solving a problem this app has.

## Screens

- **Decision**: Show the start, question or review screen based on the round state. No router.
- **Rationale**: Players have no reason to link to a question, and a fixed address and page title cannot reveal an answer.
- **Alternatives considered**: React Router.

## Unfinished round

- **Decision**: One versioned JSON entry in `localStorage`, saved after every move and checked when loaded.
- **Rationale**: The data is small, stays on the device and survives closing the browser. If storage is blocked, the game still works without resume.
- **Alternatives considered**: `sessionStorage`, which is lost when the tab closes; IndexedDB, which is more complex than one small record needs.

## Guessing a team

- **Decision**: The shadcn/ui combobox, with a small search function over all 191 teams.
  1. Normalize: lowercase, remove accents and punctuation, collapse spaces.
  2. After 2 characters, match the full name starting from any word and continuing across words ("bay pack" finds Green Bay Packers), or the start of a short name.
  3. Show all matches in alphabetical order by full name, in a scrolling list.
  4. Picking a team fills the box. **Guess** submits it, and the team's id is compared with the logo's `teamId`.
- **Rationale**: The project owner chose an autocomplete input. Comparing ids leaves no doubt about spelling or shared nicknames, so no typo matching is needed. A separate submit step stops an accidental pick from costing 3 points.
- **Fairness**: The list includes teams without a quiz logo and never changes with the logo or hint, so it cannot narrow down the answer.
- **Alternatives considered**: Free typing with typo matching, which was the earlier design; listing only the 75 teams with logos, which would give away which teams are in the quiz.
- **Source**: [Combobox](https://ui.shadcn.com/docs/components/combobox)

## Styling

- **Decision**: Tailwind CSS 4.3 through its Vite plugin, with theme colors defined as CSS variables in `src/index.css`.
- **Rationale**: Chosen by the project owner. shadcn/ui is also built on it.
- **Alternatives considered**: None, since the owner specified it.

## Component library

- **Decision**: shadcn/ui on Base UI, adding only button, combobox (which also adds input, input group and textarea), label, card, badge and alert dialog.
- **Rationale**: shadcn/ui was chosen by the project owner. Base UI is the base its current documentation shows by default. The alert dialog handles focus for "End round" and "Start new round" confirmations.
- **How it works**: The shadcn command copies component code into `src/components/ui/`. The project then owns and maintains that code, and updates are not automatic.
- **Setup note**: shadcn/ui's guide for existing Vite projects uses an `@/` import shortcut with TypeScript's `baseUrl` setting. This project uses `paths` alone, which passes the type check and build in TypeScript 7.1, so `baseUrl` is not needed.
- **Changes from the default setup**: `shadcn eject` copied the shared styles into `src/index.css`, so the `shadcn` package is not a dependency. The Geist font was removed in favor of system fonts. Class names are merged by shadcn's own `cn` package, which replaces clsx and tailwind-merge.
- **Alternatives considered**: shadcn/ui on Radix UI, which is also supported.
- **Sources**: [Vite setup](https://ui.shadcn.com/docs/installation/vite), [alert dialog](https://ui.shadcn.com/docs/components/alert-dialog)

## Tests

- **Decision**: Vitest and Testing Library for rules and screens. Playwright with axe for full rounds.
- **Rationale**: Vitest shares the Vite configuration. Playwright covers real browsers, phone size and keyboard-only play.
- **Limits**: axe finds only some accessibility problems, so a manual keyboard and screen reader check is also required.
- **Alternatives considered**: Jest, which needs separate setup; Cypress, which would do the same job as Playwright.

## Logo images

- **Decision**: Store images in the project under neutral names such as `l-7f3a.svg`. Use generated placeholder letters until the owner approves a source.
- **Rationale**: FR-003 forbids names that reveal the team. Loading images from another site would be unreliable and would show players' visits to that site.
- **Alternatives considered**: Linking directly to SportsLogos.net images.
