# Research: Logo Catalog

Package versions were checked on the npm registry on 2026-12-29.

## Review page

- **Decision**: A second Vite setup, started with `npm run catalog`, that serves the page and a small local service which reads and writes project files.
- **Rationale**: A web page cannot save into the project by itself. Vite, React and shadcn/ui are already here, so no new framework is needed. The normal build only includes the quiz's own page.
- **Safety**: It listens only on this computer. It refuses requests from other websites and any file path outside the catalog's folders. A test checks that the public build contains nothing from `catalog/`.
- **Alternatives considered**: A hidden page in the quiz, which could be published by mistake; a desktop app or hosted tool, which add far more than one user needs.

## Records

- **Decision**: `catalog/logos.json` holds everything about each logo. Each save also rewrites `src/data/logos.json` in its present format, with approved logos only.
- **Rationale**: Decisions and confirmations stay out of what players download, and the game does not change (FR-019). Text files show every change in git.
- **Safe saving**: Write to a temporary file, then rename it, so a crash cannot leave half a file.
- **Alternatives considered**: Adding columns to the CSV, which suits lists of decisions poorly; a database, which one person and 98 records do not need.

## Image size and format

- **Decision**: 1024 by 1024 pixels, with a 64 pixel margin on every side, saved as lossless WebP.
- **Rationale**: The quiz is expected to show logos at no more than about 320 pixels, and sharp phone screens use up to 3 times that (960). WebP supports transparency and is read by all current browsers. Lossless keeps flat colors and edges clean.
- **Consequence**: The logo fits inside 896 by 896 pixels. If the original logo is smaller than that on its longer side, the page warns the owner. SVG originals are drawn at full size, so they never trigger it.
- **Alternatives considered**: SVG, which many official sources will not offer and which can contain hidden text that names the team; PNG, which is usually larger.

## Transparency and fitting

- **Decision**: If an image is not already transparent around its edge, add an alpha channel and clear its background. Then trim the empty space, resize and center.
- **How the background is found**: Take the color along the image's edge, then clear matching pixels that connect to the edge. Soften the boundary so no colored outline is left.
- **Why only connected pixels**: White inside a letter stays, as FR-021 requires. This also means a closed hole, such as the one in an A, keeps its color. If that looks wrong, the owner adds a corrected image.
- **When it cannot work**: If the edge is not one plain color, nothing is changed and the owner is asked for another version.
- **Alternatives considered**: Clearing every matching pixel, which would erase white parts of logos; an AI background remover, which is heavier and less predictable on flat artwork.
- **Library**: [sharp](https://sharp.pixelplumbing.com/) 0.35.6, Apache-2.0, supports Node.js 20.9 and later.

## Images in git

- **Decision**: Keep originals and finished images in the repository, like any other project file.
- **Rationale**: The owner decided on 2026-12-29 that logos may be added to the public repository. This also backs them up and makes every copy of the project complete.
- **What still applies**: The site itself cannot launch until the rights decision is recorded. Each record keeps a fingerprint of its real image, so a placeholder or changed file never counts as ready.

## Image sources

- **Decision**: Require the web address the image came from. Prefer official sources and allow any other. SportsLogos.net was refused until the owner changed this on 2026-12-30.
- **Rationale**: No list says which sites are official for all 191 teams, so the page shows the address and the owner confirms it.
