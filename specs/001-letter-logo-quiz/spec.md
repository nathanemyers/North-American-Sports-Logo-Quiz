# Feature Specification: Single-Letter Team Logo Quiz

**Feature Branch**: `001-letter-logo-quiz`

**Created**: 2026-12-29

**Status**: Approved by the project owner on 2026-12-29

**Input**: User description: "A web based quiz game based on North American sports teams to identify teams based on their single letter logos."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Play a round (Priority: P1)

A sports fan opens the site, starts a round and goes through every single-letter logo from all eight leagues, mixed together, one at a time. They start
typing a team, pick it from the suggestions and submit their guess, then learn whether they were right, and move on until the round ends. They can pass on a logo they don't know.
A running score rewards correct guesses and penalizes wrong ones.

**Why this priority**: This is the game. Everything else builds on it.

**Independent Test**: Start a round, play it to the end, and confirm that every logo in the catalog appeared once.

**Acceptance Scenarios**:

1. **Given** a player on the start page, **When** they start a round, **Then** they see the first logo, their position in the round and a score of 0.
2. **Given** a logo is showing, **When** the player guesses the correct team, **Then** they gain 5 points and are shown the team name and league.
3. **Given** a logo is showing, **When** the player guesses a wrong team, **Then** they lose 3 points and are shown the correct team name and league.
4. **Given** a logo is showing, **When** the player types "pack", **Then** the Green Bay Packers are suggested, and picking them fills the box without submitting the guess.
5. **Given** a logo is showing, **When** the player types "chicago", **Then** every Chicago team in the eight leagues is suggested, whether or not it has a logo in the quiz.
6. **Given** a logo is showing, **When** the player passes, **Then** their score does not change and they are shown the correct team.
7. **Given** the player has seen the result of the last question, **When** they continue, **Then** the round ends, their final score is shown and they can start another.
8. **Given** a round with logos for A, C and W, **When** it is played, **Then** the A logos come first, then C, then W, and logos within a letter are not sorted by league.
9. **Given** a round is in progress, **When** the player ends it early, **Then** their final score and a review of the logos played so far are shown.
10. **Given** a player left or reloaded during a round, **When** they return on the same device and browser, **Then** they can resume at the same logo with the same score, or start a new round.
11. **Given** a round has finished or been ended early, **When** the player returns later, **Then** no round is offered to resume and no past score is shown.

---

### User Story 2 - Buy a hint (Priority: P2)

A player who is unsure spends points on a hint and is told which league the logo is from. The guess
is then scored as usual.

**Why this priority**: Many teams share a letter, so a hint gives players a fair chance. The game works without it.

**Independent Test**: Buy a hint, guess correctly, and confirm the league was shown, the score fell by 3 and then rose by 5.

**Acceptance Scenarios**:

1. **Given** a logo is showing, **When** the player looks at the hint option, **Then** they see what it reveals and that it costs 3 points.
2. **Given** a logo is showing, **When** the player buys the hint, **Then** they lose 3 points straight away and the league is shown.
3. **Given** the player has bought the hint, **When** they guess correctly, **Then** they gain 5 points, for a net gain of 2 on that logo.
4. **Given** the player has bought the hint, **When** they guess wrong, **Then** they lose 3 more points, for a net loss of 6 on that logo.
5. **Given** the player has bought the hint, **When** they pass, **Then** the hint's cost is not refunded, for a net loss of 3 on that logo.
6. **Given** the player's score is below 3, **When** they buy the hint, **Then** the purchase is allowed and the score goes below 0.
7. **Given** the player has bought the hint for a logo, **When** that logo is still showing, **Then** they cannot be charged for it again.

---

### User Story 3 - Review the round (Priority: P3)

After a round, a player looks back over the logos to see which teams they missed.

**Why this priority**: It helps players learn, but the game works without it.

**Independent Test**: Finish a round with known right and wrong answers and compare them with the review.

**Acceptance Scenarios**:

