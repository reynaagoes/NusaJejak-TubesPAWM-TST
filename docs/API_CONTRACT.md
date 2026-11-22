# Culture API contract

Local origin defaults to `http://127.0.0.1:3000`. JSON writes require `Content-Type: application/json`.

| Method and path | Success | Response |
| --- | --- | --- |
| GET `/health` | 200 | `{ "status": "ok" }` |
| GET `/ready` | 200 | `{ "status": "ready" }` when SQLite is readable. Returns 503 with `status: "unavailable"` otherwise. |
| POST `/api/auth/login` | 200 | Accepts `email` and `password`. Returns `token` and normalized `email`. |
| GET `/api/events` | 200 | `{ items: Event[] }` with published events in start-time order. Optional query parameters are `destinationId` and `upcoming=true|false`. |
| GET `/api/events/:id` | 200 | One event. Draft IDs return 404. |
| GET `/api/destinations` | 200 | `{ items: Destination[] }`. |
| GET `/api/destinations/:id` | 200 | Destination matched by ID or slug, plus published `events`. |
| POST `/api/events/:id/register` | 201 | Receipt with `id`, `eventId`, `participants`, `createdAt`, and `status: "CONFIRMED"`. Requires an `Authorization: Bearer <token>` header. |

A destination includes `id`, `slug`, `name`, `province`, `regency`, `category`, `summary`, `overview`, and `etiquette`. An event includes `id`, `destinationId`, `destination`, `title`, `description`, `meetingPoint`, `startAt`, `endAt`, `capacity`, `status`, `registeredCount`, `spotsLeft`, and `registrationOpen`. Dates are ISO 8601 strings. An uncapped event has null `capacity` and `spotsLeft`.

Example registration body:

```json
{
  "fullName": "Peserta Demo",
  "email": "demo@example.test",
  "phone": "081234567890",
  "participants": 2,
  "agree": true
}
```

`note` is optional and capped at 500 characters. Participants must be an integer between 1 and 10. The API responds with `{ error: string }` for errors and includes field details for invalid registration bodies. Common statuses are 400 (invalid request), 401 (invalid credentials or missing/expired session), 404 (missing resource), 409 (duplicate registration, closed event, or insufficient seats), 413 (body too large), 429 (demo session limit), and 503 (demo login unconfigured).
