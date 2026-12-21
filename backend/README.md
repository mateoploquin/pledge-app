# Pledge backend

Small Hono API the Pledge iOS app talks to. Verifies Firebase ID tokens, records
pledges, their free breaks and how they end, and detects a deleted app through
APNs. There is no money anywhere (20 Nov 2026: App Review rejects money
penalties under guideline 3.2.2).

## Endpoints

All routes except the first two require `Authorization: Bearer <Firebase ID token>`.

| Method | Path                       | Purpose                                                   |
| ------ | -------------------------- | --------------------------------------------------------- |
| GET    | `/health`                  | Liveness                                                  |
| GET    | `/terms`, `/privacy`       | Legal pages (no auth)                                     |
| GET    | `/cron/check-devices`      | Daily Vercel cron (`CRON_SECRET`)                         |
| POST   | `/auth/firebase/signup`    | Upsert the user record (`{ displayName? }`)               |
| POST   | `/device`                  | Register the APNs token                                   |
| POST   | `/heartbeat`               | Check in; lost Screen Time access ends running pledges    |
| POST   | `/pledge`                  | Create `{ id, timeValue, durationDays, purpose?, startedAt }` |
| GET    | `/pledges`                 | Active pledges (`?status=all` for every one)              |
| POST   | `/pledge/:id/complete`     | Mark a pledge completed                                   |
| POST   | `/pledge/:id/give-up`      | End a pledge early (free)                                 |
| POST   | `/pledge/:id/break`        | Free 5-minute break, 3 a day per pledge (`{ day }`)       |
| DELETE | `/account`                 | Delete the user's data and Firebase user                  |

Data lives in Firestore: `users/{uid}` with `pledges` (each with `breaks`) and
`devices` subcollections.

## Setup

1. Firebase console (project `pledgetrial`): enable **Firestore** (production mode is
   fine, the server uses admin credentials), then Project settings > Service accounts >
   *Generate new private key*.
2. `cp .env.example .env` and fill it in.

## Run locally

```bash
cd backend
npm install
npm run dev          # http://localhost:3000
```

Point the app at it with `EXPO_PUBLIC_API_URL=http://<your-mac-ip>:3000` in the app's
`.env.local` (a physical iPhone cannot reach `localhost`).

## Deploy to Vercel

```bash
cd backend
vercel link           # create / pick the project
vercel env add FIREBASE_SERVICE_ACCOUNT
vercel --prod
```

Hono is detected automatically; `src/index.ts` exporting the app is the function
entrypoint. Set `EXPO_PUBLIC_API_URL` in the app to the production URL.
