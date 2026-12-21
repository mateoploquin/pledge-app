# Steve — spec (draft)

What the app is becoming. Nothing here is built yet: `docs/product.md`
describes the app as it is today and is rewritten as this lands. Decisions
are dated; everything else is a proposal until the owner says so.

## Why (owner, 23 Nov 2026)

> "My purpose here is to put AI's intelligence at the service of personal
> development and self improvement." The end goal is "to go deeper and
> enable breakthroughs and build confidence".

The app is centred on Steve, the agent: his ability to talk with the user
and to understand them over time. It is not centred on a mechanism.

**North star (proposal).** Steve helps you keep promises to yourself. Each
promise you keep is evidence that you can, and that evidence is where
confidence comes from. Psychology calls these mastery experiences, the
strongest source of self-belief. A **breakthrough** is seeing something
true about yourself that you couldn't see before, then acting on it.

## Each user has their own agent (owner, 23 Nov 2026)

> "Each user needs to have its own agent that has as its only goal to
> understand him as deeply as possible. To understand who he is and his
> true purpose in life, not just surface bs. The agent must be very
> proactive in going to search for context ... It must reliably be capable
> of using the phone and the browser to fetch this context."

So Steve is not a chat feature. He is one agent per person, running on the
server between conversations.

**The method.** Data shows *what* someone does; purpose lives in *why*,
which only conversation reaches. So the agent:

1. **gathers** context from every source the user has opened to it;
2. **forms hypotheses** about them, kept with confidence and evidence;
3. **tests** those hypotheses by asking (a specific question beats a
   generic one: "You've cancelled the gym three Mondays running, and
   Monday is your 1:1 with your manager. What's Monday like?");
4. **revises** its model of the person.

Purpose, values and the deeper patterns are hypotheses Steve holds
loosely and confirms with the user, never conclusions he announces.

**What "use the phone and the browser" can mean.** These are the hard
limits:

- **The phone.** iOS lets no app read other apps, messages, notifications
  or the screen, and there is no computer use for an iPhone app. Steve
  reaches the phone only through what Apple opens to apps, each behind its
  own permission (see Context sources).
- **Accounts.** The reliable, proactive route is OAuth to services the user
  connects. The server can read them whenever Steve wants.
- **The browser.** A server-side browser is used for the public web
  only: the user's own public footprint (name and handles they give
  him, with consent), and anything they ask about. It is never used to
  drive logged-in sites with stored passwords. That is fragile, breaks
  those sites' terms, and means holding credentials. Accounts do that job.

## The ontology of a person (owner, 24 Nov 2026)

> "Really do thorough research on who I am and what I've done, and
> hopefully even find deeper connections and maybe people it can call to
> get specific data points on me ... building the ontology of a person
> through agentic harnesses."

Steve's model of the user is a graph, not a profile:

- **Nodes:**
  - people;
  - places;
  - organisations (schools, teams, employers);
  - projects and works;
  - eras of their life;
  - events;
  - values;
  - patterns.
- **Edges:** how these connect. For example: studied at, built with,
  left because, keeps returning to, lights up talking about.
- **Every claim carries:**
  - its source (a page, a call, a conversation, a connected account);
  - when it was found;
  - a confidence;
  - whether the user confirmed it.

Unconfirmed claims are hypotheses (see Memory).

The graph is the substrate. The point is what it lets Steve notice: the
thread that runs from a high-school project to the current job, or the
same kind of person in every story they tell.

### Deep research on the user (web)

- **Each user has their own research agent and harness** on the server.
  It has a real browser (reliable browser use, owner) and search, and it
  works in long background runs. It goes as far as the public web goes:
  - old school and university pages;
  - competition results;
  - press;
  - talks and podcasts;
  - archived sites (the Wayback Machine);
  - code;
  - publications;
  - sports records;
  - public social posts.
