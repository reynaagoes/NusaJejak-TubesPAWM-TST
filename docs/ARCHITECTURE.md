# Architecture

The repository has two independent npm projects. The TypeScript/Express service owns Cultural Exchange data and rules. The Expo app consumes the REST API through `ApiService.js`. Expo Router provides a root stack for Login and Destination Detail, with tabs for Home, Explore, and Cultural Events.

```mermaid
flowchart LR
    Mobile[Expo app] --> API[Culture API]
    API --> Catalog[Read-only demo catalog]
    API --> SQLite[(SQLite registrations)]
```

## Cultural Exchange

A destination has zero or more cultural events. Each event has a schedule, publication state, and an optional participant limit. A registration belongs to one event and authenticated account. The domain calculates available seats from participant counts. The store checks capacity and duplicate accounts under a SQLite immediate transaction and enforces account uniqueness per event at the database level. Contact details remain in the registration store. Public catalog responses contain event and availability data.

Destination and event records are static demo fixtures. The file-backed SQLite database stores registrations across restarts. Node's built-in SQLite driver avoids a separate database server and native npm add-ons. The initial deployment targets one service instance with its own data volume. Container compatibility and resource use on the actual STB need on-device verification.

## Authentication and partner APIs

The milestone uses one environment-configured demo account. Opaque sessions live in service memory for one hour and disappear on restart. The app keeps its session in memory. Demo registrations use the account as the duplicate-registration identity, so the same demo account can register once per event.

The two partner adapters accept separately configured base URLs and decode responses supplied by the caller. Endpoint paths, response mapping, authentication, and live verification depend on each group supplying its contract. Expo public variables are visible to clients and are intended for URLs.

## Container configuration

`deploy/stb/compose.yaml` defines the Culture API container, a named SQLite volume, and a readiness probe. From the root, the local check is `docker compose -f deploy/stb/compose.yaml config`. The default published bind address is loopback. The STB CPU architecture, OS, container runtime, network, and access details remain open. STB deployment is scheduled outside this milestone.
