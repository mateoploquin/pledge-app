# Pledge — product

What the app does, screen by screen, and the decisions behind it. If a
behaviour here and the code disagree, the code is probably newer: fix the
doc.

## The idea

A screen time coach (owner, 20 Nov 2026). Steve, the coach, looks at your
last week of Screen Time with you; then you pick the apps that take the most
from you, set how much of them is enough per day, choose for how long (7, 15
or 30 days), and give your word. The apps are blocked by iOS Screen Time the
moment the daily limit is hit, until midnight. Giving up early unlocks them
and ends the pledge. Deleting Pledge or revoking its Screen Time access
while a pledge runs ends it too.

No money anywhere (owner, 20 Nov 2026). App Review rejected Pledge 1.0 in
March 2025 under guideline 3.2.2 ("features that charge users when they do
not meet personal targets or goals"), so Stripe was removed: no amount, no
card, no charges, no paid breaks. A pledge is a promise.

The word is "pledge", never "challenge". There is no charity (dropped
19 Nov 2026, don't bring it back without a real agreement).

## Flow

### Opener (`src/screens/onboarding/onboarding.tsx`)

One screen (owner, 10 Nov 2026): a film loops behind it, muted, under the
shade, vignette and grain (`assets/video/opener-dive.mp4`, a test clip;
`OPENER_FILM` in the file switches back to the still sun). The logo lockup
and "THE WORLD AWAITS" on top, "RECLAIM YOUR LIFE." at the bottom, and "TAP TO
START" centred at the bottom, apart from it, in spaced caps, fading slowly in and out (still with
Reduce Motion); a tap anywhere on the screen starts: it opens the coach
(`COACH_OPENING` in the file; false goes straight to the pledge steps,
mirror first). No button, no sign-in buttons and no "I already have an account":
the pledge steps ask for an account just before the seal, and that step
signs returning users in. "Cancel" on the first step comes back here. The
welcome and the four-beat deal that used to follow sign-in were removed.

### Coach (`src/screens/coach`)

The opening of the screen time coach (owner, 20 Nov 2026; Paper page "07
Coach pivot", artboard "Coach D · Max, one continuous take"). Steve (a
working name, `COACH_NAME` in `coach-take.ts`) is the last-light sun. He
says hello a line at a time ("Hey there." "I'm Steve." "I'm here to help you
get your time back from your phone." "Less of the noise," "more of the
*signal*." "But first, I want to see where your time actually goes."; a tap
skips to the ask), then asks "Mind if I look at your Screen Time? It stays
on your phone." with one button, "Sure, take a look", which asks Screen
Time access. Refused: "No worries. I can't help without it, but it's in
Settings whenever you're ready." Allowed: "Thanks. Okay, let me have a
look…", the sun folds into three typing dots while reading, then the
report extension's `coachTake` film plays (about 15 s): the same dots
spread into last week by the hour (the worst 3 hours orange), then into a
life in years, then gather back into the sun. Its lines are picked by
rules from the real week; there is no on-device model (Apple Intelligence
wasn't reliably available on the owner's phone). Then the app's sun rises
and asks "So tell me. When do you most wish you weren't on it?" with
quick answers (When I wake up, At work, In bed, With friends, Studying) or
the user's own words, and hands over to the pledge steps with
`{coached: true}`, which skips the mirror. The answer is not saved with
the pledge yet. On the simulator (or a build without the extension) access
is taken as given and the film is skipped, straight to the question.

After that the pledge steps are Steve's conversation, and each question
follows from the answer before (owner, 21 Dec 2026): he says something back
to the last answer, then asks. The when → "If you had that time back, what
would you do with it?" (purpose) → "So which apps get in the way?" (apps) →
his plan, "Here's what I'd do: N minutes a day on these, for N days. Sound
fair?" ("Let me change it": "Your call. How much time a day for these?",
"And for how many days?"). The replies and the plan line are in
`src/screens/coach/recommend.ts`, the questions in `instructions.tsx`.