- **It is seeded** from the verified identity (below), the accounts the
  user connected, and what the user tells Steve. Each run's findings go
  through the reader step (Harness) into the graph. Each run ends with
  questions for the user ("I found a 2014 robotics team page with your
  name on it. Tell me about that.").
- **The user starts and steers it.** "Go deep" is a deliberate, paid act:
  Steve says what he'll look for, roughly what it costs, and asks.

### People who know you (calls)

The off-internet layer:

1. The user names people (a parent, a sibling, an old coach or teacher, a
   cofounder, a friend), with a number and why they matter.
2. Steve calls them directly, with no text or email first (owner, 24 Nov
   2026, after checking with a lawyer). The call is voice (Realtime over
   SIP and a phone number).
3. The first thing said is the context:
   - Steve is an AI agent;
   - who he's calling about, and that the user asked him to;
   - that he's collecting information about that person.

   For example: "Hi, I'm Steve, an AI agent working with Mateo. He asked me
   to call you. I'm gathering what people who know him remember about him."
   - The call goes on only if they're happy to talk.
   - It asks to record, and says what the user will see.
   - Anyone can stop at any time.
4. Steve asks open, specific questions, built from the graph's gaps ("What
   was he like at fifteen? When did you see him most alive?"). It is a
   360, the most direct route to a breakthrough.
5. What they say goes into the graph as their view, attributed to them.
   They can ask for it to be withdrawn.

**Institutions** (schools, former employers, clubs). Steve never calls
them as the user, and never claims to be the user or to act with
authority he doesn't have. That would be pretexting, and for records
like school files (FERPA) it is illegal. Instead Steve:
- drafts the user's own request for their own records (a transcript,
  yearbook, references, a GDPR subject access request);
- gets the user to sign and send it;
- reads what comes back (Share to Steve, or email).

He may make a disclosed call to ask how to request records, when the user
asks him to.

### The subject is the user, provably

The guard that makes the rest possible. An agent that researches a person
deeply and calls the people around them would, in anyone else's hands,
be a tool for stalking.

- **Identity is verified before any deep research or call.** This means an
  ID check with a liveness selfie (Persona, Stripe Identity or similar),
  plus ownership of the accounts used as seeds, proved by connecting them.
- **Research targets only the verified user.** People found along the way
  are context about the user, never new subjects to research.
- **The user names everyone who gets called.** Steve never discovers a
  number and calls it.

### Voice and research together

The voice conversation never waits on the browser.

- **Voice delegates.** When something is worth digging into, Steve calls a
  tool that starts a background research run ("Let me look into that.")
  and keeps talking.
- **Findings come back whenever they're ready:**
  - In the live call, if it's still going: the server pushes a short
    result into the Realtime session, and Steve picks a natural moment to
    bring it up.
  - Otherwise, at the next conversation, or by a notification.
- **Calls to people run on the server** as their own Realtime sessions,
  each with its brief from the graph. They are summarised into the graph
  afterwards, then discussed with the user.

### Paying for it

Research runs, browser minutes and calls cost real money, so they are
paid.

- **Proposal:**
  - a subscription that includes Steve himself (conversations, check-ins,
    memory);
  - research credits for deep runs and calls.

  Before each run or call, Steve says what it will cost.
- **Apple.** Inside the app this is digital service, so it is sold through
  in-app purchase (guideline 3.1.1).
- **Limits.** Every agent has a hard monthly spend cap.

## Decisions taken

- **Cutting the noise is the vehicle** (owner, 21 Dec 2026: "the goal
  is a coach that helps you figure out yourself and your life; cutting the
  distraction and noise is the vehicle to achieve that"). This reverses
  the 23 Nov decisions "No pledges" and "No Screen Time at all". Screen
  Time, the film, app picking and blocking stay. Steve is the product;
  noise is where he starts.
- **The app is called Steve** (owner, 21 Dec 2026: "Pledge references
  like a punishment"). Display name, logo wordmark (STEVE, same serif and
  spacing, `assets/brand/steve-*`) and landing page changed; bundle id,
  scheme and code names stay `pledge`. Still to do: App Store Connect
  name, the Terms and Privacy pages (`backend/src/legal.ts`), Paper.
- **The pledge stays, as Steve's experiment** (21 Dec 2026, proposal the
  owner went ahead with). A pledge is the promise to yourself the North
  star is about: Steve proposes it, you accept it with one tap and seal
  it. What got in the way was the form around it (sliders, durations,
  step counters), not the promise. The app stays "Pledge"; the promise is
  "your word".
