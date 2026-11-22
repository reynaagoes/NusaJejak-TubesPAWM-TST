# Tugas 1 reuse audit

The user identified `C:/Users/Asus/Documents/GitHub/NusaJejak`. That path is unavailable on this machine. The available source was the adjacent `../NusaJejak` checkout at `8b2745d`, with GitHub remote `reynaagoes/NusaJejak`. It was accessed read-only. The destination was the existing, clean `NusaJejak-TubesPAWM&TST` checkout, which initially contained Git metadata and `.gitattributes`. The adjacent checkout is the provenance for the following adaptations.

| Tugas 1 source | Tugas 2 adaptation |
| --- | --- |
| `prisma/schema.prisma` | Carried over core Destination, CulturalEvent, and EventRegistration fields and relationships. The read-only catalog uses TypeScript fixtures. SQLite stores registrations with event/account uniqueness. |
| `packages/shared/src/index.ts` | Adapted `eventRegistrationSchema` and `phoneSchema`: Indonesian mobile number format, name and email validation, a 1–10 participant count, optional note, and consent. |
| `apps/api/src/contexts/culture/eventService.ts` | Ported published listing, hidden drafts, event start cutoff, duplicate account protection, and participant-based capacity checks. The immediate SQLite transaction replaces the original Prisma transaction. |
| `apps/api/src/contexts/culture/mappers.ts` | Adapted the `spotsLeft` and `registrationOpen` calculation to the milestone catalog. |
| `apps/api/src/contexts/culture/destinationService.ts` | Adapted ID-or-slug lookup and the destination-to-event relationship for the demo catalog. |
| `apps/api/src/routes/events.ts`, `apps/api/src/routes/destinations.ts` | Retained REST resource naming and the authenticated registration action with this service's smaller API contract. |
| `apps/api/tests/api/events.test.ts`, `apps/api/tests/api/destinations.test.ts` | Rewrote relevant catalog, not-found, invalid registration, duplicate, quota, concurrency, and contact privacy scenarios using Node's test runner and HTTP fetch. |

The Expo app uses the NusaJejak name, the approved palette, and original React Native components. The source Git tree had no tracked logo or static image files to reuse. The legacy web app, cinematic intro, archipelago animation, Prisma/Postgres stack, unrelated integrations, and credentials were excluded. This milestone uses a demo account and a read-only event catalog, so contributor publishing, organizer workflows, and cancellation remain outside the implemented endpoints.