### Making a pledge (`src/screens/onboarding/instructions.tsx`)

One question per screen, "STEP n OF N" top right, a solid ivory
"Continue" and a quiet "Back"/"Cancel" pinned at the bottom, content
dissolving between steps (v2, owner 8 Nov 2026). The first pledge reads as a
story (owner, 17 Nov 2026): what your screen time adds up to in a life, what you'd do with it back,
which apps take it, then the terms and the seal. Steps, in order (owner,
20 Nov 2026: mirror unless coming from the coach → purpose → apps → limit →
duration → sign-in if signed out → seal):

| Step | Question | Control | Continue is enabled when |
| --- | --- | --- | --- |
| mirror (first pledge only, only when the report extension is bundled, and not after the coach, which already showed the week) | Let's look at your screen time. | Asks Screen Time access immediately, then tells last week's Screen Time (all apps, all devices) as a story in four beats, each in the same order (owner, 18 Nov 2026: "dots, phrase, number"; readers are distracted and have no attention to spare): the last words fade, the squares grow (one ivory square per hour on the phone, a pile filled in rows like a calendar, the view pulling back to fit it), then the phrase, then the number. One shape for every beat, Inter only, told to the user straight (owner, 18 Nov 2026: "look at the user dead straight and show him his problem"; direct words, "this week", "this month"): a sentence that opens on its time frame in bold, the number with its unit big, "on your phone.": "**This week**, you spent **36 hours** on your phone." → "**This month**, you'll spend **7 days**" → "**This year**, you'll spend **79 days**" → then the life said slowly, with pauses (owner, 18 Nov 2026: "In your life. Pause. Give a person time to understand what that means. That's 13. Pause. Years on your phone."): "**In your life.**" alone for 2.2 s, then "That's", the number (0.6 s later), then "**Years**", Inter SemiBold 64 with a capital Y (1.8 s later, fading in over 1.1 s), then "on your phone." (STORY.life) (24-hour days, an 80-year life; month, year and life are last week's pace carried forward, as iOS keeps only a few weeks). The week's squares appear one by one at a steady beat; the others grow in log steps. The life keeps the year's square size and floods down past the box in rows exactly as wide as the content, fading before the bottom, with a running count ("109,500 HOURS · ONE SQUARE, ONE HOUR"); then the view pulls back over 2.4 s until the whole life is on screen (owner, 18 Nov 2026: "zoom out and see the magnitude of the dots"), the hours gathering into days on the way so it never turns to mush (19 Nov 2026): it lands on one square per day, whole points, and the count reads "4,563 DAYS · ONE SQUARE, ONE DAY" (see docs/design.md); a 1.2 s pause; then they fade away and the last words take their place and stay. A report can't be tapped, so it plays on its own (about 25 s; Continue works throughout). Reduce Motion shows the last words only. Never an empty page: with no Screen Time data the same story is told about most people (the same four sentences with the average: 26 hours, 5 days, 57 days, 13 years; 3h 45m a day, DataReportal 2024; `averageDayHours`/`lifeYears` in SocialCut.swift, `AVERAGE_DAY_HOURS`/`LIFE_YEARS` in screen-time-mirror.tsx). Where iOS can't draw the report at all (no extension, the simulator) the app tells the same average story (Paper B1b). A report iOS silently fails to draw can't be detected. | Screen Time access approved, and the story told to its last number (owner, 18 Nov 2026). The report can't tell the app when it ends, so on a phone Continue opens after the story's length (about 34 s, from STORY) plus a second for iOS to start the extension; the app's own story signals its end; with Reduce Motion, at once |
| purpose (every pledge, owner 11 Nov 2026; picks 16 Nov 2026; straight after the mirror, 17 Nov 2026) | What would you do with that time back? ("What's this time for?" on a pledge without the mirror) | Four picks styled like the length step: Sleep, Focus, People, Presence; any number can be picked, each tap picks or drops one (owner, 18 Nov 2026). No text box (owner, 17 Nov 2026: the keyboard covered the picks). The last pick crossfades its film in behind (dropping it goes back to the one before) (`reason-sleep/focus/people.mp4`, Presence `reason-presence.mp4`, a couple watching the sun set over the sea; Pinterest, maker's approval still to get). The button reads "Skip for now" until a pick. Saved with the pledge in the order picked, as "Sleep, People"; analytics gets only the picks and how many | always |
| apps | Which apps take it from you? | "Choose apps" opens Apple's picker (never on its own, owner 31 Oct 2026); after, the chosen apps, "N apps chosen" and an underlined "Change apps" | at least one app, category or site chosen |
| limit | Set your daily limit. | the choice first (owner, 18 Nov 2026: make it obvious what to do): the slider 0–120 min with ticks 0/30/60/90/120 and presets 30/60/90, 0 meaning blocked all day; under it, what the limit gives back, personal (owner, 18 Nov 2026: "based on the numbers we saw on the first screen ... how many years of my life I'm getting back"): one sentence, nothing else (owner, 18 Nov 2026: "It has to be OBVIOUS what it means. Anything else is noise."): "You get back / **9 years** / of your life." (the number large; last week's daily time on the chosen apps less the limit, over an 80-year life, drawn by the report extension's `timeBack` view); "You already stay under this." when the limit is above their use. The report reads all of last week and picks the chosen apps out itself (asked for only those apps, it never drew on phones, 19 Nov 2026); if the data hasn't come in 2 s it draws from the average day. On 667-pt screens (iPhone SE) the gaps above the slider and the sentence tighten so it clears the button. The limit reaches the extension through the App Group (`pledgeReport.limitMinutes`) and the view checks it twenty times a second and redraws on a change, so the picture follows the slider without restarting the report. Without data for those apps, or where iOS can't draw the report (the simulator), the average day (3 h 45 min) in the app's own copy (`TimeBackFallback`) | always |
| duration | How long will you uphold that for? | 7 / 15 / 30 days | always |
| signin (only when nobody is signed in) | Put your name to it. | "Continue with Apple" and "Continue with Google" at the bottom, above a quiet "Back" (owner, 18 Nov 2026: "move this down", where the thumb is). Signing in moves on by itself to the seal | signed in |
| seal (every pledge, always last; owner 16 Nov 2026) | (none; the promise is the screen) | A poster (owner, 19 Nov 2026, worked out in the Seal Lab artifact). It comes in gradually (owner, 19 Nov 2026): the screen opens on the same ground as the step before, the film fades up over it (1.8 s, from its first frame or 0.7 s at most), the promise follows from 40 % of that and the hold button from 60 %. Then: the owner's footage of the sun setting behind a hill fills the screen (a third-party clip: maker's approval needed in writing before the App Store), film grain over it. At rest the sun's light is alive but the sun stays put: `seal-rest.mp4`, 2 s of the footage with the sun held in place, only the sun and its glow moving, looped and played at 2.6× (`scripts/make-seal-rest.py`). On it, the promise in plain words, one face in two sizes, ivory: "**30 min a day. 30 days.**" and "On my word." ("Apps blocked all day." at 0; no amount since 20 Nov 2026), then a signature line with "SIGNED 19 NOV 2026" under it. Tap the line to change the name. The whole screen is held. The hold is made obvious (owner, 19 Nov 2026: "some users might not understand it"): "Press and hold to seal" sits in an ivory-outlined pill that breathes gently while nobody holds it (from 1.2 s, 2.2 s a breath; not with Reduce Motion), fills with ivory left to right as it is held, and a tap let go too soon buzzes (warning haptic) and reads "Keep holding to seal" for 2.6 s. Holding: for one breath (4 s, `seal-set.mp4`, the footage's 5.4 to 13.9 s) the sun sets behind the hill and the screen darkens with it, fully dark the moment the sun is gone (owner: no half-dark beat after), haptics building; meanwhile the user's name writes itself on the line in Herr Von Muellerhoff (owner's pick of 16), one unbroken line per word, dots and crossbars after the word, like a pen (`components/ink/signature-ink.tsx`, `utils/signature-plan.ts`). Letting go runs it all back. Then a dramatic close (owner, 19 Nov 2026): the screen is dark and only the signed pledge stays, the name on it (the hold prompt fades); a 2 s pause; the Pledge logo comes up in the middle (1 s; above the pledge if a small screen puts them together); a 1.9 s pause; the signed pledge fades (0.6 s); then the logo moves to its place at Home's top left (0.9 s), and Home follows. About 6.5 s in all (`CLOSE` in seal.tsx). Home then comes into being over that last frame, with no crossfade (owner, 19 Nov 2026: "blur into existence"): the logo is already in place; the ground's light fades up (1.3 s; its grain and vignette are there from the first frame, as on the seal); a blur comes over the screen and clears (0.9 to 2.4 s) while the account button, the headline, each pledge card, the report and the New pledge button fade in one after another, 0.16 s apart, settling 6 pt up (`screens/home/sealed-entrance.tsx`, Home's `entrance: "sealed"` param). Reduce Motion skips it. The pledge starts on the server while this plays; Home waits for both. If it fails, the sunset comes back with the reason. Under the words, small: "Sealing means you agree to the Terms and Privacy Policy." ("Nothing is charged now." removed with money, 20 Nov 2026) Replaces Review and the terms checkbox (`setup/seal.tsx`) | held through |

Sealing: backend records the
pledge (`POST /pledge`), the Screen Time schedule starts, the pledge is
saved locally, device is registered for push, success haptic, Home.

### Home (`src/screens/home/index.tsx`)

The list of pledges, several can run at once (v2, owner 8 Nov 2026). Top:
the logo lockup and an Account icon. A caps headline from the state
("NOTHING ON THE LINE YET.", "ONE PLEDGE RUNNING.", "N PLEDGES RUNNING.",
"THAT'S ENOUGH FOR TODAY.") and "Nothing on it but your word." ("Pick the
apps that take your time, set a limit, give your word." when empty). Each pledge is a glass
bubble (Apple's Liquid Glass on iOS 26) with little in it (owner, 18 Nov
2026: "simpler and smaller with less text"): the apps and the amount on one
small line (the daily limit, "30 min a day" or "Blocked", where the
amount was until 20 Nov 2026), then one quiet sentence with the number in bold, "**35 min**
left today.", "**4 min** left on your break.", "**Blocked** until
midnight.", "**Blocked** all day.", and an ivory bar while minutes are being
counted. Days left and the small print are on the pledge's page. Empty state shows the 7-day
mirror under "YOUR LAST 7 DAYS" with a low sun. When Screen Time access is
off while pledges run: "Your apps aren't being limited.", a warning
("Turning it off during a pledge ends that pledge."), and "Open Settings". A glass "New pledge" starts another pledge. Heartbeat to the backend on every
foreground; forfeited pledges reported back are removed.

**Time back** (under the cards, `TimeRecovered` → `targets/ReportExtension/Recovered.swift`).
Plays once: a "Before" bar and a "Now" bar (daily use of the pledged
apps), the gap turns ember and a copy lifts off, then "**11h** *back.*",
"Since Oct 30, on the apps you pledged." and a small line "All screen
time: 4h 20m → 3h 50m a day". Method (owner's picks, 31 Oct 2026):

- Apps: every running pledge's apps, categories and sites, counted once
  (a pledged category counts whole). Total = everything on the phone,
  shown so time that moved to other apps is visible.
- Device: this iPhone only; blocks only apply here.
- Anchor: the start of the first running pledge. Pledges started later
  are counted from that same anchor (simplification).
- Before: average daily use over the 7 days before the anchor's day,
  counting only days with any recorded use. Under 3 such days: "Not
  enough Screen Time from before your pledge to compare yet."
- Now: average over full days after the start day, up to yesterday. The
  start day mixes before and after; today is not over.
- Back = (before − now) × full days, never below zero ("Not less than
  before yet." when it is).
- Day one (no full day yet): only "Before Pledge: Xh Ym a day on these
  apps. Your first full day counts from tomorrow."
- The numbers never reach JS (Apple's sandbox); the extension computes and
  draws them. How far back iOS serves history is unverified; 7 days plus a
  30-day pledge means a window of up to ~38 days.

### Pledge detail (`src/screens/pledge-detail/index.tsx`)

Said the way onboarding says things (owner, 18 Nov 2026): the time left as
the title ("24 days left."), the pledge's glass bubble as on Home (long
press opens the hidden event log), "TODAY ON THESE APPS" with the top apps
for this selection and ivory bars (when the report extension is bundled),
then "THE PLEDGE" in one sentence: "60 min a day until 6 Dec, on your
word." Quiet "Give up this pledge" opens the surrender
sheet: dark glass, "Wait.", "Unlocking now means giving up this pledge and
breaking your word. You've come this far.", a glass "No, keep going" and a
red-outline "Give up and unlock" (v2, owner 8 Nov 2026; free since 20 Nov
2026). Giving up (`POST /pledge/:id/give-up`, status `given_up`) stops
monitoring and removes the pledge. There is no failure screen afterwards.

While the apps are blocked, the detail screen's footer offers "Take 5
minutes" (ivory button, no count shown; "Unlock my apps" drops to quiet text
below): a free break (owner, 20 Nov 2026; it cost $1 before). Not in the
surrender modal; that stays about giving up (owner, 31 Oct 2026). The
backend counts it (`POST /pledge/:id/break`), the
pledge keeps running, and the apps unlock for 5 minutes on the clock, used
or not (owner changed this from "5 minutes of use", 31 Oct 2026). Up to 3 a
day per pledge, counted on the phone's local date and enforced by the
backend (429 when none are left). The bubble reads "**4 min** left on your break.", on Home and on the pledge's page. A break that would end
after midnight is not re-blocked: the midnight reset unblocks anyway.

### Account (`src/screens/account/index.tsx`)

Opened from the icon top right on Home (v2, owner 8 Nov 2026). Plain on
purpose: onboarding's outlined rows, one per item (owner, 18 Nov 2026), for
Past pledges, Screen Time access
(On/Off), Terms, Privacy and Help (opens Mail to the support address; without a mail app it shows the address), then a quiet
"Sign out" and a red "Delete account".

- **Past pledges**: length and daily limit, end date, and "Kept", "Given
  up" or "Ended" (app deleted or Screen Time off). Old records from before
  20 Nov 2026 may carry `pledgeValue` and status `surrendered`; they show
  as "Given up", never an amount. No streaks, no totals. (Payment method
  and Charges went with Stripe, 20 Nov 2026.)
- **Sign out** is refused while a pledge runs (working default), because
  Pledge would stop watching the apps.
- **Delete account** says it removes the account and pledge history and
  can't be undone. With pledges running it warns that deleting gives them
  up; they simply end. The button always reads "Delete account". Apple
  requires deletion in the app.

### Shield (drawn by iOS from `shieldPayload` in `home.controller.ts`)

Title "That's enough for today." Subtitle "You hit your limit. Unlocking
breaks your word." Primary "Keep my word" closes the shield. Secondary
"Give up and unlock" posts a
time-sensitive local notification; tapping it opens Pledge on the surrender
modal for that pledge. (Shield extensions cannot open apps directly.)

### Completion

When a pledge's end time passes while the app is open or on next launch,
it is completed on the backend (`POST /pledge/:id/complete`), monitoring
stops, and the completion screen shows.

## Rules shown to the user (terms step)

1. Pledge never charges anything.
2. Unlocking early gives the pledge up. Apps stay blocked until midnight
   otherwise; up to 3 free 5-minute breaks a day.
3. Deleting the app, or turning off Screen Time access, ends it.

Legal pages are served by the backend at `/terms` and `/privacy`
(`backend/src/legal.ts`).

## Numbers

| | value | where |
| --- | --- | --- |
| Daily limit | 0–120 min, 0 = full block | `set-time-limit.tsx` |
| Duration | 7 / 15 / 30 days, default 30 | `set-duration.tsx`, `CHALLENGE_DURATION` |
| Day boundary | midnight, device local time | Screen Time schedule |
| Pledge end | start + N × 24 h exactly (DST-safe) | `pledgeEndsAt` |
| Usage tick | every 5 min | `TICK_MINUTES` |
| Break | free, 5 min on the clock, 3 a day per pledge | `BREAK_*` in `home.constants.ts`, backend `BREAKS_PER_DAY` |

## Decisions taken (don't reopen)

- No money anywhere (owner, 20 Nov 2026): App Review's guideline 3.2.2
  bans charging users for missing their own goals (Pledge 1.0 was rejected
  for it in March 2025). No amounts, cards, charges or paid breaks; don't
  bring Stripe or In-App Purchase penalties back. This replaces "paid
  breaks stay on Stripe" (19 Nov 2026) and $0 pledges (19 Nov 2026).
- Opener film is the owner's own montage (`assets/video/montage.mp4`),
  stitched into a seamless loop. Not the earlier generated clip, not stock.
- No sign-in on the first screen, no welcome and no deal before the first
  pledge step (owner,
  10 Nov 2026). It used to be told after sign-in as a welcome plus four
  beats (29 Oct 2026, after testers said they did not know what they were
  signing up for); the seal now carries that, and since 20 Nov 2026 the
  coach opens the app. Not a carousel to swipe either. Still no
  slide-to-unlock splash, no separate payment page, no progress bar on Home, no failure screen after surrender, no hint
  texts under controls.
- The whole app is in the ink/cream/serif style (see `docs/design.md`).
- Time presets 30/60/90 only; slider can reach 0 (full block).
- Days left is rounded up everywhere.
- The 7-day mirror is the first step of the first pledge when the coach
  didn't come first, number at 44 pt.
- The mirror and top-apps panels are display-only (Apple sandbox); the
  numbers never reach JS or the backend, and this cannot be worked around.
- The report extension ships in store builds (Apple approved it).

## Open decisions (ask the owner, don't guess)

- Shield look: an animation is impossible; options offered were solid ink
  with a cream "p" icon, ember accent, or a still from the montage. No pick.
- Coach: the opening is built (Steve, 20 Nov 2026, see "Coach" above); what
  comes after the first question isn't decided, and the answer isn't saved
  yet. The coach is called Steve (owner, 20 Nov 2026; was Max, a working name); `COACH_NAME` in coach-take.ts. The earlier text coach v1 (11 Nov 2026,
  commit `a6ea121`) was removed 16 Nov 2026. Voice still planned (LiveKit
  full-duplex talker + Claude as the thinker, per-user folder, triggered
  from the shield and a daily check-in, free, English only). Design
  artifact: https://claude.ai/artifact/5ZYnYWAo4MGoUB1Y7tgEC2. Not started.
- Dynamic limits from a coach/agent: the phone enforces, so an agent can
  only push a new schedule to the app (push or live session); app choice
  always needs the user's thumb in Apple's picker. Hours can be set
  without the user.

## Known issues (29 Oct 2026)

- A TestFlight tester (build 20) saw the first pledge step blank: dots and
  buttons drawn, question and content invisible. Not reproduced yet; a
  local Release build is on the owner's phone to check. Suspects: the
  fade-through wrapper's entering animation, or a device setting (Reduce
  Motion). See `docs/architecture.md` → Known issues.
- Disabled buttons looked enabled (press animation overrode the dim).
  Fixed in `pressable-scale.tsx`. That fix then left a re-enabled
  Continue looking dim on the limit and duration steps (still tappable);
  the dim now runs through a shared value so it always updates (30 Oct 2026).
