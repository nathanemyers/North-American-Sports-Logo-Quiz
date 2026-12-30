# Contract: Catalog Format

Two JSON files in `src/data/`. The owner can edit `teams.json`. The review page (`npm run catalog`) writes `logos.json`, so do not edit that one by hand.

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
    "image": "l-7f3a.webp",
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
- The logos are exactly the approved records in `catalog/logos.json`, which the review page saves. See the [logo catalog](../../002-logo-catalog/data-model.md).

## Removing a logo

Open the logo on the review page, enter a reason and choose **Remove**. It leaves `src/data/logos.json`, its image is deleted from `public/logos/`, and its record stays in `catalog/logos.json`. No code changes.
