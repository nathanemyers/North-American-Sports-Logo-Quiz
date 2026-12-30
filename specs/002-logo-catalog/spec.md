# Feature Specification: Logo Catalog

**Feature Branch**: `002-logo-catalog`

**Created**: 2026-12-29

**Status**: Closed by the project owner on 2026-12-30. Approved on 2026-12-29. The spot check (SC-006) was not done and moved to T052 in the [quiz's task list](../001-letter-logo-quiz/tasks.md). SC-002 and SC-003 were not timed with a person.

**Input**: User description: "create a spec for cateloging logos"

## User Scenarios & Testing *(mandatory)*

The user in this feature is the project owner. Players never see the cataloging process, only the logos that come out of it.

### User Story 1 - Give an approved logo its real image (Priority: P1)

The owner takes a logo that is already approved but still has a placeholder, adds its real image, and compares it with the catalog entry. Once they confirm that everything matches, the logo is ready for players.

**Why this priority**: 95 logos are approved and none has a real image. The quiz cannot be used with players until they do.

**Independent Test**: Add an image to one approved logo, confirm it, and check that the quiz shows that image and that the logo counts as ready.

**Acceptance Scenarios**:

1. **Given** an approved logo with a placeholder, **When** the owner adds an image and records which page it came from, **Then** the image is normalized to the standard size, and the logo is marked as needing confirmation, not as ready.
2. **Given** a logo needing confirmation, **When** the owner reviews it, **Then** they see the image together with its team, league, letter, type, description and source.
3. **Given** the image, team, letter and description all match, **When** the owner confirms the logo, **Then** it is ready, and the date of the confirmation is recorded.
4. **Given** the description does not match the image or hints at the team, **When** the owner corrects it, **Then** the new description is checked for team names before the logo can be confirmed.
5. **Given** a confirmed logo, **When** its image, team, letter or description changes, **Then** it needs confirmation again.
6. **Given** an image has a solid background, **When** the owner adds it, **Then** the background is made transparent, and they see the result beside the original before confirming it.
7. **Given** some logos are ready and others are not, **When** the owner checks progress, **Then** they see how many are ready, need an image or need confirmation, in total and by league.

---

### User Story 2 - Add and decide on a new logo (Priority: P2)

The owner finds a logo that is not in the catalog, records it as a candidate, and decides whether it belongs in the quiz.

**Why this priority**: Teams release new logos, and the first inventory may have missed some. The current 95 are enough to start.

**Independent Test**: Record a new candidate, approve it, and check that it joins the approved logos. Reject another and check that it stays out of the quiz with its reason kept.

**Acceptance Scenarios**:

1. **Given** a logo that is not in the catalog, **When** the owner records its team, letter, type, description, source and date checked, **Then** it is saved as a candidate and does not appear in the quiz.
2. **Given** a candidate, **When** the owner approves it, **Then** it joins the approved logos and still needs an image and confirmation.
3. **Given** a candidate, **When** the owner rejects it, **Then** it stays out of the quiz, and the decision, date and reason are kept.
4. **Given** a logo that was rejected or removed before, **When** the owner records it again, **Then** they are shown the earlier decision before going on.
5. **Given** a candidate with a missing detail, an unknown team or a source already in the catalog, **When** the owner tries to save it, **Then** they are told what is wrong and nothing is added.

---

### User Story 3 - Settle look-alike logos (Priority: P3)

The owner compares logos that players could confuse and decides whether both can stay.

**Owner's decision (2026-12-30)**: Look-alike logos are part of the challenge and stay in the quiz. Both known pairs are recorded as `keep both`. Looking like another team's logo is not a reason to remove one, so marking a pair is optional.

**Why this priority**: The quiz works without it. Only two pairs were ever marked.

**Independent Test**: Compare a known pair, decide to keep one, and check that only that logo stays in the quiz.

**Acceptance Scenarios**:

1. **Given** a pair marked as possible look-alikes, **When** the owner reviews it, **Then** they see both real images side by side at the same size.
2. **Given** a pair under review, **When** the owner decides to keep both, keep one or keep neither, **Then** the decision, date and reason are kept, and the quiz follows it.
3. **Given** an undecided pair, **When** either logo is otherwise ready, **Then** neither counts as ready until the pair is decided.
4. **Given** two logos with the same letter, **When** the owner notices they are alike, **Then** they can mark them as a pair for review.

---

### User Story 4 - Keep the catalog current (Priority: P4)

The owner rechecks logos over time, and updates or removes those that a team no longer uses.

**Why this priority**: The logos were all checked on 2026-12-29, so this matters later rather than now.

**Independent Test**: Mark one logo as still current, replace another and remove a third. Check that the quiz and the records reflect all three.

**Acceptance Scenarios**:

1. **Given** a logo last checked more than 12 months ago, **When** the owner views the catalog, **Then** it is listed as due for a check.
2. **Given** a logo is still in use, **When** the owner rechecks it, **Then** its date checked is updated and nothing else changes.
3. **Given** a team has stopped using a logo, **When** the owner removes it, **Then** it leaves the quiz, and its record, date and reason are kept.
4. **Given** a removed logo can be used again, **When** the owner restores it, **Then** it becomes a candidate, with its earlier decisions kept.
5. **Given** a team moves or changes its name, **When** the owner updates the team, **Then** all its logos show the new name, and their descriptions are checked against it.

### Edge Cases

- One team has several logos with the same letter, such as the three Cubs C logos: each is a separate entry.
- The same design exists in several colors: it is cataloged once.
- An image is missing, cannot be opened or is a placeholder: the logo cannot be confirmed.
- No usable image can be found: the logo stays not ready. The owner can remove it with that reason and restore it if one turns up.
- Several logos need work: the owner can go from one to the next without returning to the full list, and can stop and carry on later.
- An image already has a transparent background: it is only resized and centered.
- An image's background cannot be removed cleanly, such as a photo or gradient: nothing is changed, and the owner is told to supply another version.
- Removing the background damages the logo or leaves some behind: the owner rejects the image and adds a corrected one.
- An image contains the team or city name: it breaks the single-letter rule and cannot be confirmed.
- An original is smaller than the standard size and would look blurry when enlarged: the owner is warned, and must find a larger one if it is not clear.
- A logo is much wider than it is tall, or the reverse: it still fits inside the same margin, so it covers less of the square.
- The rights decision for an image is withdrawn: its logo stops being ready, and the image can be taken out without losing the record.
- A player has an unfinished round when a logo is removed: the quiz spec's rule for removed logos applies.
- Every logo of a team is removed: the team stays in the suggestions, so its absence gives nothing away.

## Requirements *(mandatory)*

### Functional Requirements

**Records**

- **FR-001**: Each logo MUST have a team, letter, logo type, description, source, date checked and status.
- **FR-002**: A logo MUST have exactly one status: candidate, approved, rejected or removed. Only approved logos can appear in the quiz.
- **FR-003**: Every approval, rejection, removal and look-alike decision MUST keep its date. Rejections, removals and look-alike decisions MUST also keep a reason.
- **FR-004**: Rejected and removed logos MUST stay on record.
- **FR-005**: The catalog MUST refuse an entry that has a missing detail, an unknown team, or a source already used by another entry, and MUST say what is wrong.
- **FR-006**: The catalog MUST start with the 95 approved and 3 rejected logos already recorded, with their details and decisions unchanged.

**Rules for logos**

- **FR-007**: Logos MUST meet the single-letter rule and allowed logo types in the [quiz spec](../001-letter-logo-quiz/spec.md) (FR-011 to FR-013). The owner decides borderline cases.
- **FR-008**: A description MUST say what the logo looks like without giving the team's name, nickname, location or short names. Exact names, in singular or plural, MUST be caught automatically. The owner checks for subtler clues.

**Images and readiness**

- **FR-009**: Each approved logo MUST have one image, preferably from an official team or league source, such as a media page, brand guide or website. Other sources are allowed (owner's decision, 2026-12-30). Where the image came from MUST be recorded, separately from the source that lists the logo.
- **FR-010**: An approved logo MUST count as ready only when it has a real image, the owner has confirmed that image against the entry, and it is not in an undecided look-alike pair.
- **FR-011**: Changing a logo's image, team, letter or description MUST cancel its confirmation.
- **FR-020**: Every image MUST be normalized to the same square size. The whole logo MUST be centered and as large as fits inside the same margin on every image, without being stretched or cropped.
- **FR-021**: Every image MUST have a transparent background. If an added image does not have one, its background MUST be made transparent automatically. Areas inside the logo, such as white inside a letter, MUST be kept.
- **FR-022**: Images MUST be normalized automatically when added. The original MUST be kept unchanged, so the image can be normalized again.
- **FR-012**: The image review MUST show each image as players will see it, on both a phone-size and a desktop-size screen.
- **FR-013**: Image names and any details visible to players MUST NOT give away the team.
- **FR-014**: The site MUST NOT launch while any logo in the quiz is not ready.

**Owner's work**

- **FR-015**: The owner MUST be able to add, approve, reject, confirm, correct, recheck, remove and restore logos on a private review page on their own computer. The page MUST show each logo's image beside its details.
- **FR-016**: The owner MUST be able to see how many logos are ready, need an image, need confirmation, are waiting on a look-alike decision or are due for a check, in total and by league.
- **FR-017**: Cataloging MUST NOT be available to players or on the public site.
- **FR-018**: The owner MUST be able to filter logos by what they still need, move straight to the next one, and stop without losing finished work.
- **FR-019**: Cataloging changes MUST NOT require changes to the game's rules or screens.

### Key Entities

- **Logo**: One design used by one team, with its letter, type, description, source, date checked, status and image.
- **Image**: The picture shown to players, in the standard size with a transparent background. It keeps its original, the page it came from, and whether it is a placeholder.
- **Confirmation**: The owner's record that an image matches its entry, with a date. It ends when the logo changes.
- **Decision**: An approval, rejection or removal, with its date and reason.
- **Look-alike pair**: Two logos that players could confuse, with the owner's decision about them.
- **Team**: One of the 191 teams already listed for the quiz.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Every logo shown to players has a real image that the owner has confirmed.
- **SC-002**: The owner can review and confirm a logo whose image is already added in under 1 minute, so all 107 take less than 2 hours.
- **SC-003**: The owner can add a new candidate in under 3 minutes.
- **SC-004**: In a test with deliberately bad entries, 100% of missing details, unknown teams, repeated sources and exact team names in descriptions are caught.
- **SC-005**: Every decision about a logo made after this feature starts can be looked up with its date, and with its reason where one is required.
- **SC-006**: In a spot check of 20 logos by someone other than the owner, all 20 images match their team, letter and description.
- **SC-007**: The number of logos in the quiz always equals the number of approved logos on record.
- **SC-008**: 100% of images in the quiz have the same dimensions, the same margin and a transparent background.

## Assumptions

- The project owner is the only person who catalogs logos. No accounts or permissions are needed.
- This spec covers how logos are cataloged. The [quiz spec](../001-letter-logo-quiz/spec.md) still sets which logos qualify and how they are played. Its tasks T048 (real images) and T049 (look-alikes) are carried out through this feature.
- SportsLogos.net stays the listing source for existing entries. It shows that a logo exists and is current, and images may be taken from it when no official one is found.
- Some logos may have no usable image available, so fewer than 107 logos may be in the quiz at launch.
- The exact image size and margin are set in the plan. They must look sharp at the largest size the quiz shows.
- "Same size" means the same square and margin. Logos are not adjusted by eye to look equally heavy.
- The review page is used on a computer. It does not need to work on a phone, but it shows how images look at phone size.
- The rights decision stays in the quiz spec (FR-016 there). Adding an image here does not mean there is permission to publish it.
- The owner finds new logos by hand. Automatic searching, collecting or change alerts are out of scope.
- Placeholders can still be used while building. They never count as ready.
- "Due for a check" means 12 months, because teams usually change logos between seasons.
- Historical, college and minor league logos stay out of scope.
- Editing or redrawing logos is out of scope, apart from the resizing, centering and background removal described in FR-020 and FR-021. Choosing a background color for the quiz is also out of scope.
