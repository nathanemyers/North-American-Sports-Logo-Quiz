# Contract: Catalog Format

Two JSON files in `src/data/` that the project owner can edit.

## `teams.json`

```json
[
  {
    "id": "nfl-green-bay-packers",
    "league": "NFL",
    "name": "Green Bay Packers",
    "location": "Green Bay",
    "nickname": "Packers",
    "shortNames": ["GB"]
  }
]
```

## `logos.json`

```json
[
  {
    "id": "l-7f3a",
    "teamId": "nfl-green-bay-packers",
    "letter": "G",
    "image": "l-7f3a.svg",
    "description": "White letter G inside a green oval",
    "type": "primary",
    "source": "https://www.sportslogos.net/logos/view/dcy03myfhffbki5d7il3",
    "checkedOn": "2026-12-29"
  }
]
```

## Validation

The catalog test fails if any of these is untrue:

- Every field is present and not empty, except `location`, `nickname` and `shortNames`, which may be empty.
- Team ids, full team names, logo ids and image names are unique.
- Every `teamId` exists, and every league is one of the eight supported.
- `letter` is one capital letter.
- `source` is a web address and `checkedOn` is a real date.
- Every image file exists, and there are no unused image files.
- `id` and `image` do not contain a team name or location.
- `description` does not contain the team's name, nickname, location or any short name, in singular or plural form ("falcon" fails for the Falcons). Names of three letters or fewer, such as "A's", must match as written. Related words such as "flaming" for the Flames need a check by eye.
- `name` contains the `nickname` and the `location` when they are not empty.
- Typing the full name, nickname or any short name finds the team.
- The logos match the entries in [logo-inventory.csv](../logo-inventory.csv) whose status starts with `qualifies`. The expected number is counted from that file, not fixed at 95.

## Removing a logo

Delete its entry in `logos.json`, delete its image, and change its status in the inventory to `removed (owner decision)`. No code changes.
