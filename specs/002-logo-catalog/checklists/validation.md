# Validation: Logo Catalog

**Run on**: 2026-12-30, with 108 approved and 3 rejected logos

Scenarios are from [quickstart.md](../quickstart.md). The automated tests carry them out on a copy of
the catalog, using drawn shapes in place of real logos.

| # | Result | Checked by |
|---|---|---|
| 1 | Pass | The real page, `service.test.ts`, `publish.test.ts` |
| 2 | Pass | `normalize.test.ts`, `images.spec.ts` |
| 3 | Pass | `normalize.test.ts`, `images.spec.ts` |
| 4 | Partly | The logo becomes ready and its image is in the built site. The quiz screens do not exist yet, so nobody has seen it in the quiz. |
| 5 | Partly | Previews are 240 and 320 pixels and file names are random ids. They cannot be compared with the quiz until its screens exist. |
| 6 | Pass | `images.test.ts` |
| 7 | Pass | `images.spec.ts`, `validate.test.ts` |
| 8 | Pass | `decisions.test.ts`, `new-logo.spec.ts` |
| 9 | Pass | `new-logo.spec.ts` |
| 10 | Pass | `look-alikes.spec.ts`, `pairs.test.ts` |
| 11 | Pass | `upkeep.spec.ts`, `decisions.test.ts` |
| 12 | Pass | `images.spec.ts` |
| 13 | Pass | `public-build.test.ts` |
| 14 | Pass | `check-launch.test.ts`. On the real catalog it fails only because the rights decision is pending. |
| 15 | Pass | `upkeep.spec.ts` |
| 16 | Pass | `upkeep.spec.ts`, `teams.test.ts` |

Every view passes the automated accessibility check, and a logo can be reviewed from start to finish
with only the keyboard (`accessibility.spec.ts`).

## Timing

Measured with a script, so this is the time spent waiting for the page. It leaves out the owner's
reading, typing and judging.

| Step | Time |
|---|---|
| Record a new candidate | 0.3 seconds |
| Add an image and see the result | 0.3 seconds |
| Confirm a logo and open the next | 0.1 seconds |

**SC-002 (under 1 minute) and SC-003 (under 3 minutes) are not proven.** The page's share is small, but
nobody has timed a person doing either. All 108 logos were confirmed at once at the owner's request, so
there is no timing from that.

## Spot check (SC-006)

Not done. T050 needs someone other than the owner to check 20 logos. It matters more because the logos
were not confirmed one by one.
