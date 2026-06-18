/**
 * DailyPulse.jsx — Phase 1 scaffold
 *
 * Build status:
 *   ✅ StreakDisplayRow
 *   ✅ ReawakeningCard
 *   ✅ TodaysFocus
 *   ✅ TodaysSignals
 *   ⬜ AICoachNudge       — next session
 *   ⬜ ActionRow          — next session
 *   ⬜ CloseState         — next session
 *
 * ── STATE OWNED HERE ─────────────────────────────────────────────────────────
 *
 *   dayState         — unified daily log state (signals + tasks)
 *                      → feeds TodaysFocus (via derived tasks) and TodaysSignals
 *
 *   hasAcknowledgedReturn + chapterNumber — reawakening gate
 *
 * ── DATA FLOW ────────────────────────────────────────────────────────────────
 *
 *   MOCK_LOG_ENTRIES → calculateStreak, getIsDormant, getWeeklyCompletionRate,
 *                       get90DayCompletionRate → StreakDisplayRow props
 *
 *   dayState → getTasksFromDayState() → TodaysFocus props
 *   dayState.signals                  → TodaysSignals props
 *
 *   onToggle(taskId)   → applyTaskToggle(dayState, taskId) → setDayState
 *   onSignalChange(k,v) → applySignalChange(dayState, k, v) → setDayState
 *
 * When Dexie is wired:
 *   - MOCK_LOG_ENTRIES → db.logs.where('date').query()
 *   - dayState initial value → today's existing log entry (if any) or DEFAULT_DAY_STATE
 *   - setDayState calls get a db.logs.put() after the state update
 *
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { useState } from "react";
import StreakDisplayRow from "../components/DailyPulse/StreakDisplayRow";
import ReawakeningCard from "../components/DailyPulse/ReawakeningCard";
import TodaysFocus from "../components/DailyPulse/TodaysFocus";
import TodaysSignals from "../components/DailyPulse/TodaysSignals";
import {
  getRankFromWeeklyRate,
  getWeeklyCompletionRate,
  get90DayCompletionRate,
  calculateStreak,
  getIsDormant,
  getDaysSinceLastEntry,
} from "../utils/rankUtils";
import { getLevelFromXP } from "../utils/xpUtils";
import {
  DEFAULT_DAY_STATE,
  getTasksFromDayState,
  areAllTasksComplete,
  applyTaskToggle,
  applySignalChange,
} from "../utils/dayStateUtils";

// ─── Mock log history (streak / rank / dormancy source) ───────────────────────

const today = new Date();
const d = (daysAgo) => {
  const date = new Date(today);
  date.setDate(today.getDate() - daysAgo);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

// Swap the comment blocks to test Reawakening vs Normal state:

// ── Dormant test (uncomment to test Reawakening card):
// const MOCK_LOG_ENTRIES = [
//   { date: d(7), completed: true },
//   { date: d(6), completed: true },
//   { date: d(5), completed: true },
//   // 4-day gap → isDormant = true
// ];
// const MOCK_CHAPTER_NUMBER = 2;

// ── Normal test:
const MOCK_LOG_ENTRIES = [
  { date: d(10), completed: true },
  { date: d(9),  completed: true },
  { date: d(8),  completed: false },
  { date: d(7),  completed: true },
  { date: d(6),  completed: true },
  { date: d(5),  completed: true },
  { date: d(4),  completed: true },
  { date: d(3),  completed: true },
  { date: d(2),  completed: true },
  { date: d(1),  completed: true },
];
const MOCK_CHAPTER_NUMBER = 1;

const MOCK_TOTAL_XP = 420;

// ─────────────────────────────────────────────────────────────────────────────

export default function DailyPulse() {
  // ── Reawakening state ──
  const [hasAcknowledgedReturn, setHasAcknowledgedReturn] = useState(false);
  const [chapterNumber, setChapterNumber] = useState(MOCK_CHAPTER_NUMBER);

  // ── Daily log state — the single source of truth for today's activity ──
  const [dayState, setDayState] = useState(DEFAULT_DAY_STATE);

  // ── Derived display values from log history ──
  const isDormant          = getIsDormant(MOCK_LOG_ENTRIES);
  const daysSinceLastEntry = getDaysSinceLastEntry(MOCK_LOG_ENTRIES);
  const streakDays         = calculateStreak(MOCK_LOG_ENTRIES);

  const { rate: weeklyRate } = getWeeklyCompletionRate(MOCK_LOG_ENTRIES);
  const weeklyRank           = getRankFromWeeklyRate(weeklyRate);
  const ninetyDayRate        = get90DayCompletionRate(MOCK_LOG_ENTRIES);

  const { level, currentLevelXP, xpToNextLevel, progressPercent } =
    getLevelFromXP(MOCK_TOTAL_XP);

  // ── Derived task list and completion status ──
  const tasks       = getTasksFromDayState(dayState);
  const readyToClose = areAllTasksComplete(dayState);

  // ── Handlers — both delegate entirely to pure utils ──
  function handleTaskToggle(taskId) {
    setDayState((current) => applyTaskToggle(current, taskId));
  }

  function handleSignalChange(signalKey, value) {
    setDayState((current) => applySignalChange(current, signalKey, value));
  }

  function handleReawakeningBegin() {
    setChapterNumber((n) => n + 1);
    setHasAcknowledgedReturn(true);
    // TODO (Dexie): db.settings.update("chapterNumber", n + 1)
    // TODO (Dexie): db.logs.add({ date: today, returnAcknowledged: true, ...DEFAULT_DAY_STATE })
  }

  // ── State A: Reawakening gate ──
  if (isDormant && !hasAcknowledgedReturn) {
    return (
      <div className="max-w-4xl mx-auto px-6">
        <ReawakeningCard
          chapterNumber={chapterNumber}
          daysSinceLastEntry={daysSinceLastEntry}
          onBegin={handleReawakeningBegin}
        />
      </div>
    );
  }

  // ── State B: Normal Daily Pulse ──
  return (
    <div className="flex flex-col gap-4 p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-2">
        <h1 className="text-2xl font-bold text-white">Daily Pulse</h1>
        <p className="text-sm text-zinc-500 mt-1">
          {new Date().toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}
        </p>
      </div>

      {/* 1 — Streak row */}
      <StreakDisplayRow
        streakDays={streakDays}
        ninetyDayRate={ninetyDayRate}
        weeklyRank={weeklyRank}
        ascendLevel={level}
        progressPercent={progressPercent}
        currentLevelXP={currentLevelXP}
        xpToNextLevel={xpToNextLevel}
        isDormant={false}
      />

      {/* 2 — Today's Focus */}
      <TodaysFocus
        tasks={tasks}
        onToggle={handleTaskToggle}
      />

      {/* 3 — Today's Signals */}
      <TodaysSignals
        signals={dayState.signals}
        onSignalChange={handleSignalChange}
      />

      {/* 4–6 — Placeholders (next session) */}
      <div className="rounded-xl bg-[#1a1a1a] border border-zinc-800 border-dashed p-6 text-center text-zinc-600 text-sm">
        AI Coach Nudge — next session
      </div>

      {/* Close the Pulse — muted until all tasks done, then activates */}
      <button
        disabled={!readyToClose}
        className={`
          w-full py-3 rounded-xl text-sm font-semibold
          transition-all duration-300
          ${readyToClose
            ? "bg-[#7F77DD] hover:bg-[#9089e8] text-white shadow-lg shadow-purple-900/30 active:scale-[0.99]"
            : "bg-zinc-800 text-zinc-600 cursor-not-allowed"
          }
        `}
      >
        {readyToClose ? "Close the Day →" : "Complete your focus tasks to close the day"}
      </button>
    </div>
  );
}
