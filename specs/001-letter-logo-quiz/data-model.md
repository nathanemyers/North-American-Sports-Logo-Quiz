# Data Model: Single-Letter Team Logo Quiz

## Catalog (ships with the site)

File format and validation rules: [contracts/catalog-format.md](./contracts/catalog-format.md)

### Team

| Field | Description |
|---|---|
| `id` | Unique, for example `nfl-green-bay-packers` |
| `league` | NFL, NBA, MLB, NHL, MLS, WNBA, CFL or PWHL |
| `name` | Full name, unique, shown in suggestions and after an answer |
| `location` | City, region or state in the name, if any |
| `nickname` | Nickname, for example `Packers`. Empty for teams without one, such as Toronto FC. |
| `shortNames` | Other common names that find the team in the autocomplete box. May be empty. |

All 191 teams are listed so the autocomplete box does not reveal which teams have a quiz logo.

### Logo

| Field | Description |
|---|---|
| `id` | Unique and neutral, for example `l-7f3a` |
| `teamId` | The one correct team |
| `letter` | One capital letter, A to Z |
| `image` | Neutral file name in `public/logos/` |
| `description` | Text description that never names the team or its location |
| `type` | Primary, secondary, alternate, cap, helmet or batting practice |
| `source` | Where the logo was checked |
| `checkedOn` | Date checked |

A team can have several logos.

## Rules (`src/game/rules.ts`)

| Field | First version |
|---|---|
| `correct` | +5 |
| `wrong` | -3 |
| `pass` | 0 |
| `hints` | One entry: `league`, cost 3 |

Each hint type has an `id`, a label, a cost and a function that returns what it reveals.

## Round (saved while unfinished)

| Field | Description |
|---|---|
| `version` | Format version. An unknown version is discarded. |
| `order` | Logo ids in play order |
| `position` | Index of the current logo |
| `results` | One per finished logo |
| `hints` | Hints bought, each with logo id, hint id and the cost paid |

The score is always worked out as result points minus hint costs, so it cannot disagree with the history.
Points and costs are stored when they happen, so later rule changes do not alter a round in progress.

### Result

| Field | Description |
|---|---|
| `logoId` | The logo |
| `outcome` | `correct`, `wrong`, `passed` or `unavailable` |
| `guessTeamId` | The team the player picked, for a guess |
| `points` | Points gained or lost, not including hints |

## States of a round

| State | Move | Next state | Score |
|---|---|---|---|
| Not started | Start | Asking | 0 |
| Asking | Buy hint (once per hint type) | Asking, hint shown | -3 |
| Asking | Type, or pick a team without submitting | Asking | No change |
| Asking | Correct guess | Answered | +5 |
| Asking | Wrong guess | Answered | -3 |
| Asking | Pass | Answered | 0 |
| Asking | Image fails to load while the site responds | Asking next logo, or Finished | Hint cost for that logo refunded |
| Answered | Continue | Asking next logo, or Finished after the last | No change |
| Asking or Answered | End round | Finished | No change |

- When an image fails, the logo gets the outcome `unavailable`, its entries are removed from `hints`, and it is left out of the review.
- A round is Answered when the current logo already has a result.
- The saved round is written after every move and deleted on entering Finished or starting a new round.

## Loading a saved round

1. If the data is missing, unreadable or an unknown version, delete it and show the start screen.
2. Drop unplayed logos that are no longer in the catalog. Keep past results and their hint costs. The review shows "Logo no longer available" for a past result whose logo is gone.
3. If the current logo was dropped, refund any hint bought for it and move to the next one. If none remain, finish the round.
4. If the current logo was already answered and is gone, move to the next one. Its result stays.
5. Logos added to the catalog since the round began are not included.
