# Feature Specification: Single-Letter Team Logo Quiz

**Feature Branch**: `001-letter-logo-quiz`

**Created**: 2026-12-29

**Status**: Draft

**Input**: User description: "A web based quiz game based on North American sports teams to identify teams based on their single letter logos."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Play a round (Priority: P1)

A sports fan opens the site, starts a round and sees one single-letter logo at a time. They answer
with the team they think it belongs to, learn whether they were right, and move on until the round ends.

**Why this priority**: This is the game. Everything else builds on it.

**Independent Test**: Start a round with all leagues included and play it to the end.

**Acceptance Scenarios**:

1. **Given** a player on the start page, **When** they start a round, **Then** they see the first logo and their position in the round.
2. **Given** a logo is showing, **When** the player submits the correct team, **Then** they are told they are correct and shown the team name and league.
3. **Given** a logo is showing, **When** the player submits a wrong team, **Then** they are told they are incorrect and shown the correct team name and league.
4. **Given** the player has seen the result of the last question, **When** they continue, **Then** the round ends and they can start another.

---

### User Story 2 - Choose leagues (Priority: P2)

A player who follows only some sports picks which leagues to be quizzed on.

**Why this priority**: Eight leagues is a wide range, and few fans know them all.

**Independent Test**: Select one league, play a round, and confirm that every logo belongs to it.

**Acceptance Scenarios**:

1. **Given** the start page, **When** the player selects one or more leagues, **Then** the round contains only logos from those leagues.
2. **Given** the player has not changed the selection, **When** they start a round, **Then** all leagues are included.
3. **Given** the selected leagues have fewer logos than a full round, **When** the player starts, **Then** they are told the shorter length and each logo appears once.

---

### User Story 3 - Review the round (Priority: P3)

After a round, a player looks back over the logos to see which teams they missed.

**Why this priority**: It helps players learn, but the game works without it.

**Independent Test**: Finish a round with known right and wrong answers and compare them with the review.

**Acceptance Scenarios**:

1. **Given** a finished round, **When** the review is shown, **Then** it lists every logo with its team, its league and whether the player was right.

### Edge Cases

- Several teams use the same letter, such as C for the Bears, Cubs and Reds. Each logo must still have only one correct team.
- Two teams' logos are too alike to tell apart: neither is used unless the question shows something that settles it.
- No league is selected: the player cannot start and is told to choose at least one.
- A league has no qualifying logos: it is shown as unavailable.
- A logo image fails to load: the question is replaced or skipped, and is not counted as wrong.
- The player reloads or leaves mid-round: the round is abandoned and they return to the start page.
- A team moves, renames or changes its logo: the catalog entry can be updated or removed.

## Requirements *(mandatory)*

### Functional Requirements

**Playing**

- **FR-001**: Players MUST be able to start a round without an account.
- **FR-002**: A round MUST have 10 questions, or one per available logo if fewer than 10 qualify.
- **FR-003**: Each question MUST show one logo without revealing the team name, including in text descriptions, image names or page titles.
- **FR-004**: Logos MUST be chosen at random and MUST NOT repeat within a round.
- **FR-005**: Players MUST be able to answer each question by [NEEDS CLARIFICATION: how do players answer (multiple choice, typing the name, or both), and how are answers scored? The project owner will define this.]
- **FR-006**: After each answer, the system MUST show whether it was correct, along with the team name and league.
- **FR-007**: Players MUST be able to see their position in the round at all times.
- **FR-008**: At the end of a round, players MUST be able to review every question and start a new round.

**Choosing leagues**

- **FR-009**: Players MUST be able to include or exclude each of these leagues: NFL, NBA, MLB, NHL, MLS, WNBA, CFL and PWHL (Professional Women's Hockey League).
- **FR-010**: All leagues with at least one qualifying logo MUST be included by default.

**Logo catalog**

- **FR-011**: A logo MUST qualify only if one letter is its dominant element. Added artwork is allowed. Another letter is allowed only if it is clearly secondary. A picture drawn in the shape of a letter MAY qualify. The project owner decides borderline cases, and those decisions are recorded in the [logo inventory](logo-inventory.md).
- **FR-012**: Interlocking or equal-weight letters, such as the Yankees' NY, MUST NOT qualify.
- **FR-013**: Primary, secondary and cap or helmet logos MUST all be eligible if currently used by an active team. An announced team that has not started playing MAY be included if the project owner approves it.
- **FR-014**: Each catalog entry MUST record the team, league, letter, logo type, source and date checked.
- **FR-015**: The project owner MUST be able to remove any logo without affecting the rest of the game.

**Public launch**

- **FR-016**: The site MUST NOT be made public until the project owner records a rights decision covering the logos.
- **FR-017**: The site MUST state that it is not affiliated with or endorsed by any team or league.

### Key Entities

- **League**: One of the eight supported leagues.
- **Team**: An active or owner-approved announced team with a name, location and league.
- **Logo**: A qualifying image with its letter, logo type, source and date checked. A team may have more than one.
- **Round**: A set of questions drawn from the selected leagues, with the player's progress.
- **Question**: One logo, its correct team, the player's answer and the result.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A first-time visitor can reach the first question within 15 seconds of the start page appearing.
- **SC-002**: At least 90% of test players finish their first round without help.
- **SC-003**: In a review of the full catalog, 100% of logos meet the single-letter rule and name the correct team.
- **SC-004**: Players see the result of an answer within 1 second.
- **SC-005**: A full round can be completed on a phone and, separately, using only a keyboard.
- **SC-006**: No team name can be found on screen or in text descriptions before a question is answered, apart from any answer choices.

## Assumptions

- The site is in English and works on current phone and desktop browsers.
- Only current logos are used, from active teams and the owner-approved Cleveland Sirens (WNBA, starting in 2028). Historical logos are out of scope.
- College and minor league teams are out of scope.
- Accounts, leaderboards, saved history, multiplayer and timers are out of scope unless the scoring definition adds them.
- Letter logos are unevenly spread across the leagues. See the [logo inventory](logo-inventory.md) for the counts.
- Actual team logos will be used. Obtaining permission, or deciding to proceed without it, is the project owner's responsibility.
