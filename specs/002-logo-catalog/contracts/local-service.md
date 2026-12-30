# Contract: Local Service

Used only by the review page.

| Request | Does |
|---|---|
| `GET /api/catalog` | Returns records, pairs, teams, and what each logo needs |
| `POST /api/logos` | Records a candidate |
| `PATCH /api/logos/:id` | Corrects details or updates the date checked |
| `POST /api/logos/:id/decisions` | Approves, rejects, removes or restores |
| `PUT /api/logos/:id/image` | Adds or replaces the image, with its official address |
| `DELETE /api/logos/:id/image` | Discards the image |
| `POST /api/logos/:id/confirmation` | Confirms the image the page is showing |
| `POST /api/pairs`, `PATCH /api/pairs/:id` | Marks or decides a look-alike pair |
| `PATCH /api/teams/:id` | Changes a team's names |

## Rules

- Listens only on this computer, and refuses requests that come from any other site.
- Every request is checked again here, even if the page already checked it.
- A refused request changes nothing and returns each problem with its field.
- Confirming sends the fingerprint the page is showing. If the logo has changed since, it is refused.
- Accepts SVG, PNG, JPEG and WebP files up to 20 MB, judged by content and not by file name. Images that are not transparent have their background cleared. If that is not possible, the image is refused with the reason.
- SVG files are only drawn into an image. They are never opened in the page, and links inside them are not followed.
- File names come from the logo's id, never from the uploaded file.
- Each successful change saves the records and rewrites `src/data/logos.json`.
