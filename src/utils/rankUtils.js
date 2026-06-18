/**
 * rankUtils.js
 *
 * Weekly rank tiers are derived from your completion rate over the current
 * calendar week (Mon–Sun). The rank resets every Sunday night at midnight.
 *
 * Tier thresholds (days completed this week out of days elapsed):
 *   Recovering  — 0–39%   (you missed more than you showed up)
 *   Consistent  — 40–59%  (more than half, but not locked in yet)
 *   Locked In   — 60–79%  (solid, building momentum)
 *   Ascending   — 80–94%  (near-perfect week)
 *   Peak        — 95–100% (you didn't blink)
 *
 * Why percentage instead of raw count? A Monday user and a Saturday user
 * are at different points in the week — raw counts would be unfair.
 */

// ─── Date helpers ─────────────────────────────────────────────────────────────
//
// THE TIMEZONE PROBLEM — read this once, it'll save you hours of future pain.
//
// JavaScript's new Date("2025-06-17") parses ISO strings as midnight UTC.
// If you're in EST (UTC-5), that becomes 7:00 PM on June 16 *locally*.
// That means date comparisons using Date objects can silently shift by one day.
//
// The fix: never use new Date(isoString) for date logic.
// Instead, parse the year/month/day parts directly and use LOCAL midnight:
//   new Date(year, month - 1, day)  ← this is always local midnight, no UTC shift.
//
// toLocalDateString() is the other half of the fix — it gives you a
// "YYYY-MM-DD" string from a Date object using LOCAL time, not UTC.
// Compare: new Date().toISOString().slice(0,10) can return yesterday if you're
// west of UTC after 7pm. getLocalDateString() never has this problem.

/**
 * parseLocalDate
 * Safely parse "YYYY-MM-DD" to a Date at local midnight.
 * Use this everywhere instead of new Date(isoString).
 */
export function parseLocalDate(isoString) {
  const [year, month, day] = isoString.split("-").map(Number);
  return new Date(year, month - 1, day); // month is 0-indexed in JS
}

/**
 * getLocalDateString
 * Get today's date (or any Date object) as "YYYY-MM-DD" in LOCAL time.
 * Use this everywhere instead of new Date().toISOString().slice(0, 10).
 */
