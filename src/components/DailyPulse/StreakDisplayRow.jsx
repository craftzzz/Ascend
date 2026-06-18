import { useEffect, useState } from "react";
import { RANK_STYLES } from "../../utils/rankUtils";

/**
 * StreakDisplayRow
 *
 * The top row of Daily Pulse. Four stats, left to right:
 *   1. Current streak (fire icon + day count)
 *   2. 90-day completion % (rolling honesty metric)
 *   3. Weekly rank badge (resets Sunday, reflects current week)
 *   4. Ascend Level + XP progress bar (permanent, never resets)
 *
 * Props:
 * @param {number}  streakDays        — consecutive days logged (0+)
 * @param {number}  ninetyDayRate     — 0.0 to 1.0 from get90DayCompletionRate()
 * @param {string}  weeklyRank        — one of RANKS values from rankUtils
 * @param {number}  ascendLevel       — permanent level (integer)
 * @param {number}  progressPercent   — 0–100, XP progress within current level
 * @param {number}  currentLevelXP    — raw XP earned within current level
 * @param {number}  xpToNextLevel     — XP needed to complete current level
 * @param {boolean} isDormant         — true if 3+ days away (triggers Dormancy Arc)
 */
export default function StreakDisplayRow({
  streakDays = 0,
  ninetyDayRate = 0,
  weeklyRank = "Recovering",
  ascendLevel = 1,
  progressPercent = 0,
  currentLevelXP = 0,
  xpToNextLevel = 100,
  isDormant = false,
}) {
  // Animate the XP bar on mount — starts at 0, fills to progressPercent
  // This gives the "loading in" feel that makes progress feel earned.
  const [animatedProgress, setAnimatedProgress] = useState(0);

  useEffect(() => {
    // Small delay so the bar animates after the component paints
    const timer = setTimeout(() => {
      setAnimatedProgress(progressPercent);
    }, 150);
    return () => clearTimeout(timer);
  }, [progressPercent]);

  const rankStyle = RANK_STYLES[weeklyRank] ?? RANK_STYLES["Recovering"];
  const completionPct = Math.round(ninetyDayRate * 100);

  // Dormancy state: we've been away 3+ days.
  // We still show the level (permanent), but replace the streak with
  // "Reawakening" framing. No shame, no reference to what was missed.
  if (isDormant) {
    return (
      <div className="flex items-center gap-3 px-6 py-4 rounded-xl bg-[#1a1a1a] border border-zinc-800">
        {/* Dormancy indicator */}
        <div className="flex items-center gap-2 flex-1">
          <span className="text-2xl">🌙</span>
          <div>
            <p className="text-xs text-zinc-500 uppercase tracking-widest font-medium">
              Dormancy Arc
            </p>
            <p className="text-base font-semibold text-zinc-300">
              Reawakening
            </p>
          </div>
        </div>

        <Divider />

        {/* Level still shows — it's permanent */}
        <LevelBlock
          ascendLevel={ascendLevel}
          animatedProgress={animatedProgress}
          currentLevelXP={currentLevelXP}
          xpToNextLevel={xpToNextLevel}
          isDormant
        />
      </div>
    );
  }

  return (
    <div className="flex items-center gap-0 rounded-xl bg-[#1a1a1a] border border-zinc-800 overflow-hidden">
      {/* ── 1. Streak ── */}
      <StatBlock className="flex-1">
        <div className="flex items-baseline gap-1.5">
          <span className="text-2xl leading-none">🔥</span>
          <span className="text-3xl font-bold text-white tabular-nums leading-none">
            {streakDays}
          </span>
          <span className="text-sm text-zinc-400 font-medium">
            {streakDays === 1 ? "day" : "days"}
          </span>
        </div>
        <StatLabel>Current Streak</StatLabel>
      </StatBlock>

      <Divider />

      {/* ── 2. 90-day rate ── */}
      <StatBlock className="flex-1">
        <div className="flex items-baseline gap-1">
          <span
            className={`text-3xl font-bold tabular-nums leading-none ${
              completionPct >= 70
                ? "text-[#1D9E75]"
                : completionPct >= 40
                ? "text-[#EF9F27]"
                : "text-zinc-400"
            }`}
          >
            {completionPct}
          </span>
          <span className="text-lg text-zinc-500 font-medium">%</span>
        </div>
        <StatLabel>90-Day Rate</StatLabel>
      </StatBlock>

      <Divider />

      {/* ── 3. Weekly rank badge ── */}
      <StatBlock className="flex-1">
        <div className="flex items-center gap-2">
          <span
            className={`w-2 h-2 rounded-full ${rankStyle.dot} shrink-0`}
          />
          <span
            className={`text-base font-semibold ${rankStyle.text} leading-none`}
          >
            {rankStyle.label}
          </span>
        </div>
        <StatLabel>This Week</StatLabel>
      </StatBlock>

      <Divider />

      {/* ── 4. Ascend Level + XP bar ── */}
      <LevelBlock
        ascendLevel={ascendLevel}
        animatedProgress={animatedProgress}
        currentLevelXP={currentLevelXP}
        xpToNextLevel={xpToNextLevel}
        className="flex-[1.4]" // slightly wider — the bar needs room
      />
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatBlock({ children, className = "" }) {
  return (
    <div className={`flex flex-col gap-1 px-5 py-4 ${className}`}>
      {children}
    </div>
  );
}

function StatLabel({ children }) {
  return (
    <p className="text-[11px] text-zinc-500 uppercase tracking-widest font-medium mt-0.5">
      {children}
    </p>
  );
}

function Divider() {
  return <div className="w-px self-stretch bg-zinc-800" />;
}

function LevelBlock({
  ascendLevel,
  animatedProgress,
  currentLevelXP,
  xpToNextLevel,
  isDormant = false,
  className = "",
}) {
  return (
    <div className={`flex flex-col gap-2 px-5 py-4 ${className}`}>
      {/* Level number + label */}
      <div className="flex items-baseline gap-2">
        <div className="flex items-baseline gap-1">
          <span className="text-[11px] text-zinc-500 uppercase tracking-widest font-medium">
            Lv.
          </span>
          <span className="text-3xl font-bold text-white tabular-nums leading-none">
            {ascendLevel}
          </span>
        </div>
        <span className="text-xs text-zinc-500 ml-auto tabular-nums">
          {currentLevelXP} / {xpToNextLevel} XP
        </span>
      </div>

      {/* XP progress bar */}
      <div className="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ease-out ${
            isDormant
              ? "bg-zinc-600" // muted during dormancy
              : "bg-gradient-to-r from-[#7F77DD] to-[#9f99e8]"
          }`}
          style={{ width: `${animatedProgress}%` }}
        />
      </div>

      <StatLabel>Ascend Level</StatLabel>
    </div>
  );
}
