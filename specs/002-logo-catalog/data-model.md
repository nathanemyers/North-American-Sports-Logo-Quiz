# Data Model: Logo Catalog

## Logo record (`catalog/logos.json`)

Covers FR-001 and FR-007. File names use only the `id`, so they never give away the team (FR-013).

| Field | Rule |
|---|---|
| `id` | Unique, random and neutral, for example `l-7f3a`. Never changes. |
| `teamId` | A team in `src/data/teams.json` |
| `letter` | One capital letter, A to Z |
| `type` | Primary, secondary, alternate, cap, helmet or batting practice |
| `description` | Not empty, with no team name, nickname, location or short name |
| `source` | Web address that lists the logo. Unique across all records, whatever their status. |
| `checkedOn` | Real date, not in the future |
| `status` | `candidate`, `approved`, `rejected` or `removed` |
| `decisions` | Every decision, oldest first. Never edited or deleted. |
| `image` | Empty until a real image is added |
| `confirmation` | Empty unless the current image and details are confirmed |

### Decision

| Field | Rule |
|---|---|
| `action` | `approved`, `rejected`, `removed` or `restored` |
| `date` | Set automatically |
| `reason` | Required for `rejected` and `removed` |

### Image

| Field | Rule |
|---|---|
| `original` | File name in `catalog/originals/` |
| `from` | Web address the image came from. Required; any site is allowed. |
| `fingerprint` | Identifies the finished image, so a changed or missing file is noticed |
| `small` | True if the original was enlarged |

The finished image is always `public/logos/<id>.webp`.

### Confirmation

| Field | Rule |
|---|---|
| `date` | Set automatically |
| `of` | Fingerprint of the image, team, letter and description that were confirmed |

If `of` no longer matches the record, the confirmation is void. This covers changes made outside the page too, such as a renamed team.

## Look-alike pair (`catalog/pairs.json`)

| Field | Rule |
|---|---|
| `logoIds` | Two different logos with the same letter. Each pair is listed once. |
| `decision` | Empty, `keep both`, `keep one` or `keep neither` |
| `date`, `reason` | Required once decided |

Keeping one or neither removes the other logos, with the pair's reason. Their finished images are deleted so players cannot get them, but the originals stay.

A pair is **undecided** while both logos are approved and the decision is not `keep both`. So it opens again if a logo that was not kept is restored and approved.

It starts with these undecided pairs: the Bears C with the Reds' white wishbone C, and the Cubs 2021 cap C with the Chicago Fire C.

## Status changes

| From | Action | To |
|---|---|---|
| None | Record a new logo | Candidate |
| Candidate | Approve | Approved |
| Candidate | Reject, with a reason | Rejected |
| Approved | Remove, with a reason | Removed |
| Rejected or removed | Restore | Candidate |

No other changes are allowed. Restoring keeps the image, but the logo must be confirmed again.

## What a logo needs

Worked out each time, never stored. An approved logo shows the first that applies:

1. **Needs an image**: no image, or its file is missing or does not match its fingerprint.
2. **Needs confirmation**: no valid confirmation.
3. **Waiting on a look-alike**: in an undecided pair.
4. **Ready**: none of the above.

Separately, an approved logo is **due for a check** when `checkedOn` is more than 12 months ago. This does not stop it being ready.

## What the quiz gets (`src/data/logos.json`)

Every approved logo, ready or not, in the format the quiz already uses. Logos that are not ready may show placeholders during development, and the launch check blocks them from going public.

## Starting data

The 98 inventory rows become records: 95 approved and 3 rejected. The 95 keep their present ids. Owner decisions keep their date of 2026-12-29. The 78 that qualified without a question get an approval on the same date. The 3 rejections had no reason written down, so theirs says "Excluded by the project owner in the first review".
