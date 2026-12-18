import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  passes,
  defaultPass,
  maxRp,
  type Mission,
  type Pass,
  type Tag,
  type Track,
} from "@/data";
import {
  clearProgress,
  loadProgress,
  saveProgress,
  whereItSaves,
} from "@/lib/store";
import { PassStatus } from "@/components/PassStatus";

const fmt = (n: number) => n.toLocaleString("en-US");

/* ------------------------------------------------------------------ */
/* small pieces                                                        */
/* ------------------------------------------------------------------ */

function Coin({ m, dim, unit }: { m: Mission; dim: boolean; unit: string }) {
  const isItem = m.rp === null;
  return (
    <div
      className="shrink-0 w-[46px] text-center"
      style={{ opacity: dim ? 0.75 : 1 }}
    >
      <div
        className="coin w-[46px] h-[46px] grid place-items-center"
        style={{
          background: isItem
            ? "linear-gradient(160deg,#b06ad6 0%,#7a3fa8 55%,#5b2d80 100%)"
            : "linear-gradient(160deg,#ffd766 0%,#f2b01e 45%,#a97505 100%)",
          boxShadow: "inset 0 0 0 1px rgba(0,0,0,.35)",
        }}
      >
        {isItem ? (
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M3 8l9-4 9 4-9 4-9-4zM3 12l9 4 9-4M3 16l9 4 9-4"
              fill="none"
              stroke="#fff"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
          </svg>
        ) : (
          <span
            className="cond tabular font-bold leading-none"
            style={{ color: "#38260a", fontSize: m.rp! >= 100 ? 17 : 19 }}
          >
            {m.rp}
          </span>
        )}
      </div>
      <div
        className="cond mt-1 leading-none"
        style={{ fontSize: 11, color: isItem ? "#a071c7" : "#9c8352" }}
      >
        {isItem ? "item" : unit}
      </div>
    </div>
  );
}