1. **Given** a finished round, **When** the review is shown, **Then** it lists every logo played with its team, its league, whether the player was right, wrong or passed, whether a hint was bought, and the net points for that logo.

### Edge Cases

- Several teams use the same letter, such as C for the Bears, Cubs and Reds. Each logo must still have only one correct team.
- Two teams' logos look alike: both are used. Telling them apart is part of the challenge, and each still has only one correct team.
- Two teams share a nickname, such as the New York and San Francisco Giants: both are suggested by full name, and only the team the logo belongs to is correct.
- Nothing matches what the player typed: they are told no team matches, and there is nothing to submit.
- The player submits without picking a team: they are asked to pick one, and it does not count as a guess.
- Wrong guesses and hints cost more than correct guesses earn: the score can go below 0.
- Several logos in a round have the same letter: they appear in random order within that letter.
- A logo image fails to load: the logo is skipped and left out of the review. Any hint bought for it is refunded.
- The player leaves after buying a hint but before guessing: the hint is still shown when they resume, and they are not charged again.
- The player leaves after guessing or passing: that result stands when they resume, and they cannot answer the logo again.
- The player starts a new round while one is unfinished: the unfinished round is discarded.
- The saved round is missing or unreadable, for example after clearing browser data: the player starts from the start page.
- A logo is removed from the catalog while a round is unfinished: it is left out when the round resumes. If it was already played, its points stay and the review shows "Logo no longer available".
- A team moves, renames or changes its logo: the catalog entry can be updated or removed.

## Requirements *(mandatory)*

### Functional Requirements

**Playing**

- **FR-001**: Players MUST be able to start a round without an account.
- **FR-002**: A round MUST include every available logo in the catalog.
- **FR-003**: Each question MUST show one logo without revealing the team name, including in text descriptions, image names or page titles.
- **FR-004**: Each logo MUST appear once per round. Logos MUST be shown in alphabetical order by letter, and logos with the same letter MUST be in random order.
- **FR-005**: Players MUST guess by picking a team from an autocomplete box. Suggestions MUST appear once the player has typed at least 2 characters.
- **FR-006**: After each guess or pass, the system MUST show the result, the points gained or lost, the team name and the league.
- **FR-007**: Players MUST be able to see their position in the round, the total number of logos and their current score at all times.
- **FR-008**: At the end of a round, players MUST be able to review every logo they played and start a new round.
- **FR-018**: A team MUST be suggested when the typed text matches its full name starting from any word and continuing across words, such as "bay pack" for Green Bay Packers, or matches the start of one of its common short names. Capital letters, accents, punctuation and extra spaces MUST NOT affect matching.
- **FR-019**: Suggestions MUST come from every team in the eight leagues, including teams without a quiz logo. They MUST show full team names without the league, and MUST NOT depend on the current logo or any hint bought.
- **FR-020**: Picking a suggestion MUST NOT submit the guess. The player MUST submit it as a separate step, and only a picked team can be submitted.
- **FR-021**: For each logo, players MUST be able to make one guess or pass, and MUST be able to buy a hint before doing either.
- **FR-022**: The system MUST score each logo with these provisional values: correct guess, +5; wrong guess, -3; pass, 0; league hint, -3 when bought. The hint's cost MUST apply whatever the player does next, and is refunded only if the logo can no longer be shown, because its image fails to load or it is removed from the catalog. A round MUST start at 0, and the score MAY go below 0.
- **FR-023**: The system MUST show the final score when a round ends. It MUST NOT keep scores or results from finished rounds.
- **FR-024**: The league hint MUST name the league the logo is from. Its cost MUST be shown before it is bought, and it MUST be charged at most once per logo.
- **FR-025**: The project owner MUST be able to change point values, and add hint types with their own costs, without changing the other game rules.
- **FR-026**: Players MUST be able to end a round early. The final score then covers only the logos already played, plus any hint bought for the current logo.
- **FR-027**: The system MUST keep one unfinished round on the player's device, including the logo order, position, score, results and hints bought, so the player can resume it in the same browser.
- **FR-028**: The saved round MUST be deleted when the round is finished, ended early or replaced by a new one. It MUST stay on the device and MUST NOT contain personal information.

