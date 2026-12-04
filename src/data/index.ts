import type { Pass } from "./types";
import { valkyrieUnbound } from "./passes/valkyrie-unbound";
import { godzillaPrizePath } from "./passes/godzilla-prize-path";
import { midnightHunters } from "./passes/midnight-hunters";

/**
 * Every pass the tracker knows about, current ones first.
 *
 * To add another — a new season, or a Bonus Challenge / Prize Path running
 * alongside the current one — drop a file in ./passes and list it here.
 * A pass needs no weekly track: give it one or more "flat" tracks and omit
 * `weeks`. A pass whose level cost isn't known can omit `levels` too, and
 * the level panel is left out for it.
 */
export const passes: Pass[] = [
  valkyrieUnbound,
  godzillaPrizePath,
  midnightHunters,
];

export const defaultPass = passes.find((p) => p.active) ?? passes[0];

export const passById = (id: string) => passes.find((p) => p.id === id);

export * from "./types";
