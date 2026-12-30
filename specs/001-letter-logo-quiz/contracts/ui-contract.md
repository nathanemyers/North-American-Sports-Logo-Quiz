# Contract: Screens

The page title and address stay the same throughout, so they never reveal an answer.
Screens use shadcn/ui components styled with Tailwind CSS. Confirmations use the alert dialog.

Every screen shows the notice that the site is not affiliated with or endorsed by any team or league.

## Start

- Shows the rules, the point values, the hint cost and the number of logos.
- **Start round** begins a new round.
- With an unfinished round, also shows its position and score, and offers **Resume** and **Start new round**. Starting a new round says that the unfinished one will be lost.

## Question

Always shows the logo, position ("12 of 107"), score and **End round**.

| Control | Behavior |
|---|---|
| Team box | Autocomplete box with a visible label. Suggestions appear after 2 characters and show full team names, without leagues. The browser's own suggestions are off. |
| **Guess** | Submits the picked team. If none is picked, asks the player to pick one. |
| **Pass** | Shows the correct team with no change in score. |
| **Show league (-3 points)** | Charges the cost and shows the league. Replaced by the league name once bought. |
| **End round** | Asks for confirmation, then shows the review. |

- The arrow keys move through suggestions. Enter picks the highlighted one without submitting. Enter again, with a team picked and the list closed, submits the guess.
- Escape closes the suggestions. Changing the text clears the picked team.
- When nothing matches, the list says "No teams match".
- The number of suggestions is announced to screen readers.
- Logos sit on one medium gray panel, so both white and black ones can be seen.
- A logo whose image fails to load is skipped, and the player is told. If the site cannot be reached at all, the round waits and offers **Try again**, so a lost connection does not use up the logos.
- After a guess or pass, the controls are replaced by the result, points, team, league and **Continue**.

## Review

- Shows the final score and every logo played, with team, league, result, hint bought and net points.
- A hint bought for a logo left unanswered is listed under the logos, so the points add up.
- Logos whose image failed to load are left out. A logo since removed from the catalog shows "Logo no longer available" with its result and points.
- **Play again** starts a new round.

## Accessibility

- Everything works by touch, mouse and keyboard alone, with a visible focus outline.
- After an answer, focus moves to **Continue**. After Continue, it moves to the team box.
- Holding Enter does not skip past the result.
- Results, prompts, hints and score changes are announced to screen readers.
- Results use words and an icon, not color alone.
- Touch targets are at least 44 by 44 pixels, including shadcn/ui buttons and inputs.
- Text and control colors meet WCAG 2.2 AA contrast.
- Animations are reduced when the player's device asks for that.
- Nothing is cut off or needs sideways scrolling at 320 pixels wide.