**Leagues**

- **FR-009**: The quiz MUST cover these leagues: NFL, NBA, MLB, NHL, MLS, WNBA, CFL and PWHL (Professional Women's Hockey League).
- **FR-010**: Every round MUST mix all leagues together. Logos MUST NOT be grouped by league, and players MUST NOT be asked to choose leagues.

**Logo catalog**

- **FR-011**: A logo MUST qualify only if one letter is its dominant element. Added artwork is allowed. Another letter is allowed only if it is clearly secondary. A picture drawn in the shape of a letter MAY qualify. The project owner decides borderline cases, and those decisions are recorded in the [logo inventory](logo-inventory.md).
- **FR-012**: Interlocking or equal-weight letters, such as the Yankees' NY, MUST NOT qualify.
- **FR-013**: Primary, secondary, alternate, cap, helmet and batting practice logos MUST all be eligible if currently used by an active team. The project owner MAY also approve other current marks, such as jersey and merchandise logos. An announced team that has not started playing MAY be included if the project owner approves it.
- **FR-014**: Each catalog entry MUST record the team, league, letter, logo type, source and date checked.
- **FR-015**: The project owner MUST be able to remove any logo without affecting the rest of the game.

**Public launch**

- **FR-016**: The site MUST NOT be made public until the project owner records a rights decision covering the logos.
- **FR-017**: The site MUST state that it is not affiliated with or endorsed by any team or league.

### Key Entities

- **League**: One of the eight supported leagues.
- **Team**: An active or owner-approved announced team with a full name, location, nickname, league and common short names.
- **Logo**: A qualifying image with its letter, logo type, source and date checked. A team may have more than one.
- **Round**: One question for every logo in the catalog, with the player's progress and score.
- **Question**: One logo, its correct team, the player's guess or pass, any hint bought, the result and the points.
- **Hint type**: What a hint reveals and how many points it costs. The first version has one: league.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A first-time visitor can reach the first question within 15 seconds of the start page appearing.
- **SC-002**: At least 90% of test players can guess, pass and buy a hint in their first round without help.
- **SC-003**: In a review of the full catalog, 100% of logos meet the single-letter rule and name the correct team.
- **SC-004**: Players see the result of an answer within 1 second.
- **SC-005**: A full round can be completed on a phone and, separately, using only a keyboard.
- **SC-006**: Before a question is answered, nothing on screen, in text descriptions or in the suggestions shows which team is correct.
- **SC-007**: For every team in the eight leagues, typing its full name, its nickname or any listed short name brings up that team as a suggestion.
- **SC-008**: In scoring tests covering every combination of guess, pass and hint, 100% of scores match the rules in FR-022.
- **SC-009**: In resume tests at every stage of a logo (before a hint, after a hint, after a guess or pass), 100% of rounds return with the correct logo, score and results.

## Assumptions

- The site is in English and works on current phone and desktop browsers.
- Only current logos are used, from active teams and the owner-approved Cleveland Sirens (WNBA, starting in 2028). The Houston Comets count as active because they are the relocated Connecticut Sun, though they first play under that name in 2027. Historical logos are out of scope.
- College and minor league teams are out of scope. So is playing only some of the leagues.
- Accounts, leaderboards, saved scores from finished rounds, resuming on another device and multiplayer are out of scope. Timers are also out of scope.
- Scoring rules are provisional and may change. More hint types may be added later, but only the league hint is in the first version.
- Letter logos are unevenly spread across the leagues. See the [logo inventory](logo-inventory.md) for the counts.
- Actual team logos will be used. Obtaining permission, or deciding to proceed without it, is the project owner's responsibility.
