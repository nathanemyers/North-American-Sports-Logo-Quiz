# Implementation Plan: Logo Catalog

**Branch**: `002-logo-catalog` | **Date**: 2026-12-29 | **Spec**: [spec.md](./spec.md)

## Summary

A private review page that the project owner runs on their own computer with `npm run catalog`. It lists
every logo with what it still needs, makes added images the same size with a transparent background, and records each
decision. Saving writes files in the project. The quiz keeps reading `src/data/logos.json`, which is now
written from the catalog records.

## Technical Context

**Language/Version**: TypeScript 7.1 (strict), Node.js 22.22.2 or later in the 22 line

**Primary Dependencies**: Already in the project: React 19.3, Vite 8.4, Tailwind CSS 4.3, shadcn/ui. New, for development only: sharp 0.35 for images

**Storage**: Files in the project. `catalog/logos.json` holds the records, and image files sit beside them and in `public/logos/`, all kept in git

**Testing**: Vitest for rules, images and the local service; Playwright with axe for the review page

**Target Platform**: The owner's computer, in a current desktop browser

**Project Type**: Owner-only tool beside the existing web app

**Performance Goals**: An added image is normalized and shown within 3 seconds, so a logo can be confirmed in under 1 minute (SC-002)

**Constraints**: Reachable only from the owner's computer; never part of the public build; works offline; finished work survives closing the page at any point

**Scale/Scope**: One user, 98 records to start, 191 teams, one page with four views

## Constitution Check

| Principle | How the plan meets it | Before design | After design |
|---|---|---|---|
| I. Accurate Logos | A logo is ready only after the owner confirms its image against its entry. Any change cancels that. Undecided look-alikes are never ready. | Pass | Pass |
| II. Rights Before Launch | The public site cannot launch until the rights decision is recorded. The owner has chosen to keep logo images in the public repository before then. The launch check fails while any logo is not ready. A logo is removed on the page without changing the game. | Pass | Pass |
| III. Playable by Everyone | The review page uses labeled, keyboard-friendly controls and has axe tests. Descriptions are checked for team names. | Pass | Pass |
| IV. Tested Game Rules | Status changes, readiness, validation and normalizing have automated tests. The existing catalog test still guards the quiz data. | Pass | Pass |
| V. Keep It Simple | Reuses the project's tools. No database, accounts or server framework. One new package. | Pass | Pass |

### New Dependencies and Stored Data

| Item | Why it is needed |
|---|---|
| sharp (development only) | Reads the usual image formats, resizes them and writes transparent files. Doing this by hand would be far more code. |
| `catalog/logos.json` | One place for statuses, decisions and confirmations, which the quiz does not need. It takes over from the inventory CSV. |
| `catalog/originals/` | FR-022 requires the original of each image to be kept. |

## Project Structure

### Documentation (this feature)

```text
specs/002-logo-catalog/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── review-page.md
│   └── local-service.md
└── tasks.md              # Created later by /speckit-tasks
```

### Source Code (repository root)

```text
vite.catalog.config.ts    # Runs the review page; the public build never uses it
catalog/
├── index.html
├── main.tsx
├── logos.json            # The records, kept in git
├── originals/            # Images as added
├── rules/                # Plain functions, no React or file access
│   ├── types.ts
│   ├── status.ts         # Status changes and confirming
│   ├── pairs.ts          # Marking and deciding look-alikes
│   ├── confirmation.ts   # Fingerprint of what the owner confirmed
│   ├── readiness.ts      # What each logo still needs
│   ├── validate.ts       # Missing details, repeats and team names in descriptions
│   └── publish.ts        # Turns records into the quiz's logos.json
├── server/
│   ├── http.ts           # Requests from the page, and refusing other sites
│   ├── service.ts        # Reads and changes the catalog
│   ├── files.ts          # Safe reading and writing
│   └── normalize.ts      # Background removal, resizing and centering
└── components/           # List, review, new logo and look-alike views
public/logos/             # Same-size images
scripts/
├── import-inventory.ts   # Used once, to create catalog/logos.json
├── make-placeholders.ts  # Changed to write same-size placeholders in the final format
└── check-launch.ts       # Shared with the quiz spec (T045)
src/                      # The quiz. Only data/logos.json changes
tests/
├── unit/catalog/
├── components/catalog/
└── e2e/catalog/
```

**Structure Decision**: The tool sits in `catalog/`, outside `src/`, so nothing in it can reach the public
build by accident. It imports the team list, shared types and shadcn/ui components from `src/`. The quiz
never imports from `catalog/`.

## Effects on the Quiz Spec

These need small edits to `specs/001-letter-logo-quiz/` during the build:

- `contracts/catalog-format.md`: logos are compared with `catalog/logos.json`, not the inventory CSV, and images end in `.webp`.
- `logo-inventory.md` and `.csv`: marked as the record of the first review, no longer updated.
- T045 (launch check): also fails while any logo is not ready.
- T048 and T049: done on the review page.

## Risks and Open Items

- **Automatic background removal will not always work.** Photos, gradients and soft shadows need another version of the image. It works on drawn test shapes but has not been tried on real logos.
- **Official sources lack many alternate and cap logos.** Other sources are allowed for those.
- **Sources are not checked automatically.** The page records the address of each image, and the owner judges it.
