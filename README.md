# NusaJejak Tugas 2

NusaJejak is a Cultural Exchange app for the TST and PAWM courses. This repository contains the Expo app and its standalone Culture API.

| Directory | Purpose |
| --- | --- |
| `apps/mobile` | Expo Router app, native screens, and API clients |
| `services/culture-api` | TypeScript/Express REST service and SQLite registrations |
| `deploy/stb` | Initial Docker Compose configuration |
| `docs` | Architecture, reuse audit, requirements, contract, and verification |

## Preview locally

Install Node.js 24.13 or newer (Node 24 LTS recommended). Run these PowerShell commands from the repository root in two terminals. Use disposable demo credentials and sample participant data.

**Terminal 1 — Culture API**

```powershell
Set-Location services/culture-api
npm.cmd ci
$env:DEMO_EMAIL = 'demo@example.test'
$env:DEMO_PASSWORD = 'preview-only-pass'
$env:DATABASE_PATH = ':memory:'
npm.cmd start
```

Visit `http://127.0.0.1:3000/health` or `http://127.0.0.1:3000/ready`. Omit the in-memory setting to persist registrations to `./data/culture.sqlite`. The API also reads an optional `services/culture-api/.env`. The root `.env.example` lists the variables for both apps.

**Terminal 2 — Expo browser demo**

```powershell
Set-Location apps/mobile
npm.cmd ci
npm.cmd run web -- --localhost --port 8081
```

Open `http://localhost:8081`. If you change the web origin or port, set `WEB_ORIGIN` in terminal 1 and restart the API.

For an Android emulator, run `npm.cmd start -- --android` from `apps/mobile`. The app defaults to `10.0.2.2:3000` on Android. For a physical device, use an SDK 54-compatible Expo Go build, set `HOST=0.0.0.0` in terminal 1 before starting the API, and set `EXPO_PUBLIC_CULTURE_API_URL` in terminal 2 to `http://<computer-LAN-IP>:3000/api`. Run `npm.cmd start -- --lan` and scan the QR code while on the same network. Mobile variables can also be placed in `apps/mobile/.env`.

[Expo Go compatibility and installation](https://docs.expo.dev/troubleshooting/expo-go-version-mismatch/)

## Demo walkthrough

1. From **Beranda**, select **Masuk** and submit an empty form to see validation.
2. Sign in with the demo credentials from terminal 1.
3. Open **Jelajah**, select **Lihat Ubud**, and review visitor etiquette and the related workshop. Use the stack back button to return.
4. Open **Kegiatan**, select **Daftar**, enter a sample name and Indonesian mobile number such as `081234567890`, select consent, and confirm. Check the receipt and updated availability.

## Checks

```powershell
npm.cmd --prefix services/culture-api test
npm.cmd --prefix services/culture-api run typecheck
npm.cmd --prefix services/culture-api run lint
npm.cmd --prefix apps/mobile run typecheck
npm.cmd --prefix apps/mobile run lint
```

- [Development status](docs/DEVELOPMENT_STATUS.md)
- [Course deliverables](docs/TUGAS2_REQUIREMENTS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [API contract](docs/API_CONTRACT.md)
- [Tugas 1 reuse audit](docs/REUSE_AUDIT.md)
