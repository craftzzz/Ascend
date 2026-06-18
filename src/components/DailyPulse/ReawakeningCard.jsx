import { useState } from "react";
import { getReawakeningMessage } from "../../utils/reawakeningCopy";

/**
 * ReawakeningCard
 *
 * Shown when the user returns after 3+ days away (dormancy).
 * This replaces the normal Daily Pulse content until the user
 * clicks "Begin Chapter X" — at which point it dismisses and
 * the regular screen takes over.
 *
 * Props:
 * @param {number}   chapterNumber  — which return this is (1 = first time ever dormant)
 * @param {number}   daysSinceLastEntry — passed for future use; not displayed (no accounting)
 * @param {function} onBegin        — called when user clicks the button.
 *                                    Parent handles: increment chapter counter, log return.
 *
 * WHY THIS IS A SEPARATE COMPONENT (not a conditional inside DailyPulse):
 *   The reawakening moment has its own visual register — it's not just the
 *   Daily Pulse with a banner on top. Isolating it means:
 *     - DailyPulse.jsx stays readable (one concern per file)
 *     - You can iterate the card's design without touching pulse logic
 *     - The "ritual" feeling of a distinct screen is preserved
 *
 * ANIMATION NOTE:
 *   The component uses CSS opacity + translate on mount via Tailwind's
 *   `animate-` classes. We keep it subtle — this isn't a celebration,
 *   it's a quiet acknowledgment.
 */
export default function ReawakeningCard({ chapterNumber = 1, onBegin }) {
  const [isExiting, setIsExiting] = useState(false);
  const { headline, body } = getReawakeningMessage(chapterNumber);

  function handleBegin() {
    // Brief exit animation before the parent removes this component.
    // We don't await it — just set state, call onBegin after a short delay.
    setIsExiting(true);
    setTimeout(() => {
      onBegin?.();
    }, 300);
  }

  return (
    <div
      className={`
        flex flex-col items-center justify-center
        min-h-[60vh] px-8 py-16
        transition-all duration-300 ease-out
        ${isExiting ? "opacity-0 translate-y-2" : "opacity-100 translate-y-0"}
      `}
    >
      {/* ── Chapter badge ── */}
      {/* Small, quiet — the chapter number is context, not headline */}
      <div className="flex items-center gap-2 mb-8">
        <div className="h-px w-8 bg-zinc-700" />
        <span className="text-xs text-zinc-500 uppercase tracking-[0.2em] font-medium">
          Reawakening
        </span>
        <div className="h-px w-8 bg-zinc-700" />
      </div>

      {/* ── Main message ── */}
      <div className="text-center max-w-sm space-y-4">
        <h2 className="text-3xl font-bold text-white leading-tight">
          {headline}
        </h2>
        <p className="text-base text-zinc-400 leading-relaxed">
          {body}
        </p>
      </div>

      {/* ── Visual separator: subtle arc indicator ── */}
      {/* Three dots showing: past arc • gap (dimmed) • this arc */}
      {/* This is the only place we visually reference "something came before" */}
      <div className="flex items-center gap-2 mt-12 mb-10">
        {Array.from({ length: chapterNumber }).map((_, i) => {
          const isCurrentChapter = i === chapterNumber;
          const isPastChapter = i < chapterNumber;
          return (
            <div
              key={i}
              className={`rounded-full transition-all duration-500 ${
                isCurrentChapter
                  ? "w-6 h-2 bg-[#7F77DD]" // current: wider pill, accent color
                  : isPastChapter
                  ? "w-2 h-2 bg-zinc-700"   // past chapters: small, muted
                  : "w-2 h-2 bg-zinc-800"   // shouldn't render, safety fallback
              }`}
            />
          );
        })}
      </div>

      {/* ── CTA button ── */}
      {/*
        "Begin Chapter X" is the ritual action.
        The click is the acknowledgment — not reading the text, not scrolling.
        Clicking this means: "I see where I am. I'm choosing to move forward."
        That's why it's a button, not a dismissible toast or auto-dismiss timer.
      */}
      <button
        onClick={handleBegin}
        className="
          px-8 py-3
          bg-[#7F77DD] hover:bg-[#9089e8]
          text-white font-semibold text-sm
          rounded-lg
          transition-all duration-150
          active:scale-95
          shadow-lg shadow-purple-900/30
        "
      >
        Begin Chapter {chapterNumber}
      </button>

      {/* ── Level note: small reassurance ── */}
      {/* Reminds the user that their Ascend Level is intact — nothing was lost */}
      <p className="text-xs text-zinc-600 mt-6">
        Your Ascend Level is exactly where you left it.
      </p>
    </div>
  );
}
