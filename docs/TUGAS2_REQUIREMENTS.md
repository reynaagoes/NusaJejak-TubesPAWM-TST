# Tugas 2 requirements

| Course | Deliverable | Evidence |
| --- | --- | --- |
| TST | Lightweight TypeScript/Express REST microservice | `services/culture-api` uses Express, Zod, and built-in SQLite. |
| TST | Retrieve cultural events | List and detail at `GET /api/events` and `GET /api/events/:id`. |
| TST | Retrieve related destinations | Destination catalog and detail include the event relationship. |
| TST | Register participants | `POST /api/events/:id/register` validates and persists a registration. |
| TST | Health-check endpoints | `GET /health` and `GET /ready`. |
| TST | Dockerfile and initial Compose | Configuration in `services/culture-api` and `deploy/stb`. |
| TST | STB deployment | Deferred by scope. Hardware and access details are pending. |
| PAWM | Expo and at least four functional screens | Home, Explore, Cultural Events, Destination Detail, and Login. |
| PAWM | Stack and Tab navigation | Expo Router route layouts under `apps/mobile/app`. |
| PAWM | Login form with validation | Email format and password length in the app, credential validation in the API. |
| PAWM | ApiService.js and own microservice integration | `apps/mobile/src/ApiService.js` supplies login, destinations, events, and registration. |
| PAWM | APIs from two other student groups | Two adapter slots implemented. Live integration is blocked on both API contracts. |
| PAWM | GitHub repository | Existing destination checkout has a GitHub remote. Milestone changes are local. |
| PAWM | README and application demo | README contains two-terminal preview commands and a live demo walkthrough. |

See [Development status](DEVELOPMENT_STATUS.md) for observed verification results.
