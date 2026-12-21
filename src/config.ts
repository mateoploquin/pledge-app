// Runtime configuration. Values prefixed with EXPO_PUBLIC_ are inlined by Expo at
// build time from .env / .env.local (see .env.example).

/**
 * Which world the app talks to (owner, 20 Nov 2026): "development" is the
 * dev server and the pledge-dev Firebase project, with fake data, for the
 * simulator and dev builds; "production" is real users. Set by
 * EXPO_PUBLIC_APP_ENV (eas.json per profile, .env.local on this Mac).
 * Anything but "development" is production, so a store build can't end up
 * on dev data by a missing variable.
 */
export const APP_ENV: "development" | "production" =
  process.env.EXPO_PUBLIC_APP_ENV === "development" ? "development" : "production";

const DEFAULT_API_URL = "http://localhost:3000";

export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? DEFAULT_API_URL).replace(/\/+$/, "");

// PostHog product analytics. The project key is public by design (it can only
// send events, not read them); an env value overrides it, an empty one turns
// analytics off.
export const POSTHOG_KEY =
  process.env.EXPO_PUBLIC_POSTHOG_KEY ?? "phc_ztoSEzTASqxW2qrwL8aDXZmy9onPBG2YuhTL3bVjSA6R";
export const POSTHOG_HOST = "https://us.i.posthog.com";
