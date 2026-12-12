# PUBG RP Tracker

A mission tracker for PUBG Mobile passes. It lists every mission in a pass,
what each one pays, and turns that into the only number that matters: your
level.

Tick missions off as you finish them. Progress is saved in your own browser
and kept separately for each pass, so two people opening the same page see
their own lists and finishing a season never disturbs the next one.

## What it shows

- **A pass switcher** — every pass on file: the current season, anything
  running alongside it, and past seasons kept for reference.
- **Weekly challenges** — grouped by week, with unreleased weeks locked.
- **Season challenges** — the long list that runs the whole pass.
- **Pass level** — your level, points to the next one, and how far every
  remaining mission would carry you. The headline level is a milestone, not a
  ceiling: levels and points keep counting past it. A pass with no known level
  cost simply leaves this panel out.
- **An adjustable points total** — set what you hold from everything else
  (matches, BP, events, rank rewards) as a raw number or by level, and mission
  ticks stack on top.

Current contents:

| Pass                                      | Missions | Points       |
| ----------------------------------------- | -------- | ------------ |
| Valkyrie Unbound — Royale Pass (current)  | 111      | 10,790 RP    |
| Godzilla Prize Path (current)             | 94       | 8,180 Points |
| Midnight Hunters — Royale Pass (finished) | 111      | 10,790 RP    |

## Running it

```bash
npm install
npm run dev               # http://localhost:5173
npm run build             # production build into dist/
npm run build:standalone  # inlines everything into standalone.html
npm run preview           # serve the production build
```

`standalone.html` in the repo root is the whole app in a single file. Open it
in a browser or drop it on any static host — no build step, no server.

## How the data is shaped

Everything lives in [`src/data`](src/data):

```
src/data/
  types.ts              Pass, Track, Mission
  index.ts              the list of passes
  passes/
    valkyrie-unbound.ts
    godzilla-prize-path.ts
    midnight-hunters.ts
```

A **Pass** is anything with its own missions and its own saved progress: a
Royale Pass season, a Bonus Challenge, a Prize Path, a separate battle pass.
A pass holds one or more **Tracks**, which become the tabs. A track is either
`layout: "weekly"` (grouped by week, with the week selector) or
`layout: "flat"` (one list).

Nothing about weeks, seasons or RP is hardcoded in the UI — it all comes from
the pass, so a pass with no weeks, no levels, or five tracks works without
touching a component.

### Adding a season

Copy an existing file in `passes/`, replace the missions, and list it first in
`index.ts`. Set `active: false` on the one that just ended — it stays in the
switcher, marked "past", and keeps whatever ticks it had.

```ts
export const nextSeason: Pass = {
  id: "frozen-tide", // never rename: saved progress is keyed on it
  name: "Frozen Tide",
  kind: "Royale Pass",
  mode: "Arctic Chronicles",
  ends: "2027-03-18", // from the in-game countdown
  active: true,
  levels: { per: 100, max: 100, unit: "RP" },
  weeks: { total: 8, released: [1, 2] },
  tracks: [/* ... */],
};
```

### Adding a non-weekly pass

A Bonus Challenge or Prize Path needs no `weeks`, and can skip `levels` if it
has no level ladder — the level panel is then left out and the page shows
points and completion only:

```ts
export const bonusChallenge: Pass = {
  id: "bonus-challenge-c7s22",
  name: "Bonus Challenge",
  kind: "Bonus Challenge",
  unit: "Points", // relabels the whole page
  ends: "2027-02-01",
  active: true,
  tracks: [
    {
      id: "bonus",
      label: "Bonus missions",
      layout: "flat",
      emptyNote: "Screenshot them and they slot straight in.",
      missions: [/* ... */],
    },
  ],
};
```

`passes/godzilla-prize-path.ts` is a worked example: four flat tracks, its
own currency, no weeks, and no `levels` — it tops out at Lv. 30 in game, but
the points each level costs is not shown anywhere in the event screens, so
the ladder is left off rather than guessed. Add a `levels` block and the
level panel appears.

### Adding a mission

```ts
{
  id: "w6-headshots",     // unique within the pass; progress is keyed on it
  week: 6,                // omit in a flat track
  tag: "Elite",           // or null, "Friend Boost", "Team Boost",
                          // "Friend Bonus", "Repeatable"
  text: "Eliminate 5 enemies with headshots in Classic Mode.",
  rp: 60,                 // or  rp: null, item: "Crate coupon x1"
  repeats: 1,             // 6 for the repeatable weekly grind
  cards: 2,               // fixed per RP: 30->1, 60->2, 100->4,
                          // 150->6, 200->8. Omit for coupon missions
                          // and the repeatable grind, which have no buyout.
}
```

Changing an `id` resets that mission for anyone who had ticked it. Adding and
removing missions is safe — unknown ids in saved data are ignored.

### Releasing a week

```ts
weeks: { total: 6, released: [1, 2, 3] },
```

The week button unlocks, a new section appears, and every total recalculates.

## How saving works

[`src/lib/store.ts`](src/lib/store.ts) writes one JSON record per pass, under
`pubg-rp-<pass id>`. It prefers a host-provided `window.storage` API when one
exists and otherwise uses `localStorage`. If both are blocked it falls back to
memory and the page says so rather than pretending to save. Nothing leaves the
browser and there is no account.

## Stack

React 19, TypeScript, Vite, Tailwind CSS. Two runtime dependencies and no UI
framework — the styling is hand-written to match the in-game panels.

## Not affiliated

A fan-made tracker. PUBG and PUBG Mobile are trademarks of KRAFTON, Inc.
Mission text is quoted from the game for reference.
