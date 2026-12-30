# Letter Logo Quiz

A web quiz about naming North American sports teams from their single-letter logos. The quiz itself is
not built yet. The logo catalog behind it is.

This project is not affiliated with or endorsed by any team or league. Logos belong to their owners.

## Set up

You need the Node version in `.nvmrc`.

```bash
npm install
```

The browser tests also need their browsers once:

```bash
npx playwright install
```

## Commands

| Command | Does |
|---|---|
| `npm run dev` | Opens the quiz for development |
| `npm run catalog` | Opens the logo review page at `http://127.0.0.1:5180` |
| `npm run check` | Runs the type check and every test |
| `npm run check:launch` | Lists what still blocks a public launch |
| `npm run build` | Builds the public site into `dist/` |

## The logo catalog

The review page is only for the project owner. It runs on your own computer and is never part of the
public site. Each change is saved right away to `catalog/`, `public/logos/` and `src/data/`, so commit
those folders when you are done.

### Add a logo

1. Choose **Add a new logo**. Fill in the details and record it.
2. Choose **Approve**. It joins the quiz with a placeholder image.
3. Choose an image file, enter the web address it came from, and add it. An SVG, PNG, JPEG or WebP
   works. It is resized, and a plain background is made transparent.

The description is shown to players, so it cannot name the team or its city.

### Confirm a logo

Open the logo, compare the image with its details, and choose **Confirm logo**. The next one opens.
Changing the image, team, letter or description means confirming it again.

### Remove a logo

Open the logo, enter a reason under **Decisions**, and choose **Remove**. It leaves the quiz, but its
record stays. **Restore** makes it a candidate again.

### Keep it current

- Logos last checked more than 12 months ago are listed under **Needs: Due for a check**. If a team
  still uses one, open it and choose **Still current**.
- If a team moves or rebrands, change its names under **Teams**. Then correct any description listed
  there, and confirm the team's logos again.

## Before going public

`npm run check:launch` fails until every logo is ready and the project owner has recorded a decision
about the right to use the logos. To record it, edit `content/rights-decision.json`: set `decision` to
`approved`, add the date as `YYYY-MM-DD`, and say what it is based on in `notes`.

## Design documents

Specs, plans and task lists are in `specs/`. Where each logo image came from is in
`specs/002-logo-catalog/image-sources.md`.
