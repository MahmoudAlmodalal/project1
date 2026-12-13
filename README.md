# BorrowHub — Frontend Demo

BorrowHub is now a **frontend-only interactive demo** for a university lab equipment borrowing experience. It has no backend, database, API routes, authentication service, or external state.

## What is included

- Arabic-first RTL interface with English toggle.
- Student catalog with search, categories, availability filter, polished equipment cards, and booking modal.
- Student portal and sample admin screens for demonstrating the main product flows. No real equipment is reserved or sent for approval.
- Catalog bookings appear in the browser-only student portal and can be cancelled there. The two-request limit counts pending demo bookings; cancellation opens another slot.
- Responsive visual system based on IBM Plex Sans Arabic, Indigo/Violet brand colors, semantic status badges, and accessible controls.

## Run locally

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`.

> This repository intentionally excludes the previous backend implementation. Admin data and actions shown in the screens are presentation-only demo states.
