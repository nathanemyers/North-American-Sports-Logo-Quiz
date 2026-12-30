# Quickstart: Logo Catalog

```bash
npm install
```

```bash
npm run catalog
```

`npm run check` runs every test, and `npm run check:launch` lists logos that are not ready.

## Check that it works

| # | Do this | Expect | Covers |
|---|---|---|---|
| 1 | Open the page | Totals by league and overall, and the 3 logos rejected in the first review | FR-006, FR-016 |
| 2 | Add an image to a logo | It is square, centered, transparent, and needs confirmation | FR-009, FR-020 to FR-022 |
| 3 | Add a JPEG with a white background and white inside the letter | The background becomes transparent, and the white inside stays | FR-021 |
| 4 | Confirm the logo, then open the quiz locally | The logo is ready, and the quiz shows it | FR-010 |
| 5 | Compare the phone and desktop previews, and look at the image's file name | Both match the quiz, and the name says nothing about the team | FR-012, FR-013 |
| 6 | Change its description | It needs confirmation again | FR-011 |
| 7 | Enter a description with the team's nickname | It is refused with the reason | FR-008, SC-004 |
| 8 | Add a logo with a missing detail or a source already used | Nothing is saved, and the problem is explained | FR-005 |
| 9 | Record, approve and reject new logos | Only the approved one reaches the quiz data | FR-002, FR-003 |
| 10 | Mark two logos with the same letter as look-alikes, then decide | The quiz data follows the decision | FR-010 |
| 11 | Remove a logo, then restore it | Its history is kept, and it returns as a candidate | FR-004, FR-015 |
| 12 | Close the page partway and reopen it | Finished work is still there | FR-018 |
| 13 | Run `npm run build` | The output has no catalog page, records or originals | FR-017 |
| 14 | Run `npm run check:launch` | It fails and lists the logos that are not ready, or says that the rights decision is missing | FR-014 |
| 15 | Mark a logo that is due for a check as still current | Only its date checked changes | FR-015, FR-016 |
| 16 | Change a team's nickname to a word in its logo's description | The description is listed for correction, and the logo needs confirming again | FR-008, FR-011 |