function TagChip({ tag }: { tag: Tag }) {
  if (!tag) return null;
  return (
    <span
      className="cond font-semibold mr-2 align-baseline"
      style={{ color: "var(--flare)", fontSize: 14 }}
    >
      [{tag}]
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* mission row                                                         */
/* ------------------------------------------------------------------ */

function MissionRow({
  m,
  unit,
  done,
  reps,
  onToggle,
  onStep,
}: {
  m: Mission;
  unit: string;
  done: boolean;
  reps: number;
  onToggle: () => void;
  onStep: (d: number) => void;
}) {
  const elite = m.tag === "Elite";
  const repeatable = m.repeats > 1;
  const complete = repeatable ? reps >= m.repeats : done;
  const partial = repeatable && reps > 0 && reps < m.repeats;

  return (
    <div
      className="relative flex flex-wrap items-start gap-x-4 gap-y-2 px-4 py-3.5 sm:px-5 border-b"
      style={{
        background: elite ? "var(--rust)" : "var(--panel)",
        opacity: complete ? 0.62 : 1,
      }}
    >
      {elite && (
        <span
          aria-hidden="true"
          className="absolute left-0 top-0 bottom-0 w-[3px]"
          style={{ background: "var(--gold)" }}
        />
      )}

      <Coin m={m} dim={complete} unit={unit} />

      <div className="min-w-0 flex-1 basis-[calc(100%-66px)] sm:basis-0 pt-0.5">
        <p
          className="cond m-0"
          style={{
            fontSize: 17,
            lineHeight: 1.3,
            color: complete ? "var(--muted)" : "#eae7e1",
            textDecoration: complete ? "line-through" : "none",
            textDecorationColor: "#6b5c3a",
          }}
        >
          <TagChip tag={m.tag} />
          {m.text}
        </p>

        <div className="mt-1.5 flex flex-wrap items-center gap-x-4">
          {repeatable && (
            <span
              className="cond tabular"
              style={{ fontSize: 13, color: "var(--muted)" }}
            >
              {reps} of {m.repeats} turn-ins · {fmt(m.rp! * m.repeats)} {unit}{" "}
              for all {m.repeats}
            </span>
          )}
          {m.cards && !complete && (
            <span
              className="cond tabular"
              style={{ fontSize: 13, color: "var(--muted)" }}
            >
              or {m.cards} mission {m.cards === 1 ? "card" : "cards"}
            </span>
          )}
          {m.item && (
            <span className="cond" style={{ fontSize: 13, color: "#a071c7" }}>
              {m.item}
            </span>
          )}
        </div>
      </div>

      <div className="shrink-0 order-last sm:order-none basis-full sm:basis-auto ml-[62px] sm:ml-0 pt-0.5">
        {repeatable ? (
          <div
            className="flex items-center"
            style={{ border: "1px solid var(--line)" }}
          >
            <button
              onClick={() => onStep(-1)}
              disabled={reps === 0}
              aria-label={`Remove a turn-in from: ${m.text}`}
              className="cond w-9 h-8 grid place-items-center disabled:opacity-30"
              style={{ color: "var(--bone)", fontSize: 18 }}
            >
              −
            </button>
            <span
              className="cond tabular w-9 text-center"
              style={{
                fontSize: 15,
                color: complete
                  ? "var(--gold)"
                  : partial
                    ? "#e8e4dd"
                    : "var(--muted)",
              }}
            >
              {reps}
            </span>
            <button
              onClick={() => onStep(1)}
              disabled={reps >= m.repeats}
              aria-label={`Add a turn-in to: ${m.text}`}
              className="cond w-9 h-8 grid place-items-center disabled:opacity-30"
              style={{ color: "var(--bone)", fontSize: 18 }}
            >
              +
            </button>
          </div>
        ) : (
          <button
            onClick={onToggle}
            aria-pressed={done}
            aria-label={`${done ? "Mark as not done" : "Mark as done"}: ${m.text}`}
            className="cond h-8 px-3 flex items-center gap-1.5"
            style={{
              fontSize: 14,
              border: `1px solid ${done ? "transparent" : "var(--line)"}`,
              background: done ? "rgba(242,176,30,.14)" : "transparent",
              color: done ? "var(--gold)" : "var(--muted)",
            }}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M4 12.5l5.2 5.2L20 7"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
              />
            </svg>
            {done ? "Done" : "Mark done"}
          </button>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* app                                                                 */
/* ------------------------------------------------------------------ */

type WeekSel = number | "all";
type StatusSel = "all" | "todo" | "done";
type SortSel = "game" | "rp" | "cards";

const blank = (p: Pass) => {
  const ms = p.tracks.flatMap((t) => t.missions);
  return {
    done: Object.fromEntries(ms.map((m) => [m.id, false])) as Record<
      string,
      boolean
    >,
    reps: Object.fromEntries(ms.map((m) => [m.id, 0])) as Record<
      string,
      number
    >,
  };
};

export default function App() {
  const [pass, setPass] = useState<Pass>(defaultPass);
  const [doneMap, setDoneMap] = useState<Record<string, boolean>>(
    () => blank(defaultPass).done,
  );
  const [repMap, setRepMap] = useState<Record<string, number>>(
    () => blank(defaultPass).reps,
  );
  const [baseRp, setBaseRp] = useState(0);
  const [ready, setReady] = useState(false);
  const [saveState, setSaveState] = useState<
    "idle" | "saving" | "saved" | "failed"
  >("idle");
  const [confirmReset, setConfirmReset] = useState(false);

  const [trackId, setTrackId] = useState(defaultPass.tracks[0].id);
  const [week, setWeek] = useState<WeekSel>("all");
  const [status, setStatus] = useState<StatusSel>("all");
  const [sort, setSort] = useState<SortSel>("game");

  const track: Track =
    pass.tracks.find((t) => t.id === trackId) ?? pass.tracks[0];
  const levels = pass.levels;

  /* --- load this pass's saved record whenever the pass changes --- */
  useEffect(() => {
    let alive = true;
    setReady(false);
    const fresh = blank(pass);
    loadProgress(pass.id).then((saved) => {
      if (!alive) return;
      const d = fresh.done;
      const r = fresh.reps;
      let base = 0;
      if (saved) {
        saved.done?.forEach((id) => {
          if (id in d) d[id] = true;
        });
        Object.entries(saved.reps ?? {}).forEach(([id, n]) => {
          if (id in r) r[id] = n;
        });
        if (typeof saved.baseRp === "number") base = saved.baseRp;
        else if (typeof saved.level === "number")
          base = saved.level * (levels?.per ?? 100);
      }
      setDoneMap(d);
      setRepMap(r);
      setBaseRp(base);
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, [pass, levels?.per]);

  /* --- write it back, debounced --- */
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!ready) return;
    setSaveState("saving");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(async () => {
      const ok = await saveProgress(pass.id, {
        v: 1,
        done: Object.keys(doneMap).filter((id) => doneMap[id]),
        reps: Object.fromEntries(
          Object.entries(repMap).filter(([, n]) => n > 0),
        ),
        baseRp,
      });
      setSaveState(ok ? "saved" : "failed");
    }, 500);
    return () => window.clearTimeout(timer.current);
  }, [doneMap, repMap, baseRp, ready, pass.id]);

  const isComplete = useCallback(
    (m: Mission) => (m.repeats > 1 ? repMap[m.id] >= m.repeats : doneMap[m.id]),
    [doneMap, repMap],
  );

  const earnedOf = useCallback(
    (m: Mission) =>
      m.rp === null
        ? 0
        : m.repeats > 1
          ? repMap[m.id] * m.rp
          : doneMap[m.id]
            ? m.rp
            : 0,
    [doneMap, repMap],
  );

  const tally = useCallback(
    (ms: Mission[]) => ({
      total: ms.reduce((s, m) => s + maxRp(m), 0),
      earned: ms.reduce((s, m) => s + earnedOf(m), 0),
      count: ms.length,
      done: ms.filter(isComplete).length,
      coupons: ms.filter((m) => m.rp === null).length,
      couponsGot: ms.filter((m) => m.rp === null && isComplete(m)).length,
    }),
    [earnedOf, isComplete],
  );

  const totals = useMemo(() => tally(track.missions), [tally, track]);

  const weeksOut = pass.weeks?.released ?? [];
  const byWeek = useMemo(
    () =>
      Object.fromEntries(
        weeksOut.map((w) => [
          w,
          tally(track.missions.filter((m) => m.week === w)),
        ]),
      ) as Record<number, ReturnType<typeof tally>>,
    [tally, track, weeksOut],
  );

  const figures = useMemo(() => {
    const open = pass.tracks
      .flatMap((t) => t.missions)
      .filter((m) => !isComplete(m));
    const per = pass.tracks.map((t) => {
      const x = tally(t.missions);
      return [t.label.replace(/ challenges?$/i, ""), x.total - x.earned] as [
        string,
        number,
      ];
    });
    const all = pass.tracks.map((t) => tally(t.missions));
    return {
      baseRp,
      bankedRp: all.reduce((s, x) => s + x.earned, 0),
      remainingRp: all.reduce((s, x) => s + (x.total - x.earned), 0),
      perTrack: per,
      poolRp: all.reduce((s, x) => s + x.total, 0),
      cardsLeft: open.reduce((s, m) => s + (m.cards ?? 0), 0),
      missionsLeft: open.length,
      missionCount: pass.tracks.reduce((s, t) => s + t.missions.length, 0),
    };
  }, [pass, tally, isComplete, baseRp]);

  const doneStartsAt = (list: Mission[]) =>
    list.findIndex((m) => isComplete(m));

  const shown = useMemo(() => {
    let list = track.missions.filter((m) =>
      track.layout === "weekly" && week !== "all" ? m.week === week : true,
    );
    list = list.filter((m) => {
      if (status === "all") return true;
      return status === "done" ? isComplete(m) : !isComplete(m);
    });
    if (sort === "rp") list = [...list].sort((a, b) => maxRp(b) - maxRp(a));
    else if (sort === "cards")
      list = [...list].sort((a, b) => (a.cards ?? 99) - (b.cards ?? 99));
    // Finished ones drop to the bottom. Array sort is stable, so everything
    // else keeps the order chosen above.
    return [...list].sort(
      (a, b) => Number(!!isComplete(a)) - Number(!!isComplete(b)),
    );
  }, [track, week, status, sort, isComplete]);

  const grouped = useMemo(() => {
    if (track.layout !== "weekly" || week !== "all" || sort !== "game")
      return [{ week: null as number | null, list: shown }];
    return weeksOut
      .map((w) => ({ week: w, list: shown.filter((m) => m.week === w) }))
      .filter((g) => g.list.length);
  }, [shown, track, week, sort, weeksOut]);

  const left = totals.total - totals.earned;

  const markWeek = (w: number, value: boolean) => {
    const ids = track.missions.filter((m) => m.week === w);
    setDoneMap((s) => {
      const n = { ...s };
      ids.filter((m) => m.repeats === 1).forEach((m) => (n[m.id] = value));
      return n;
    });
    setRepMap((s) => {
      const n = { ...s };
      ids
        .filter((m) => m.repeats > 1)
        .forEach((m) => (n[m.id] = value ? m.repeats : 0));
      return n;
    });
  };

  const reset = async () => {
    const fresh = blank(pass);
    setDoneMap(fresh.done);
    setRepMap(fresh.reps);
    setBaseRp(0);
    await clearProgress(pass.id);
    setConfirmReset(false);
  };

  const backend = whereItSaves();
  const savingNote =
    saveState === "failed"
      ? "Couldn't save — your ticks will last until you close this tab."
      : backend === "memory"
        ? "Storage is blocked here, so ticks last until you close this tab."
        : "Saved in your browser, per pass. Only you see these ticks.";

  const lastOut = weeksOut[weeksOut.length - 1] ?? 0;
  const totalWeeks = pass.weeks?.total ?? 0;

  const daysLeft = pass.ends
    ? Math.max(
        0,
        Math.ceil((new Date(pass.ends).getTime() - Date.now()) / 86_400_000),
      )
    : 0;
  const perDay = daysLeft > 0 ? Math.ceil(left / daysLeft) : 0;

  return (
    <div className="min-h-screen">
      <div className="mx-auto w-full max-w-[980px] px-4 sm:px-6 pb-20">
        {/* ---------- page head ---------- */}
        <header className="pt-10 sm:pt-12">
          <p
            className="cond m-0"
            style={{ fontSize: 15, color: "var(--flare)" }}
          >
            {pass.kind}
            {pass.weeks && ` · weeks 1–${lastOut} of ${totalWeeks}`}
            {pass.active
              ? daysLeft > 0 && ` · ${daysLeft} days left`
              : " · season over"}
          </p>
          <h1
            className="cond m-0 mt-1"
            style={{
              fontSize: 34,
              lineHeight: 1.05,
              fontWeight: 700,
              color: "#f3f0ea",
            }}
          >
            {pass.name}
          </h1>

          {/* pass switcher — only when there is more than one */}
          {passes.length > 1 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span
                className="cond"
                style={{ fontSize: 13.5, color: "var(--muted)" }}
              >
                Pass
              </span>
              <div
                className="flex flex-wrap"
                style={{ border: "1px solid var(--line)" }}
              >
                {passes.map((p, i) => {
                  const on = p.id === pass.id;
                  return (
                    <button
                      key={p.id}
                      onClick={() => {
                        setPass(p);
                        setTrackId(p.tracks[0].id);
                        setWeek("all");
                        setStatus("all");
                        setConfirmReset(false);
                      }}
                      aria-current={on ? "true" : undefined}
                      className="cond px-3 h-8 whitespace-nowrap flex items-center gap-1.5"
                      style={{
                        fontSize: 14,
                        color: on ? "#1b1206" : "var(--muted)",
                        background: on ? "var(--gold)" : "transparent",
                        borderLeft: i ? "1px solid var(--line)" : "none",
                      }}
                    >
                      {p.name}
                      {!p.active && (
                        <span style={{ fontSize: 11, opacity: 0.7 }}>past</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </header>

        {/* ---------- pass level ---------- */}
        <PassStatus
          f={figures}
          levels={levels}
          unit={pass.unit}
          readOnlyNote={
            pass.active
              ? undefined
              : "This pass is over. Ticks and totals here are kept for reference only."
          }
          onBaseRpChange={setBaseRp}
        />

        {/* ---------- track tabs ---------- */}
        <nav className="mt-10 flex flex-wrap" aria-label="Challenge type">
          {pass.tracks.map((t) => {
            const on = t.id === track.id;
            return (
              <button
                key={t.id}
                onClick={() => {
                  setTrackId(t.id);
                  setWeek("all");
                }}
                aria-current={on ? "page" : undefined}
                className="cond relative px-4 sm:px-5 py-2.5 flex items-center gap-2"
                style={{
                  fontSize: 18,
                  fontWeight: 600,
                  color: on ? "#f3f0ea" : "var(--muted)",
                  background: on ? "var(--panel-hi)" : "transparent",
                  border: "1px solid var(--line)",
                  borderBottom: "none",
                }}
              >
                {t.label}
                <span
                  className="cond tabular"
                  style={{
                    fontSize: 13,
                    color: on ? "var(--gold)" : "#5f6369",
                  }}
                >
                  {t.missions.length}
                </span>
                {on && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 top-0 h-[2px]"
                    style={{ background: "var(--gold)" }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* ---------- track summary ---------- */}
        <div
          className="flex flex-wrap items-baseline gap-x-4 gap-y-1 px-4 sm:px-5 py-3"
          style={{
            border: "1px solid var(--line)",
            background: "var(--panel-hi)",
          }}
        >
          <span
            className="cond tabular"
            style={{ fontSize: 17, color: "#e8e4dd" }}
          >
            {fmt(left)} {pass.unit} left here
          </span>
          <span
            className="cond tabular"
            style={{ fontSize: 14.5, color: "var(--muted)" }}
          >
            {totals.done} of {totals.count} ticked · {fmt(totals.earned)}{" "}
            {pass.unit} banked
            {totals.coupons > 0 &&
              ` · ${totals.couponsGot} of ${totals.coupons} crate coupons`}
          </span>
          <span
            className="cond tabular ml-auto"
            style={{ fontSize: 14.5, color: "var(--gold-deep)" }}
          >
            {levels && `worth ${Math.floor(left / levels.per)} more levels`}
            {levels && perDay > 0 && " · "}
            {perDay > 0 && `${fmt(perDay)} ${pass.unit} a day to clear it`}
          </span>
        </div>

        {/* ---------- controls ---------- */}
        <div
          className="mt-5 flex flex-wrap items-center gap-2 py-3 static sm:sticky sm:top-0 z-10"
          style={{
            background: "#0e0f11",
            borderBottom: "1px solid var(--line)",
          }}
        >
          {track.layout === "weekly" && pass.weeks && (
            <div
              className="flex flex-wrap"
              style={{ border: "1px solid var(--line)" }}
            >
              <SegButton
                on={week === "all"}
                onClick={() => setWeek("all")}
                first
              >
                All weeks
              </SegButton>
              {Array.from({ length: totalWeeks }, (_, i) => i + 1).map((w) => (
                <SegButton
                  key={w}
                  on={week === w}
                  locked={!weeksOut.includes(w)}
                  onClick={() => weeksOut.includes(w) && setWeek(w)}
                >
                  {w}
                </SegButton>
              ))}
            </div>
          )}
          <Seg
            value={status}
            onChange={setStatus}
            options={[
              ["all", "All"],
              ["todo", "To do"],
              ["done", "Done"],
            ]}
          />
          <Seg
            value={sort}
            onChange={setSort}
            options={[
              ["game", "In-game order"],
              ["rp", "Biggest payout"],
              ["cards", "Cheapest buyout"],
            ]}
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
          <span
            className="cond"
            style={{
              fontSize: 13.5,
              color: saveState === "failed" ? "#d98a5a" : "#5f6369",
            }}
          >
            {savingNote}
          </span>
          {confirmReset ? (
            <span className="flex items-center gap-2">
              <button
                onClick={reset}
                className="cond px-3 h-7"
                style={{
                  fontSize: 13.5,
                  color: "#1b1206",
                  background: "var(--gold)",
                }}
              >
                Clear {pass.name}
              </button>
              <button
                onClick={() => setConfirmReset(false)}
                className="cond px-2 h-7"
                style={{ fontSize: 13.5, color: "var(--muted)" }}
              >
                Keep it
              </button>
            </span>
          ) : (
            <button
              onClick={() => setConfirmReset(true)}
              className="cond px-3 h-7"
              style={{
                fontSize: 13.5,
                color: "var(--muted)",
                border: "1px solid var(--line)",
              }}
            >
              Start over
            </button>
          )}
        </div>

        {/* ---------- list ---------- */}
        <main className="mt-6">
          {!ready && (
            <div className="space-y-px">
              {[0, 1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-[78px]"
                  style={{
                    background: "var(--panel)",
                    opacity: 0.55 - i * 0.08,
                  }}
                />
              ))}
            </div>
          )}

          {ready && track.missions.length === 0 && (
            <div
              className="px-6 py-14 text-center"
              style={{
                background: "var(--panel)",
                border: "1px solid var(--line)",
              }}
            >
              <p
                className="cond m-0"
                style={{ fontSize: 20, color: "#e8e4dd" }}
              >
                Nothing in {track.label.toLowerCase()} yet.
              </p>
              {track.emptyNote && (
                <p
                  className="cond m-0 mt-2 mx-auto"
                  style={{
                    fontSize: 15,
                    color: "var(--muted)",
                    maxWidth: "44ch",
                  }}
                >
                  {track.emptyNote}
                </p>
              )}
            </div>
          )}

          {ready && track.missions.length > 0 && shown.length === 0 && (
            <div
              className="px-5 py-12 text-center"
              style={{
                background: "var(--panel)",
                border: "1px solid var(--line)",
              }}
            >
              <p
                className="cond m-0"
                style={{ fontSize: 18, color: "#e8e4dd" }}
              >
                {status === "done"
                  ? "Nothing ticked off yet."
                  : "Every mission here is done."}
              </p>
              <p
                className="cond m-0 mt-1"
                style={{ fontSize: 15, color: "var(--muted)" }}
              >
                {status === "done"
                  ? "Mark a mission done and it will show up here."
                  : "Switch to All to see the full list again."}
              </p>
            </div>
          )}

          {ready &&
            grouped.map((g) => {
              const t = g.week ? byWeek[g.week] : null;
              const allDone = t ? t.done === t.count : false;
              return (
                <section key={g.week ?? "flat"} className="mb-8">
                  {g.week && t && (
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mb-2">
                      <h2
                        className="cond m-0"
                        style={{
                          fontSize: 22,
                          fontWeight: 600,
                          color: "#f3f0ea",
                        }}
                      >
                        Week {g.week}
                      </h2>
                      <span
                        className="cond tabular"
                        style={{ fontSize: 15, color: "var(--muted)" }}
                      >
                        {t.done} of {t.count} done · {fmt(t.total - t.earned)}{" "}
                        {pass.unit} left
                      </span>
                      <button
                        onClick={() => markWeek(g.week!, !allDone)}
                        className="cond ml-auto px-2 h-7"
                        style={{ fontSize: 13.5, color: "var(--muted)" }}
                      >
                        {allDone ? "Untick this week" : "Tick the whole week"}
                      </button>
                    </div>
                  )}
                  <div style={{ border: "1px solid var(--line)" }}>
                    {g.list.map((m, i) => (
                      <Fragment key={m.id}>
                        {i === doneStartsAt(g.list) && i > 0 && (
                          <div
                            className="flex items-center gap-3 px-4 sm:px-5 py-2 border-b"
                            style={{ background: "#131518" }}
                          >
                            <span
                              className="cond tabular"
                              style={{ fontSize: 13.5, color: "var(--muted)" }}
                            >
                              {g.list.length - i} done
                            </span>
                            <span
                              className="flex-1 h-px"
                              style={{ background: "var(--line)" }}
                            />
                          </div>
                        )}
                        <MissionRow
                          m={m}
                          unit={pass.unit}
                          done={!!doneMap[m.id]}
                          reps={repMap[m.id] ?? 0}
                          onToggle={() =>
                            setDoneMap((s) => ({ ...s, [m.id]: !s[m.id] }))
                          }
                          onStep={(d) =>
                            setRepMap((s) => ({
                              ...s,
                              [m.id]: Math.max(
                                0,
                                Math.min(m.repeats, (s[m.id] ?? 0) + d),
                              ),
                            }))
                          }
                        />
                      </Fragment>
                    ))}
                  </div>
                </section>
              );
            })}

          {ready &&
            track.layout === "weekly" &&
            lastOut < totalWeeks &&
            week === "all" && (
              <div
                className="px-5 py-7 text-center"
                style={{
                  border: "1px dashed var(--line)",
                  background: "rgba(26,28,31,.4)",
                }}
              >
                <p
                  className="cond m-0"
                  style={{ fontSize: 17, color: "var(--muted)" }}
                >
                  {totalWeeks > lastOut + 1
                    ? `Weeks ${lastOut + 1}–${totalWeeks} haven't dropped yet.`
                    : `Week ${totalWeeks} hasn't dropped yet.`}
                </p>
                <p
                  className="cond m-0 mt-1"
                  style={{ fontSize: 14, color: "#5f6369" }}
                >
                  {totalWeeks > lastOut + 1
                    ? "They'll unlock one week at a time and appear in this list."
                    : "It'll appear in this list once it unlocks."}
                </p>
              </div>
            )}
        </main>

        {/* ---------- footnote ---------- */}
        <footer
          className="mt-10 pt-6"
          style={{ borderTop: "1px solid var(--line)" }}
        >
          <p
            className="cond m-0"
            style={{ fontSize: 14, color: "#5f6369", maxWidth: "72ch" }}
          >
            {levels ? (
              <>
                A level costs {levels.per} {pass.unit} and the pass runs to{" "}
                {levels.max}, so reaching the milestone takes{" "}
                {fmt(levels.max * levels.per)} {pass.unit}; levels keep counting
                past it. Every track in {pass.name} together is worth{" "}
                {fmt(figures.poolRp)} {pass.unit}, and the rest comes from
                matches, BP and events.{" "}
              </>
            ) : (
              <>
                Every track in {pass.name} together is worth{" "}
                {fmt(figures.poolRp)} {pass.unit}. This pass has no level ladder
                recorded, because the points each level costs is not shown in
                the event screens — add one to its data file and the level panel
                appears.{" "}
              </>
            )}
            Repeatable missions count at all their turn-ins, and missions paying
            an item instead of {pass.unit} sit outside these figures. Each pass
            keeps its own ticks, so switching between them never mixes progress.
          </p>
        </footer>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function SegButton({
  on,
  locked,
  first,
  onClick,
  children,
}: {
  on: boolean;
  locked?: boolean;
  first?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      disabled={locked}
      title={locked ? "Not released yet" : undefined}
      className="cond px-3 h-8 whitespace-nowrap disabled:cursor-not-allowed"
      style={{
        fontSize: 14,
        minWidth: 34,
        color: on ? "#1b1206" : locked ? "#4a4d52" : "var(--muted)",
        background: on ? "var(--gold)" : "transparent",
        borderLeft: first ? "none" : "1px solid var(--line)",
      }}
    >
      {children}
    </button>
  );
}

function Seg<T extends string | number>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: readonly (readonly [T, string])[];
}) {
  return (
    <div className="flex" style={{ border: "1px solid var(--line)" }}>
      {options.map(([v, label], i) => (
        <SegButton
          key={String(v)}
          on={v === value}
          first={i === 0}
          onClick={() => onChange(v)}
        >
          {label}
        </SegButton>
      ))}
    </div>
  );
}
