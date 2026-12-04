export type Tag =
  | "Elite"
  | "Friend Boost"
  | "Team Boost"
  | "Friend Bonus"
  | "Repeatable"
  | null;

export type Mission = {
  /** Unique within its pass. Saved progress is keyed on this. */
  id: string;
  /** Only on missions in a weekly-layout track. */
  week?: number;
  tag: Tag;
  text: string;
  /** Points paid out per completion. null when the reward is an item. */
  rp: number | null;
  /** Non-points reward label, e.g. a crate coupon. */
  item?: string;
  /** Turn-ins available. 1 for everything but the repeatable weekly grind. */
  repeats: number;
  /**
   * Mission Cards needed to buy this one out. In the Royale Pass the price
   * is fixed per RP value: 30->1, 60->2, 100->4, 150->6, 200->8. Coupon
   * missions and the repeatable weekly grind have no buyout.
   */
  cards?: number;
};

export type Track = {
  /** Unique within its pass. */
  id: string;
  label: string;
  /**
   * "weekly" groups missions by `week` and shows the week selector.
   * "flat" is one list, for season challenges, bonus boards, prize paths.
   */
  layout: "weekly" | "flat";
  /** Shown when the track has no missions yet. */
  emptyNote?: string;
  missions: Mission[];
};

export type Levels = {
  /** Points per level. */
  per: number;
  /** The headline milestone. Levels keep counting past it. */
  max: number;
};

/**
 * A pass: anything with its own mission lists and its own progress.
 * The Royale Pass is one. A Bonus Challenge, a Prize Path or a separate
 * battle pass is another — each gets its own entry and its own saved ticks.
 */
export type Pass = {
  /** Stable slug. Saved progress is keyed on it, so never rename in place. */
  id: string;
  name: string;
  /** e.g. "Royale Pass", "Bonus Challenge", "Prize Path". */
  kind: string;
  /** What this pass's points are called, e.g. "RP", "Points". */
  unit: string;
  /** Themed mode running alongside it, if any. */
  mode?: string;
  /** ISO date the pass closes. Omit when unknown or already over. */
  ends?: string;
  /** false for a finished pass: still browsable, not the default. */
  active: boolean;
  /**
   * Level ladder. Omit when a pass has no levels, or when the cost per
   * level isn't known — the level panel is then left out and the page
   * shows points and completion only.
   */
  levels?: Levels;
  /** Only for a pass with a weekly track. */
  weeks?: { total: number; released: number[] };
  tracks: Track[];
};

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

/** Everything a pass can pay out, with repeatables at full turn-ins. */
export const passMissions = (p: Pass): Mission[] =>
  p.tracks.flatMap((t) => t.missions);

export const maxRp = (m: Mission) => (m.rp === null ? 0 : m.rp * m.repeats);

export const trackTotal = (t: Track) =>
  t.missions.reduce((s, m) => s + maxRp(m), 0);

export const passTotal = (p: Pass) =>
  p.tracks.reduce((s, t) => s + trackTotal(t), 0);