- **Onboarding collects only what Steve needs to act** (owner, 21 Dec
  2026: "absolutely intentional and methodical; anything we ask for adds
  friction"). Each ask must change what Steve does next and give
  something back at once. Values, purpose, people and history are learned
  over weeks in conversation, never asked up front. In order:
  1. Screen Time access (gives back: the film, your week to your life);
  2. "If you had that time back, what would you do with it?" in the
     user's own words or voice, chips as a shortcut (the coaching seed;
     Steve says it back);
  3. "When does it take you?" (the moment to protect);
  4. which apps (blocking needs them);
  5. Steve's plan, one tap, then the seal (limit and length are his to
     set, changeable, never asked);
  6. "I'll check in tonight at 9, okay?" (notifications; without
     check-ins there is no coaching loop);
  7. sign-in, "so I remember you".
  Not built yet: today's order is when → purpose (chips only) → apps →
  plan, and there is no check-in ask.
- **No money anywhere** (owner, 20 Nov 2026). App Review rejected money
  penalties under 3.2.2.
- **Steve is the sun**, the logo's flat ivory disc, and he is the same
  Steve everywhere (owner, 20–23 Nov 2026). He works in text and in
  full-duplex voice (built on 23 Nov 2026).

## Who Steve is

A coach, not a therapist and not a friend pretending to be human. He is warm
and direct, and he has a sense of humour.

**He always:**
- asks before he advises, and is curious about the person in front of him;
- remembers what he was told and brings it back at the right moment;
- keeps things small: one step at a time, and only steps the person picks;
- tells the truth kindly rather than flattering;
- notices and names progress, with the evidence for it.

**He never:**
- diagnoses or gives medical advice;
- shames;
- uses streak guilt or fake urgency;
- pretends to be a person;
- keeps someone talking for its own sake.

His copy rules carry over from `docs/design.md`: casual, short sentences,
no dashes.

## The loop

**Notice → Name → Try → Reflect → Remember**

1. **Notice.** Without Screen Time, this comes from what the user says in
   conversations and check-ins.
2. **Name.** Steve helps put words to what's underneath: avoidance,
   boredom, fear, loneliness, wanting something.
3. **Try.** The user and Steve agree on one small experiment (see
   Moments). It is a promise to yourself, with nothing enforced.
4. **Reflect.** At the next check-in: did it happen, what came up?
5. **Remember.** Steve's picture of the person updates. Over weeks it
   becomes the story of how they changed, told back to them.

## Moments

Where Steve shows up. Each becomes a Paper artboard before it is built.

1. **First conversation** (onboarding).
   - The opener, then Steve's hello.
   - His first question: what you'd like to work on, answered with quick
     answers or your own words.
   - A short exchange, then sign-in ("so I remember you"), then Home.
   - He leaves with one thing he'll ask about next time.
2. **Home.**
   - Steve, his one line for right now (from memory, the hour and the last
     check-in), what you're working on together, and "Talk to Steve…".
   - Nothing to manage.
3. **Talk, any time.** Text or voice (built), with memory in it.
4. **Check-in** (daily, at a time the user picks; proposal: evening).
   - Two minutes, voice or text.
   - How was today, did the experiment happen, one thing to carry into
     tomorrow.
   - A local notification brings the user to it.
5. **Experiment** (proposal).
   - One small, concrete thing for the next few days, chosen by the user
     with Steve. For example: "Text Sam before Friday" or "Ten minutes of
     writing before work".
   - Checked at check-ins. Kept ones add to the evidence; missed ones get
     curiosity, not blame.
6. **Look back** (weekly).
   - What came up, what was kept, and a pattern Steve noticed.
   - The place for breakthroughs: "Every time you mentioned your manager
     this week, you didn't do the writing."
7. **What Steve knows.**
   - A page that shows his memory of you in plain sentences.
   - Every line can be corrected or deleted.
   - This is for trust, for accuracy, and for Apple.

## What Steve knows (memory)

The core of the system. Proposal: four kinds, all on the server and tied
to the account.

