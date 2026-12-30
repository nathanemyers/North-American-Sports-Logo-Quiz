# Contract: Review Page

Opened with `npm run catalog`. English, for a desktop browser. Every action works by keyboard.

## List

- Totals for ready, needs an image, needs confirmation, waiting on a look-alike and due for a check, overall and by league.
- Filters for what a logo needs, league and status, plus a team search.
- Choosing a logo opens it in Review. **Next** follows the current filter, and closing the page loses no saved work.

## Review

Shows the image as the quiz does, at phone and desktop size (FR-012), beside the team, league, letter, type, description, source, image address and earlier decisions.

| Control | Behavior |
|---|---|
| Add image | Choose or drop a file and enter the web address it came from. Makes the background transparent if needed, and shows the result next to the original on a checkered pattern, so anything left behind is easy to see. |
| **Reject image** | Discards the image and keeps the record |
| Edit details | Checks the description for team names before saving |
| **Confirm** | Shown only with a real image. Lists what is being confirmed: right team, right letter, matches the description, no team or city name, nothing cut off. |
| **Approve**, **Reject**, **Remove**, **Restore** | Only those allowed by the logo's status. Reject and Remove ask for a reason. |
| **Still current** | Updates the date checked and nothing else |

- After **Confirm**, the next logo opens.
- An original smaller than needed shows a warning but can still be confirmed.
- Results are announced to screen readers and never shown by color alone.

## New logo

Asks for team, letter, type, description, source and date checked. Problems are listed beside their fields and nothing is saved. If the source belongs to a rejected or removed logo, that record and its reason are shown with a link to restore it.

## Look-alikes

Shows each pair side by side at the same size, with **Keep both**, **Keep only** (one button for each logo), **Keep neither** and a required reason. A pair can be decided only when both have real images. From a logo in Review, the owner can mark another with the same letter as a look-alike.

## Teams

The owner can change a team's name, location, nickname and short names. Any logo description that now gives the team away is listed for correction, and that team's logos need confirming again.
