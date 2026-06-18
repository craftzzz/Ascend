/**
 * TodaysSignals.jsx
 *
 * Three signal inputs that update dayState directly:
 *   1. Cronometer synced? (binary toggle)
 *   2. Trained today?    (three-state: yes / no / rest)
 *   3. Trained with friend? (binary, only shown when trained === 'yes')
 *
 * Like TodaysFocus, this is purely presentational — it receives current signal
 * values and fires onSignalChange(key, value) callbacks. DailyPulse owns state.
 *
 * Props:
 * @param {{ trained, trainedWithFriend, cronoSynced }} signals — from dayState.signals
 * @param {function} onSignalChange — (signalKey: string, value: any) => void
 */
export default function TodaysSignals({ signals, onSignalChange }) {
  return (
    <div className="rounded-xl bg-[#1a1a1a] border border-zinc-800 overflow-hidden">
      {/* ── Header ── */}
      <div className="px-5 py-4 border-b border-zinc-800">
        <h2 className="text-sm font-semibold text-white">Today's Signals</h2>
        <p className="text-xs text-zinc-500 mt-0.5">
          Quick check-ins that sync with your focus tasks
        </p>
      </div>

      {/* ── Signal rows ── */}
      <div className="divide-y divide-zinc-800/60">

        {/* 1. Cronometer synced */}
        <BinarySignalRow
          label="Cronometer synced today?"
          description="Nutrition logged in Cronometer"
          value={signals.cronoSynced}
          onToggle={() => onSignalChange("cronoSynced", !signals.cronoSynced)}
          activeColor="teal"
        />

        {/* 2. Trained today — three-state */}
        <TrainedSignalRow
          value={signals.trained}
          onChange={(val) => onSignalChange("trained", val)}
        />

        {/* 3. Trained with friend — conditional */}
        {/*
          This row uses a CSS height transition rather than conditional rendering.
          WHY: if we use {signals.trained === 'yes' && <Row />}, the row
          unmounts and remounts, losing any in-progress animation.
          With max-height transition, it slides in/out smoothly.
          The content is still hidden from assistive tech when collapsed
          via aria-hidden.
        */}
        <div
          className={`
            transition-all duration-300 ease-in-out overflow-hidden
            ${signals.trained === "yes" ? "max-h-24 opacity-100" : "max-h-0 opacity-0"}
          `}
          aria-hidden={signals.trained !== "yes"}
        >
          <BinarySignalRow
            label="Trained with a friend?"
            description="Accountability bonus — +5 XP"
            value={signals.trainedWithFriend}
            onToggle={() =>
              onSignalChange("trainedWithFriend", !signals.trainedWithFriend)
            }
            activeColor="purple"
          />
        </div>

      </div>
    </div>
  );
}

// ─── BinarySignalRow ─────────────────────────────────────────────────────────
// A simple yes/no signal with a pill toggle.

const ACTIVE_COLORS = {
  teal:   { track: "bg-[#1D9E75]", thumb: "translate-x-5" },
  purple: { track: "bg-[#7F77DD]", thumb: "translate-x-5" },
  amber:  { track: "bg-[#EF9F27]", thumb: "translate-x-5" },
};

function BinarySignalRow({ label, description, value, onToggle, activeColor = "teal" }) {
  const colors = ACTIVE_COLORS[activeColor] ?? ACTIVE_COLORS.teal;

  return (
    <div className="flex items-center gap-4 px-5 py-3.5">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-zinc-200 leading-tight">{label}</p>
        {description && (
          <p className="text-xs text-zinc-500 mt-0.5">{description}</p>
        )}
      </div>

      {/* Toggle pill */}
      <button
        onClick={onToggle}
        role="switch"
        aria-checked={value}
        className={`
          relative inline-flex w-11 h-6 shrink-0 rounded-full
          transition-colors duration-200 ease-in-out
          focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2
          focus-visible:outline-[#7F77DD]
          ${value ? colors.track : "bg-zinc-700"}
        `}
      >
        <span
          className={`
            inline-block w-5 h-5 mt-0.5 ml-0.5
            rounded-full bg-white shadow
            transition-transform duration-200 ease-in-out
            ${value ? colors.thumb : "translate-x-0"}
          `}
        />
      </button>
    </div>
  );
}

// ─── TrainedSignalRow ─────────────────────────────────────────────────────────
// Three-state selector: yes / no / rest
// Uses a segmented control rather than a toggle — three states can't map to binary.

const TRAINED_OPTIONS = [
  { value: "yes",  label: "Trained",   activeClass: "bg-[#1D9E75] text-white" },
  { value: "rest", label: "Rest day",  activeClass: "bg-zinc-600 text-white"   },
  { value: "no",   label: "Rest day",  activeClass: "bg-zinc-600 text-white"   },
  // Note: 'no' and 'rest' look similar but carry different data meaning:
  //   'rest' = deliberate recovery choice → partial XP credit, green signal
  //   'no'   = didn't train, no particular reason → no XP, neutral signal
];

// Simpler explicit array since we only have 3 options and distinct styling per state:
const TRAINED_SEGMENTS = [
  {
    value: "yes",
    label: "Trained",
    active: "bg-[#1D9E75] text-white shadow-sm",
    inactive: "text-zinc-400 hover:text-zinc-200",
  },
  {
    value: "rest",
    label: "Rest day",
    active: "bg-zinc-600 text-white shadow-sm",
    inactive: "text-zinc-400 hover:text-zinc-200",
  },
  {
    value: "no",
    label: "Skipped",
    active: "bg-zinc-700 text-zinc-300 shadow-sm",
    inactive: "text-zinc-500 hover:text-zinc-300",
  },
];

function TrainedSignalRow({ value, onChange }) {
  return (
    <div className="flex items-center gap-4 px-5 py-3.5">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-zinc-200 leading-tight">
          Trained today?
        </p>
        <p className="text-xs text-zinc-500 mt-0.5">
          {value === "yes"
            ? "Nice — log your workout in Fitness & Body later"
            : value === "rest"
            ? "Smart. Recovery is part of the program."
            : "No training logged yet"}
        </p>
      </div>

      {/* Segmented control */}
      <div className="flex items-center gap-1 bg-zinc-800 rounded-lg p-1 shrink-0">
        {TRAINED_SEGMENTS.map((seg) => (
          <button
            key={seg.value}
            onClick={() => onChange(seg.value)}
            className={`
              px-3 py-1 rounded-md text-xs font-medium
              transition-all duration-150
              ${value === seg.value ? seg.active : seg.inactive}
            `}
          >
            {seg.label}
          </button>
        ))}
      </div>
    </div>
  );
}