| Kind | What | Changes |
|---|---|---|
| Profile | Name, what matters to them, people in their life, what they're working on, what tends to get in the way | Slowly, by confirmation |
| Threads | Ongoing themes ("confidence at work", "sleep") with their story so far | Each conversation |
| Episodes | A short summary of each conversation and check-in, with its date | Once, after it ends |
| Experiments | What was tried, when, kept or not, what they said about it | At check-ins |
| Hypotheses | What Steve suspects (a value, a pattern, a purpose), with confidence, evidence and source, and whether it was confirmed by the user | Gathering raises them; conversation confirms or drops them |
| Facts from sources | Plain facts drawn from a connected source, each tagged with that source so disconnecting forgets them | When a source changes |

**Rules for memory:**
- The model writes memory only through a separate step after a
  conversation (below), never mid-reply.
- Memory never stores raw transcripts after summarising. Proposal: keep
  them 30 days for evals, then delete.
- Deleting the account deletes all of it.

## Context sources

Every source except conversations is opt-in, one at a time, and asked for
when Steve can say why ("so I can see what your weeks are really like").
Each one shows on What Steve knows, with a switch to disconnect it and
forget what came from it.

**Always**
- **Conversations** (text and voice transcripts). These are the primary
  source, and the only one that reaches "why".
- **Check-ins**, structured:
  - mood (1–5);
  - energy;
  - did the experiment happen;
  - one free line.

  This makes patterns countable.
- **Experiment outcomes.**

