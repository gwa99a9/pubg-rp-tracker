import { useEffect, useState } from "react";
import type { Levels } from "@/data";

const fmt = (n: number) => n.toLocaleString("en-US");

export type StatusFigures = {
  /** Points held from everything except the missions in the lists. */
  baseRp: number;
  bankedRp: number;
  remainingRp: number;
  /** Per-track remainder, in track order: [label, pointsLeft]. */
  perTrack: [string, number][];
  poolRp: number;
  cardsLeft: number;
  missionsLeft: number;
  /** Every mission in the pass, done or not. */
  missionCount: number;
};

function Stat({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: string;
}) {
  return (
    <div className="min-w-0">
      <p className="cond m-0" style={{ fontSize: 13.5, color: "var(--muted)" }}>
        {label}
      </p>
      <p
        className="cond tabular m-0 leading-tight"
        style={{ fontSize: 23, fontWeight: 600, color: tone ?? "#e8e4dd" }}
      >
        {value}
      </p>
      {sub && (
        <p
          className="cond tabular m-0"
          style={{ fontSize: 13, color: "#5f6369" }}
        >
          {sub}
        </p>
      )}
    </div>
  );
}

/** Number box that lets you clear it while typing without snapping to 0. */
function NumberField({
  id,
  value,
  max,
  step,
  width,
  onCommit,
}: {
  id: string;
  value: number;
  max: number;
  step: number;
  width: number;
  onCommit: (n: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);

  return (
    <input
      id={id}
      type="number"
      inputMode="numeric"
      min={0}
      max={max}
      step={step}
      value={draft}
      onChange={(e) => {
        setDraft(e.target.value);
        if (e.target.value === "") return;
        const n = Number(e.target.value);
        if (Number.isFinite(n))
          onCommit(Math.max(0, Math.min(max, Math.floor(n))));
      }}
      onBlur={() => {
        if (draft === "") {
          setDraft("0");
          onCommit(0);
        }
      }}
      className="cond tabular h-8 px-2"
      style={{
        fontSize: 15,
        width,
        color: "#e8e4dd",
        background: "#16181b",
        border: "1px solid var(--line)",
      }}
    />
  );
}

export function PassStatus({
  f,
  levels,
  unit,
  readOnlyNote,
  onBaseRpChange,
}: {
  f: StatusFigures;
  /** Omitted when the pass has no level ladder, or none we can verify. */
  levels?: Levels;
  unit: string;
  /** Shown instead of the countdown when the pass is over. */
  readOnlyNote?: string;
  onBaseRpChange: (n: number) => void;
}) {
  const UNIT = unit;
  const PER = levels?.per ?? 0;
  const MAX = levels?.max ?? 0;
  const TARGET = MAX * PER;
  const INPUT_MAX = 99_999;

  // Levels do not stop at the milestone — they keep counting past it.
  const heldRp = f.baseRp + f.bankedRp;
  const level = Math.floor(heldRp / PER);
  const intoLevel = heldRp % PER;
  const toNext = PER - intoLevel;
  const pastNow = Math.max(0, level - MAX);

  const finishRp = heldRp + f.remainingRp;
  const finishAll = Math.floor(finishRp / PER);
  const pastFinish = Math.max(0, finishAll - MAX);
  const shortfall = Math.max(0, TARGET - finishRp);
  const spareRp = Math.max(0, finishRp - TARGET);

  const levelPct = Math.min(1, level / MAX);
  const hatchPct =
    Math.max(0, Math.min(MAX, finishAll) - Math.min(MAX, level)) / MAX;

  const nudge = (d: number) =>
    onBaseRpChange(Math.max(0, Math.min(INPUT_MAX, f.baseRp + d)));

  return (
    <section
      className="mt-8"
      style={{ background: "var(--panel)", border: "1px solid var(--line)" }}
      aria-label="Pass level"
    >
      {levels && (
        <div className="px-5 sm:px-6 pt-5 pb-5">
          <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
            <div>
              <p
                className="cond m-0"
                style={{ fontSize: 13.5, color: "var(--muted)" }}
              >
                Pass level
              </p>
              <div className="flex items-baseline gap-2">
                <span
                  className="cond tabular"
                  style={{
                    fontSize: 72,
                    lineHeight: 0.85,
                    fontWeight: 700,
                    color: "var(--gold)",
                  }}
                >
                  {level}
                </span>
                <span
                  className="cond"
                  style={{ fontSize: 21, color: "var(--gold-deep)" }}
                >
                  {pastNow > 0 ? `+${pastNow} past ${MAX}` : `of ${MAX}`}
                </span>
              </div>
            </div>

            <div className="flex-1 min-w-[220px] pb-1">
              <div
                className="h-[10px] w-full"
                style={{ background: "#24262a" }}
              >
                <div
                  className="h-full"
                  style={{
                    width: `${(intoLevel / PER) * 100}%`,
                    background: "linear-gradient(90deg,#a97505,#ffd766)",
                    transition: "width .35s cubic-bezier(.16,1,.3,1)",
                  }}
                />
              </div>
              <p
                className="cond tabular m-0 mt-2"
                style={{ fontSize: 14.5, color: "#e8e4dd" }}
              >
                {`${intoLevel} of ${PER} ${UNIT} into this level — ${toNext} more reaches level ${level + 1}.`}
              </p>
            </div>
          </div>

          {/* whole-pass ruler */}
          <div className="mt-5">
            <div
              className="relative h-[6px] w-full"
              style={{ background: "#24262a" }}
            >
              <div
                className="h-full"
                style={{
                  width: `${levelPct * 100}%`,
                  background: "var(--gold-deep)",
                  transition: "width .35s cubic-bezier(.16,1,.3,1)",
                }}
              />
              <div
                className="absolute top-0 h-full"
                style={{
                  left: `${levelPct * 100}%`,
                  width: `${hatchPct * 100}%`,
                  background:
                    "repeating-linear-gradient(90deg,#5c4a1f 0 6px,transparent 6px 11px)",
                }}
              />
            </div>
            <p
              className="cond tabular m-0 mt-2"
              style={{ fontSize: 13.5, color: "var(--muted)" }}
            >
              Solid is where you are. Hatched is where every remaining mission
              would carry you — level {finishAll}
              {pastFinish > 0
                ? `, which is ${pastFinish} past ${MAX} on ${fmt(finishRp)} ${UNIT}.`
                : "."}
            </p>
          </div>
        </div>
      )}

      {/* ---------- the adjustable total ---------- */}
      <div
        className="px-5 sm:px-6 py-4"
        style={{
          borderTop: "1px solid var(--line)",
          background: "rgba(0,0,0,.18)",
        }}
      >
        <label
          className="cond block"
          htmlFor="base-rp"
          style={{ fontSize: 14, color: "var(--muted)" }}
        >
          {UNIT} you hold outside these missions
        </label>

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
          <div className="flex items-center gap-2">
            <NumberField
              id="base-rp"
              value={f.baseRp}
              max={INPUT_MAX}
              step={10}
              width={92}
              onCommit={onBaseRpChange}
            />
            <span
              className="cond"
              style={{ fontSize: 14, color: "var(--muted)" }}
            >
              {UNIT}
            </span>
          </div>

          <div className="flex" style={{ border: "1px solid var(--line)" }}>
            {[-100, -10, 10, 100].map((d, i) => (
              <button
                key={d}
                onClick={() => nudge(d)}
                aria-label={`${d > 0 ? "Add" : "Subtract"} ${Math.abs(d)} ${UNIT}`}
                className="cond tabular px-2.5 h-8"
                style={{
                  fontSize: 14,
                  color: "var(--bone)",
                  borderLeft: i ? "1px solid var(--line)" : "none",
                }}
              >
                {d > 0 ? `+${d}` : d}
              </button>
            ))}
          </div>

          {levels && (
            <div className="flex items-center gap-2">
              <label
                className="cond"
                htmlFor="base-level"
                style={{ fontSize: 14, color: "var(--muted)" }}
              >
                or set by level
              </label>
              <NumberField
                id="base-level"
                value={Math.floor(f.baseRp / PER)}
                max={Math.floor(INPUT_MAX / PER)}
                step={1}
                width={64}
                onCommit={(n) => onBaseRpChange(n * PER)}
              />
            </div>
          )}
        </div>

        <p
          className="cond tabular m-0 mt-3"
          style={{ fontSize: 14, color: "#e8e4dd" }}
        >
          {fmt(f.baseRp)} + {fmt(f.bankedRp)} from ticked missions ={" "}
          <span style={{ color: "var(--gold)", fontWeight: 600 }}>
            {fmt(heldRp)} {UNIT}
          </span>{" "}
          so far.
        </p>
        <p className="cond m-0 mt-1" style={{ fontSize: 13, color: "#5f6369" }}>
          {readOnlyNote ??
            `Bump this figure whenever more ${UNIT} comes in from elsewhere — matches, BP, events, rank rewards. Keep the missions below as ticks so they aren't counted twice.`}
        </p>
      </div>

      <div
        className="grid grid-cols-2 sm:grid-cols-4 gap-x-5 gap-y-5 px-5 sm:px-6 py-5"
        style={{ borderTop: "1px solid var(--line)" }}
      >
        <Stat
          label={`${UNIT} so far`}
          value={fmt(heldRp)}
          sub={
            !levels
              ? `of ${fmt(f.poolRp)} ${UNIT} in this pass`
              : pastNow > 0
                ? `level ${level} — ${pastNow} past ${MAX}`
                : `level ${level} · ${fmt(TARGET - heldRp)} ${UNIT} to ${MAX}`
          }
          tone="var(--gold)"
        />
        <Stat
          label="Still to claim"
          value={`${fmt(f.remainingRp)} ${UNIT}`}
          sub={f.perTrack
            .map(([l, n]) => `${l.toLowerCase()} ${fmt(n)}`)
            .join(" · ")}
        />
        <Stat
          label="Missions left"
          value={fmt(f.missionsLeft)}
          // Only the Royale Pass sells mission-card buyouts.
          sub={
            f.cardsLeft > 0
              ? `${fmt(f.cardsLeft)} mission cards to buy out`
              : `of ${fmt(f.missionCount)} in this pass`
          }
        />
        {levels ? (
          <Stat
            label={
              shortfall > 0 ? `Short of level ${MAX}` : `Clears level ${MAX} by`
            }
            value={
              shortfall > 0
                ? `${fmt(shortfall)} ${UNIT}`
                : `+${pastFinish} ${pastFinish === 1 ? "level" : "levels"}`
            }
            sub={
              shortfall > 0
                ? "must come from matches and BP"
                : `${fmt(spareRp)} ${UNIT} past the milestone`
            }
            tone={shortfall > 0 ? "#d98a5a" : "#7fb069"}
          />
        ) : (
          <Stat
            label="Everything ticked gives"
            value={`${fmt(finishRp)} ${UNIT}`}
            sub="no level ladder recorded for this pass"
            tone="#7fb069"
          />
        )}
      </div>
    </section>
  );
}