export function getLocalDateString(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * offsetDays
 * Return a new Date that is `n` days before (negative) or after (positive) the input.
 * This is how we "step backward" in the streak walk.
 *
 * Why not just subtract milliseconds? Because daylight saving time means
 * some days are 23 or 25 hours long. Subtracting 86400000ms can land on the
 * wrong day. setDate() handles DST correctly by working in calendar days.
 */
export function offsetDays(date, n) {
  const result = new Date(date);
  result.setDate(result.getDate() + n);
  return result;
}

export const RANKS = {
  RECOVERING: "Recovering",
  CONSISTENT: "Consistent",
  LOCKED_IN: "Locked In",
  ASCENDING: "Ascending",
  PEAK: "Peak",
};

/** Tailwind color classes for each rank — badge bg + text */
export const RANK_STYLES = {
  [RANKS.RECOVERING]: {
    bg: "bg-zinc-700",
    text: "text-zinc-300",
    dot: "bg-zinc-400",
    label: "Recovering",
  },
  [RANKS.CONSISTENT]: {
    bg: "bg-teal-900/60",
    text: "text-teal-300",
    dot: "bg-teal-400",
    label: "Consistent",
  },
  [RANKS.LOCKED_IN]: {
    bg: "bg-blue-900/60",
    text: "text-blue-300",
    dot: "bg-blue-400",
    label: "Locked In",
  },
  [RANKS.ASCENDING]: {
    bg: "bg-purple-900/60",
    text: "text-purple-300",
    dot: "bg-[#7F77DD]",
    label: "Ascending",
  },
  [RANKS.PEAK]: {
    bg: "bg-amber-900/60",
    text: "text-amber-300",
    dot: "bg-[#EF9F27]",
    label: "Peak",
  },
};

/**
 * getRankFromWeeklyRate
 * @param {number} completionRate — 0.0 to 1.0 (days completed / days elapsed this week)
 * @returns {string} one of the RANKS values
 */
export function getRankFromWeeklyRate(completionRate) {
  if (completionRate >= 0.95) return RANKS.PEAK;
  if (completionRate >= 0.8) return RANKS.ASCENDING;
  if (completionRate >= 0.6) return RANKS.LOCKED_IN;
  if (completionRate >= 0.4) return RANKS.CONSISTENT;
  return RANKS.RECOVERING;
}

/**
 * getWeeklyCompletionRate
 * Calculates days completed vs days elapsed in the current Mon–Sun week.
 *
 * @param {Array<{ date: string, completed: boolean }>} logEntries
 *   — array of daily log objects with ISO date strings
 * @returns {{ rate: number, daysCompleted: number, daysElapsed: number }}
 */
export function getWeeklyCompletionRate(logEntries) {
  const now = new Date();

  // Get Monday of the current week (ISO week: Mon = day 1)
  const dayOfWeek = now.getDay(); // 0=Sun, 1=Mon ... 6=Sat
  const daysFromMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  const monday = new Date(now);
  monday.setDate(now.getDate() - daysFromMonday);
  monday.setHours(0, 0, 0, 0);

  // Days elapsed this week (including today = at least 1)
  const daysElapsed = daysFromMonday + 1;

  // Count completed days within this week's window.
  // parseLocalDate() avoids the UTC-shift bug — see header comment above.
  const daysCompleted = logEntries.filter((entry) => {
    const entryDate = parseLocalDate(entry.date);
    return entryDate >= monday && entryDate <= now && entry.completed;
  }).length;

  const rate = daysElapsed > 0 ? daysCompleted / daysElapsed : 0;

  return { rate, daysCompleted, daysElapsed };
}

// ─── Streak calculation ───────────────────────────────────────────────────────
//
// HOW THE BACKWARD WALK WORKS — step by step.
//
// Imagine your log entries as a timeline:
//   June 10 ✅  June 11 ✅  June 12 ❌  June 13 ✅  June 14 ✅  June 15 ✅  June 16 ✅
//
// We start at today (June 17) and step backward one day at a time.
//
// Step 1: Build a lookup table.
//   We convert the logEntries array into a JavaScript Set of date strings
//   where completed === true. A Set gives us O(1) lookup — checking "is this
//   date in the set?" takes the same time whether you have 10 entries or 10,000.
//   Compare: searching an array is O(n) — it checks every item every time.
//
// Step 2: Handle the "today not logged yet" case.
//   If today's date is NOT in the completed set, we don't immediately return 0.
//   It might be 7am and you haven't opened the app. Instead, we try starting
//   the count from yesterday. If yesterday also isn't in the set, THEN it's 0.
//
// Step 3: Walk backward, counting consecutive days.
//   Starting from our check date, we ask: "is this date in completedDates?"
//   If yes: increment streak, move to the day before.
//   If no:  stop and return the count.
//
// Why a Set instead of .find() on the array every iteration?
//   .find() is O(n). If you have 365 log entries and a 100-day streak, you'd
//   call .find() 100 times, each scanning up to 365 items = 36,500 operations.
//   A Set lookup is ~1 operation. The Set approach is O(n) total — once to
//   build the Set, then O(1) per day checked. This matters as your data grows.

/**
 * calculateStreak
 * Count consecutive completed days ending at (or before) today.
 *
 * @param {Array<{ date: string, completed: boolean }>} logEntries
 * @returns {number} streak in days (0 if no recent completions)
 */
export function calculateStreak(logEntries) {
  if (!logEntries || logEntries.length === 0) return 0;

  // Step 1: Build the completed-date lookup Set.
  // We only add entries where completed === true.
  // A missing entry and completed:false are both "not in the Set" — both break the streak.
  const completedDates = new Set(
    logEntries
      .filter((entry) => entry.completed === true)
      .map((entry) => entry.date) // e.g. "2025-06-16"
  );

  // Step 2: Determine starting point for the walk.
  // We use our safe local-date helper to avoid the UTC timezone trap.
  const todayStr = getLocalDateString();

  // If today is already completed, start counting from today.
  // If today has no completed entry yet, start from yesterday instead —
  // the user might just not have opened the app yet today.
  let checkDate = completedDates.has(todayStr)
    ? new Date() // today — will be converted to string each iteration
    : offsetDays(new Date(), -1); // yesterday

  // Step 3: Walk backward, counting.
  let streak = 0;
  while (true) {
    const dateStr = getLocalDateString(checkDate);

    if (completedDates.has(dateStr)) {
      // This day is completed — count it and go back one more day.
      streak++;
      checkDate = offsetDays(checkDate, -1);
    } else {
      // Gap found. Stop here. Don't count this day.
      break;
    }

    // Safety valve: don't loop more than 3650 times (10 years of data).
    // In practice this will never trigger, but infinite loops are silent killers.
    if (streak > 3650) break;
  }

  return streak;
}

// ─── Dormancy detection ───────────────────────────────────────────────────────
//
// Dormancy triggers when 3 or more days have passed since your last log entry.
// "Last log entry" means the most recent date in your log, regardless of
// whether it was completed or not — because we're detecting ABSENCE, not failure.
//
// Why 3 days, not 2?
//   Two days away could be a deliberate rest weekend.
//   Three days signals a genuine break in the habit loop — enough time that
//   "resuming" feels meaningfully different from "continuing."
//
// Why use the most recent ENTRY date, not most recent COMPLETED date?
//   If someone logged a rest day (completed: false) yesterday, they're still
//   engaging with the system — not dormant. Dormancy is about absence from
//   the app, not failure to complete tasks.

/**
 * getIsDormant
 * Returns true if the user hasn't logged anything in 3 or more days.
 *
 * @param {Array<{ date: string, completed: boolean }>} logEntries
 * @returns {boolean}
 */
export function getIsDormant(logEntries) {
  if (!logEntries || logEntries.length === 0) {
    // No entries at all — brand new user, not dormant yet.
    // (We don't want to greet a new user with a Dormancy Arc.)
    return false;
  }

  // Find the most recent log entry date by sorting the date strings.
  // ISO date strings ("YYYY-MM-DD") sort correctly as plain strings —
  // lexicographic order and chronological order are the same for this format.
  // This means we DON'T need to parse them to Date objects just to find the max.
  const mostRecentDateStr = logEntries
    .map((entry) => entry.date)
    .sort() // ascending: "2025-06-10", "2025-06-11", ...
    .at(-1); // .at(-1) gets the last item = the most recent date

  // Now calculate the gap between that date and today.
  const mostRecentDate = parseLocalDate(mostRecentDateStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0); // normalize to local midnight for clean day math

  // Difference in milliseconds ÷ ms-per-day = difference in calendar days
  const MS_PER_DAY = 1000 * 60 * 60 * 24;
  const daysSinceLastEntry = Math.floor(
    (today - mostRecentDate) / MS_PER_DAY
  );

  // 3 or more days away = dormant
  return daysSinceLastEntry >= 3;
}

/**
 * getDaysSinceLastEntry
 * Utility used by the Reawakening display to show context like "back after 5 days."
 * Returns 0 if the user logged today.
 *
 * @param {Array<{ date: string, completed: boolean }>} logEntries
 * @returns {number}
 */
export function getDaysSinceLastEntry(logEntries) {
  if (!logEntries || logEntries.length === 0) return 0;

  const mostRecentDateStr = logEntries.map((e) => e.date).sort().at(-1);
  const mostRecentDate = parseLocalDate(mostRecentDateStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const MS_PER_DAY = 1000 * 60 * 60 * 24;
  return Math.floor((today - mostRecentDate) / MS_PER_DAY);
}

/**
 * get90DayCompletionRate
 * Rolling 90-day window ending today.
 *
 * @param {Array<{ date: string, completed: boolean }>} logEntries
 * @returns {number} 0.0 to 1.0
 */
export function get90DayCompletionRate(logEntries) {
  const now = new Date();
  const ninetyDaysAgo = new Date(now);
  ninetyDaysAgo.setDate(now.getDate() - 89); // inclusive of today = 90 days
  ninetyDaysAgo.setHours(0, 0, 0, 0);

  const windowEntries = logEntries.filter((entry) => {
    const entryDate = parseLocalDate(entry.date);
    return entryDate >= ninetyDaysAgo && entryDate <= now;
  });

  if (windowEntries.length === 0) return 0;
  const completed = windowEntries.filter((e) => e.completed).length;
  return completed / 90; // denominator is always 90, not just logged days
  // Why 90 and not windowEntries.length?
  // Because a day with no entry = a day you didn't log = effectively missed.
  // This keeps the metric honest and hard to game by simply not logging bad days.
}