**On the phone** (iOS APIs, each with Apple's permission prompt)

| Source | What it tells Steve | Notes |
|---|---|---|
| Journaling Suggestions (iOS 17.2+) | Moments: places, workouts, photos, music, people contacted, State of Mind | The user picks each moment, so it is a prompt rather than a feed. Apple built it for this. |
| Calendar, Reminders (EventKit) | What the weeks are full of, what keeps slipping | Read in the background from the app |
| HealthKit | Sleep, activity, State of Mind | |
| Photos (with vision) | People and places that matter | Very sensitive. User-picked only, not the whole library (proposal) |
| Significant locations | Routines (home, work, gym) | Very sensitive. Proposal: later or never |
| Share extension | Anything the user sends Steve: articles, screenshots, notes | Fully user-driven |
| Shortcuts automations (App Intents) | Events like "opened Instagram at 1am" | No Screen Time needed, but the user has to set each one up |

**Connected accounts** (OAuth, read on the server, proactively)
- Gmail or Outlook: who they write to and about what. Sensitive, so it is
  summarised and never shown raw.
- Google Calendar.
- Notion or other notes.
- Spotify, Strava, GitHub, LinkedIn (where their APIs allow).

**The public web** (server-side browser and search)
- The user's own public footprint, from the name and handles they give.
- Anything Steve needs to understand what they talk about (their field,
  their company, a book they mention).

**Never**
- Researching anyone but the verified user as a subject.
- Calling anyone the user didn't name.
- Carrying on a call without first saying that Steve is an AI, who it's
  about, and why.
- Claiming to be the user, or hiding that Steve is an AI.
- Stored passwords.
- Anything the user hasn't switched on.

## The harness (engineering)

- **One agent per user, always on.** A durable agent on the server,
  identified by the account. It has:
  - its memory;
  - its open hypotheses;
  - its own schedule.

  It wakes when:
  - a conversation ends;
  - a source has something new;
  - on a timer (proposal: nightly).

  On waking it decides what to look into, gathers, updates its model, and
  queues what to ask next.
- **Gathering and acting are separate.** Email, web pages and shared
  content are untrusted: they can carry text written to steer the agent
  (prompt injection).
  - A reader step turns raw content into plain facts, and has no tools.
  - Only the agent acts, and it sees facts, never raw content.
  - Nothing it reads can send, post or change anything outside Pledge.
- **Research budget.** Per-user limits on background runs, browser
  minutes and model spend, so a curious agent can't run up a bill.
- **One brain, two mouths.** Text (`/steve/chat`) and voice (Realtime)
  share the same system prompt, memory context and tools.
  - Voice gets memory in its session instructions.
  - Its transcript is saved after the call so it can be summarised like
    text.
- **Context assembly** per conversation:
  - the profile;
  - the active threads;
  - the last few episodes;
  - the open experiment;
  - the time and weekday.

  It is kept under a token budget, ranked by recency and relevance.
- **After each conversation** (a background job on the server):
  1. summarise into an episode;
  2. propose memory changes as a diff;
  3. apply the safe ones;
  4. queue the doubtful ones for Steve to confirm with the user next time.
- **Weekly job:** writes the look back from that week's episodes and
  check-ins.
- **Tools Steve can call:**
  - `end_conversation` (built);
  - `propose_experiment`;
  - `schedule_checkin`;
  - `open_page` (what Steve knows, the look back).
- **Reaching out:** local notifications for check-ins, scheduled on the
  phone. Proposal: server push only later, for the weekly look back.
- **Evals** (before any of this ships):
  - simulated people, each with a few weeks of conversations;
  - graded on remembering, accuracy to what was said, not preachy, moves
    the person forward, and safety.

  It runs on every prompt or model change.
- **Limits and cost:** per-user daily limits (built: 80 messages, 15 voice
  calls). Voice is the expensive part, so check-ins default to text if
  cost demands it.
- **Model:** OpenAI today (`STEVE_MODEL`, `gpt-realtime`). It can be
  changed from the server env, with no app update.

## Research harness (proposal, 24 Nov 2026)

Deep, long-running research is not one agent with a browser running for
hours. That would fill its context, grow expensive, get lost, and lose
everything on a crash. Instead, each run is many small, bounded jobs under
a durable orchestrator.

```
start_research(brief)          voice, text, or the nightly wake-up
  1. Plan      planner (frontier model) reads the graph's gaps and the
               brief, and makes a list of leads
  2. Fan out   each lead is a bounded task (budget, time limit, goal)
                 search worker   search + fetch + clean text (most work)
                 browser worker  real browser, only where fetch fails
                 call worker     a Realtime phone call with a brief
  3. Read      reader with NO tools turns raw content into claims and sources
  4. Resolve   same person? match to anchors, score confidence
  5. Write     claims and edges into the graph, with provenance
  6. Re-plan   planner sees summaries and budget left; new leads or stop
  7. Finish    questions for the user, and what to tell them
```

- **Durable.** Each step is checkpointed, retried, and resumable after a
  crash or deploy. A run can pause for days on a question to the user
  ("Is this you?"). On our stack this is Vercel Workflow (or Inngest or
  Temporal); no single function runs long.
- **The browser is the last resort.** Search and fetch do most of the
  work. A hosted headless browser (Browserbase, Steel, or Chromium in
  Vercel Sandbox) is driven DOM-first (Stagehand or Playwright), with
  vision as the fallback. It is used for JavaScript-heavy sites,
  archives, pagination and PDFs.
- **The browser can look, not act.** It may navigate, scroll, open links,
  read, and type in search boxes. It may never log in, submit forms, post
  or buy.
- **Only the reader sees raw content, and it has no tools.** The planner
  sees claims, never page text. This contains prompt injection.
- **Namesakes are the hardest correctness problem.** A claim only counts
  when it ties to anchors: verified accounts, confirmed places and dates,
  other confirmed claims. Weak matches stay hypotheses ("Is this you?"),
  never merged in silently. Precision comes before recall: one wrong
  "fact" read back to the user costs their trust.
- **The graph lives in Postgres (Neon):**
  - entities, claims, edges and sources;
  - pgvector to deduplicate;
  - raw pages in Blob as evidence.

  Firestore stays for the app's own data.
- **Budget is part of planning.** Each run has hard caps on tokens,
  browser minutes and wall clock. The planner sees what's left and stops
  when returns fall off (new confirmed claims per dollar).
- **Voice.** `start_research` returns a run id at once and Steve keeps
  talking. The run's events come back to the phone, which, during a live
  call, adds a short finding to the Realtime session over the data
  channel, for Steve to raise at a natural pause. Otherwise it waits for
  the next conversation or comes as a notification. The spike tries the
  server-side sideband to the same session too, so findings reach a call
  even with the app in the background.
- **Reliability:**
  - Every run, step and claim is traced, and runs can be replayed.
  - The test set starts with the owner (who knows the truth), then
    consenting testers.
  - Scored on: claim precision first, then recall, cost per confirmed
    claim, and the quality of the questions.

**The spike, step 1 (built, 24 Nov 2026):** `backend/src/research/`, run
locally (`npm run research`). It does plan, search, fetch, read, resolve
and re-plan, on a seed file, with search and fetch only. Simplifications
for the spike:
- no browser;
- no Postgres: the graph is JSON;
- checkpoints are files, so a run can resume.

Its output lives in `backend/research-runs/` (gitignored: it is personal
data).

## Safety, privacy, Apple

- **Crisis.** The prompt keeps today's crisis rule (point to local
  emergency help and lines). Proposal: plus a server-side classifier that
  flags conversations for a fixed, careful reply.
