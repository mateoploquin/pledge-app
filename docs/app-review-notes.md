# App Review notes for Pledge

Paste the "What to tell App Review" section into App Store Connect under
App Review Information → Notes. Fill in the demo account first.

## What to tell App Review

Pledge is a screen time coach. A coach looks at the user's last week of
Screen Time with them; then the user picks apps, sets a daily limit and
chooses a duration (7, 15 or 30 days), and gives their word. The apps are
blocked by Screen Time once the daily limit is hit, until midnight. The user
can take up to three free 5-minute breaks a day, or give the pledge up at
any time, which unlocks the apps.

There are no payments of any kind. Pledge charges nothing, sells nothing and
has no In-App Purchases: no amounts, no cards, no paid breaks, no penalties.
(Pledge 1.0 was rejected in March 2025 under guideline 3.2.2 for charging
users who missed their own goals; all money was removed.)

Why the app uses Family Controls / Screen Time:

- FamilyControls authorization: to let the user pick the apps they want to
  limit, with Apple's own picker. The app never learns which apps were
  chosen; it only holds opaque tokens.
- DeviceActivityMonitor extension: to count usage of the chosen apps
  against the daily limit and apply the shield when it is reached.
- ShieldConfiguration and ShieldAction extensions: to draw the block
  screen and offer "Keep my word" or "Give up and unlock", which opens the
  app.
- DeviceActivityReport extension: to show the user their own last week of
  screen time (the coach's first look and the 7-day summary). This runs in
  Apple's sandbox; no usage data leaves the device.

Sign in: Sign in with Apple or Google. Screen Time works without an
account: the coach, Screen Time access, the app picker, the limit and the
duration all come first, and sign-in is asked for only at the very end,
just before the user seals the pledge. The reviewer can use their own Apple
ID; check whether a demo account is still needed.

Demo account:
- Email: [create a test account and put it here]
- Password: [here]

How to test in under two minutes:
1. Tap anywhere on the first screen. The coach says hello; tap "Sure, take
   a look" and allow Screen Time access. Watch last week's summary, then
   answer the question (any quick answer).
2. Pick one or two apps in the picker, set a limit of 0 minutes (full
   block), 7 days, sign in, then press and hold to seal.
3. Open one of the chosen apps: the Pledge shield appears.
4. Tap "Give up and unlock" on the shield, then confirm in Pledge: the
   pledge ends and the apps unlock. Or tap "Keep my word" and the app stays
   blocked. In Pledge, the pledge's page also offers "Take 5 minutes" while
   the apps are blocked.

## Before submitting

- [ ] App Privacy questionnaire: collects email, name, device token for
      push, in-app activity (Product Interaction, User ID; Analytics, not
      tracking). No payment info. No tracking.
- [ ] Screenshots from the real device: opener, coach, apps step, limit
      step, seal, Home with a running pledge, pledge detail, shield.
