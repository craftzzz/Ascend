/**
 * TodaysFocus.jsx
 *
 * Renders the task checklist for today. Tasks are passed in as a derived
 * array from getTasksFromDayState() — this component is purely presentational.
 * It receives tasks and an onToggle callback; it never touches state directly.
 *
 * WHY PURELY PRESENTATIONAL?
 *   The task list is a view of dayState. If this component owned its own
 *   state, you'd have two sources of truth and they'd drift. Instead:
 *     DailyPulse owns dayState
 *     dayStateUtils derives the task array
 *     TodaysFocus renders it and calls back on interaction
 *     DailyPulse updates dayState via applyTaskToggle
 *   One loop. No sync. No drift.
 *
 * Props:
 * @param {Array}    tasks      — from getTasksFromDayState(dayState)
 * @param {function} onToggle   — (taskId: string) => void
 */

const CATEGORY_STYLES = {
  fitness: {
    label: "Fitness",
    bg: "bg-teal-900/40",
    text: "text-teal-300",
    ring: "ring-teal-700/50",
    check: "bg-[#1D9E75] border-[#1D9E75]",
    checkHover: "hover:border-teal-500",
    pip: "bg-[#1D9E75]",
  },
  nutrition: {
    label: "Nutrition",
    bg: "bg-purple-900/40",
    text: "text-purple-300",
    ring: "ring-purple-700/50",
    check: "bg-[#7F77DD] border-[#7F77DD]",
    checkHover: "hover:border-purple-500",
    pip: "bg-[#7F77DD]",
  },
  habit: {
    label: "Habit",
    bg: "bg-amber-900/40",
    text: "text-amber-300",
    ring: "ring-amber-700/50",
    check: "bg-[#EF9F27] border-[#EF9F27]",
    checkHover: "hover:border-amber-500",
    pip: "bg-[#EF9F27]",
  },
};

export default function TodaysFocus({ tasks = [], onToggle }) {
  const completedCount = tasks.filter((t) => t.completed).length;
  const allDone = completedCount === tasks.length && tasks.length > 0;

  return (
    <div className="rounded-xl bg-[#1a1a1a] border border-zinc-800 overflow-hidden">
      {/* ── Header ── */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
        <div>
          <h2 className="text-sm font-semibold text-white">Today's Focus</h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            {allDone
              ? "All done — ready to close the day"
              : `${completedCount} of ${tasks.length} complete`}
          </p>
        </div>

        {/* Completion pip row — quick visual of overall progress */}
        <div className="flex items-center gap-1.5">
          {tasks.map((task) => (
            <div
              key={task.id}
              className={`w-2 h-2 rounded-full transition-all duration-300 ${
                task.completed
                  ? task.isRestDay
                    ? "bg-zinc-500"   // rest day: complete but muted
                    : CATEGORY_STYLES[task.category]?.pip ?? "bg-zinc-400"
                  : "bg-zinc-700"     // incomplete
              }`}
            />
          ))}
        </div>
      </div>

      {/* ── Task list ── */}
      <ul className="divide-y divide-zinc-800/60">
        {tasks.map((task) => (
          <TaskRow
            key={task.id}
            task={task}
            onToggle={onToggle}
          />
        ))}
      </ul>
    </div>
  );
}

// ─── TaskRow ──────────────────────────────────────────────────────────────────

function TaskRow({ task, onToggle }) {
  const style = CATEGORY_STYLES[task.category] ?? CATEGORY_STYLES.habit;

  return (
    <li>
      <button
        onClick={() => onToggle(task.id)}
        className="
          w-full flex items-center gap-4 px-5 py-3.5
          text-left
          transition-colors duration-100
          hover:bg-zinc-800/40
          active:bg-zinc-800/70
          group
        "
      >
        {/* Custom checkbox */}
        <div
          className={`
            w-5 h-5 rounded-md border-2 shrink-0
            flex items-center justify-center
            transition-all duration-200
            ${
              task.completed
                ? task.isRestDay
                  ? "bg-zinc-600 border-zinc-600"  // rest: muted complete
                  : style.check                     // normal: category color
                : `bg-transparent border-zinc-600 ${style.checkHover}`
            }
          `}
        >
          {task.completed && (
            <svg
              className="w-3 h-3 text-white"
              viewBox="0 0 12 12"
              fill="none"
            >
              <path
                d="M2 6l3 3 5-5"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </div>

        {/* Label */}
        <span
          className={`
            flex-1 text-sm font-medium transition-all duration-200
            ${
              task.completed
                ? task.isRestDay
                  ? "line-through text-zinc-500"   // rest day: struck through, muted
                  : "line-through text-zinc-500"   // done: struck through
                : "text-zinc-200"                  // pending: normal
            }
          `}
        >
          {task.label}
        </span>

        {/* Category tag */}
        <span
          className={`
            text-[10px] font-semibold uppercase tracking-widest px-2 py-0.5
            rounded-full ring-1
            ${style.bg} ${style.text} ${style.ring}
            shrink-0
          `}
        >
          {style.label}
        </span>
      </button>
    </li>
  );
}