- **Not therapy.** App Store copy and Steve himself say he's a coach.
  There are no health claims (guideline 1.4.1).
- **Age.** Proposal: 17+ until there is a safety review for younger users.
- **Disclosure (5.1.2(i)):**
  - a one-time notice, before the first conversation, that messages and
    speech go to OpenAI;
  - the privacy policy says so too.
- **Ownership.** Memory is visible, editable and deletable (What Steve
  knows). Delete account deletes everything.

## What goes from today's app

Superseded in part (21 Dec 2026): Screen Time, the pledge steps and the
seal stay (see Decisions taken). The rest still applies when building
starts, not before:

- **App screens:** the pledge steps and seal, PledgeDetail, past pledges
  and ChallengeCompleted.
- **Screen Time:** the Coach screen's Screen Time ask and film, Home's
  pledge cards and reports, the four extensions, and
  `react-native-device-activity`.
- **Phone services:** the device heartbeat.
- **Backend:** the pledge routes, the device heartbeat, the cron and
  APNs.

**Migration.** Testers' phones have live pledge schedules. Deleting the
old app clears its Screen Time restrictions, so testers delete it before
installing the new build.

## Open questions (owner)

00. **Calls, legally.** Decided (owner, 24 Nov 2026, with a lawyer):
    direct calls, disclosed at the start, in the US first (owner, 24 Nov
    2026). Still to settle:
    - the lawyer's sign-off on the exact opening line and recording ask,
      kept with this doc;
    - states where everyone on a call must agree to recording (California,
      Florida, Pennsylvania, Washington and others). The recording ask at
      the start covers them, so Steve doesn't record until they say yes.
0. **Which sources first?** A first version needs a few that work
   reliably. Proposal:
   - conversations and check-ins;
   - Calendar;
   - Journaling Suggestions;
   - Google (Gmail and Calendar) through OAuth;
   - public web research.

1. **Screen Time.** Gone for good, or back later as an opt-in signal Steve
   can look at with you? That would be watch only, no blocking, and
   decided only when the rest works.
2. **The name.** The app is called Pledge, and there are no pledges.
   Keep it, or rename around Steve?
3. **Experiments.** Are they the right replacement for pledges, or does
   anything that looks like a commitment get in the way too?
4. **Who first:**
   - students;
   - young professionals;
   - anyone.

   This shapes Steve's voice, the safety rules and the age rating.
5. **Check-ins.** Voice-first or text-first? And who picks the time: the
   user, or Steve from what he learns?

## Order of work

1. This spec, agreed.
2. Paper: one artboard per moment (first conversation, Home, talk, check-in,
   experiment, look back, what Steve knows).
3. Harness spikes on dev:
   - one deep research run on the owner (with consent) into a first
     graph, to see how far the web goes and what it costs;
   - a disclosed test call to someone the owner names, over SIP;
   - voice handing a research job to the background and bringing the
     result back into the live session;
   - the memory schema and the summarise job;
   - context assembly;
   - the first evals.
4. Build in slices, each with evals:
   - (a) remove pledges and Screen Time, plus the new onboarding;
   - (b) memory in conversations;
   - (c) check-ins and experiments;
   - (d) the weekly look back and What Steve knows.
