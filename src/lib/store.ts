/**
 * Per-visitor progress, saved outside the page and scoped to one pass.
 *
 * Prefers the artifact storage API (private to each viewer, survives
 * reloads). Falls back to localStorage when the file is opened straight
 * from disk or hosted somewhere plain. Both paths are guarded, so a
 * blocked or full store degrades to an in-memory session rather than
 * breaking the page.
 *
 * Each pass keeps its own record under its own key, so finishing a season
 * never disturbs the next one and an old season stays browsable with the
 * ticks it had.
 */

const keyFor = (passId: string) => `pubg-rp-${passId}`;

export type Saved = {
  v: 1;
  done: string[];
  reps: Record<string, number>;
  /** Points held outside the mission lists — the figure the player adjusts. */
  baseRp?: number;
  /** Older saves stored a level instead. Read for migration, never written. */
  level?: number;
};

type Backend = "cloud" | "local" | "memory";

let backend: Backend = "memory";
const memory = new Map<string, string>();

function artifactStore(): any | null {
  const w = window as any;
  return w.storage && typeof w.storage.get === "function" ? w.storage : null;
}

function localOk(): boolean {
  try {
    const probe = "__rp_probe__";
    window.localStorage.setItem(probe, "1");
    window.localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

export function whereItSaves(): Backend {
  return backend;
}

export async function loadProgress(passId: string): Promise<Saved | null> {
  const key = keyFor(passId);
  const store = artifactStore();

  if (store) {
    backend = "cloud";
    try {
      const hit = await store.get(key, false);
      return hit?.value ? (JSON.parse(hit.value) as Saved) : null;
    } catch {
      return null;
    }
  }

  if (localOk()) {
    backend = "local";
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as Saved) : null;
    } catch {
      return null;
    }
  }

  backend = "memory";
  const held = memory.get(key);
  return held ? (JSON.parse(held) as Saved) : null;
}

export async function saveProgress(
  passId: string,
  data: Saved,
): Promise<boolean> {
  const key = keyFor(passId);
  const body = JSON.stringify(data);
  const store = artifactStore();

  if (store) {
    try {
      return !!(await store.set(key, body, false));
    } catch {
      return false;
    }
  }

  if (backend === "local") {
    try {
      window.localStorage.setItem(key, body);
      return true;
    } catch {
      return false;
    }
  }

  memory.set(key, body);
  return true;
}

export async function clearProgress(passId: string): Promise<void> {
  const key = keyFor(passId);
  const store = artifactStore();
  if (store) {
    try {
      await store.delete(key, false);
    } catch {
      /* already gone */
    }
    return;
  }
  if (backend === "local") {
    try {
      window.localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
    return;
  }
  memory.delete(key);
}
