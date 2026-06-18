/**
 * xpUtils.js
 *
 * Ascend Level is PERMANENT — it never resets.
 * Formula: 50% results + 30% consistency + 20% effort
 *
 * For Phase 1, we're not computing the full weighted formula yet —
 * we don't have enough data axes wired up. Instead we store raw XP
 * and derive level from total XP. The weighting formula gets applied
 * when you award XP for each category (results, consistency, effort)
 * so the math is correct from day one even if the display is simple.
 *
 * XP per day (Phase 1 approximation):
 *   Consistency (showing up)      → 20 XP  (30% weight, most impactful daily)
 *   Results (completed all tasks) → 25 XP  (50% weight)
 *   Effort (trained with friend)  → 5 XP   (20% weight, partial proxy)
 *
 * Level thresholds use a quadratic curve so early levels feel fast
 * (motivating) and later levels feel meaningful (not trivial).
 *
 * XP to reach level N = 100 * N^1.5  (cumulative)
 * So: L1=100, L2=283, L3=520, L4=800, L5=1118 ...
 * This means early levels take ~2-5 days, later ones take weeks.
 */

/**
 * xpForLevel — total XP needed to REACH this level (cumulative)
 * Level 0 = 0 XP (starting state)
 */
export function xpForLevel(level) {
  if (level <= 0) return 0;
  return Math.floor(100 * Math.pow(level, 1.5));
}

/**
 * getLevelFromXP
 * Binary-searches the curve to find what level a total XP amount corresponds to.
 * Returns { level, currentLevelXP, xpToNextLevel, progressPercent }
 */
export function getLevelFromXP(totalXP) {
  if (totalXP < 0) totalXP = 0;

  // Find the highest level where cumulative XP threshold ≤ totalXP
  let level = 0;
  while (xpForLevel(level + 1) <= totalXP) {
    level++;
    if (level > 999) break; // safety cap
  }

  const xpAtCurrentLevel = xpForLevel(level);
  const xpAtNextLevel = xpForLevel(level + 1);
  const currentLevelXP = totalXP - xpAtCurrentLevel; // XP earned within this level
  const xpToNextLevel = xpAtNextLevel - xpAtCurrentLevel; // XP span of this level
  const progressPercent = Math.min(
    100,
    Math.floor((currentLevelXP / xpToNextLevel) * 100)
  );

  return {
    level,
    currentLevelXP,
    xpToNextLevel,
    progressPercent,
    totalXP,
  };
}

/**
 * XP awards — call these when logging daily data.
 * Keeping them in one place means you never have to hunt for "why did I get X XP."
 */
export const XP_AWARDS = {
  SHOWED_UP: 20,        // consistency pillar — just logging the day
  ALL_TASKS_DONE: 25,   // results pillar — every checklist item complete
  TRAINED_WITH_FRIEND: 5, // effort proxy — social accountability bonus
  REST_DAY_LOGGED: 10, // still showed up, just resting — consistency partial credit
};
