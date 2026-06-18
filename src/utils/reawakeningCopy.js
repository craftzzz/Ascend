/**
 * reawakeningCopy.js
 *
 * The message pool for the Reawakening / Chapter X moment.
 *
 * DESIGN RULES for every entry in this pool:
 *   1. Acknowledge absence neutrally — never "you failed", "you missed", "you were gone X days"
 *   2. Forward-facing closing — the last sentence always points ahead, not back
 *   3. No accounting — don't quantify the gap, don't reference what was missed
 *   4. Two parts: a short HEADLINE (the hook) + a BODY (one or two sentences, max)
 *   5. Honest, not saccharine — avoid "you've got this!" energy. Trust the person.
 *
 * HOW SELECTION WORKS:
 *   We use the chapter number as a seed: messages[chapterNumber % messages.length]
 *   This means:
 *     - Same chapter always shows the same message (deterministic, not glitchy)
 *     - Different chapters show different messages (feels fresh over time)
 *     - No Math.random() = no re-render flicker, no surprise on refresh
 *
 *   With 16 messages and a modulo, chapters 1 and 17 get the same message.
 *   That's fine — a user on Chapter 17 is not the same person as on Chapter 1.
 *   The message will land differently.
 *
 * TO ADD MORE: just push to the array. The selection logic needs no changes.
 */

export const REAWAKENING_MESSAGES = [
  // ── Neutral acknowledgment, hard close ──
  {
    headline: "Chapter {n}.",
    body: "You stepped away. Now you're back. That's the whole story.",
  },
  {
    headline: "Chapter {n}.",
    body: "The gap happened. So did this moment. Keep moving.",
  },
  {
    headline: "Chapter {n}.",
    body: "You didn't quit. You paused. There's a difference — and you just proved it.",
  },
  {
    headline: "Chapter {n}.",
    body: "The streak resets. The level doesn't. Neither do you.",
  },
  {
    headline: "Chapter {n}.",
    body: "You came back before it became a habit not to. That matters more than you think.",
  },

  // ── Narrative / storytelling register ──
  {
    headline: "A new chapter opens.",
    body: "Every arc has pauses. Yours just ended.",
  },
  {
    headline: "Chapter {n} begins.",
    body: "The distance between chapters is a pause, not an ending. You're already past it.",
  },
  {
    headline: "Chapter {n}.",
    body: "Absence is part of every story worth telling. This is yours continuing.",
  },
  {
    headline: "Back.",
    body: "No explanation needed. No debt owed. Just today.",
  },

  // ── Direct, unsentimental ──
  {
    headline: "Here again.",
    body: "That's the only move that matters — showing back up.",
  },
  {
    headline: "Chapter {n}.",
    body: "Whatever pulled you away is behind you now.",
  },
  {
    headline: "Return.",
    body: "Most people who leave don't come back. You did. Start there.",
  },

  // ── Reframe the gap as proof of something ──
  {
    headline: "Chapter {n}.",
    body: "The hardest part isn't the streak. It's this exact moment. You're already through it.",
  },
  {
    headline: "Beginning again.",
    body: "Consistency was never about not stopping. It was always about starting back up.",
  },
  {
    headline: "Chapter {n}.",
    body: "There's no accounting for the gap. Just a door, and you walked through it.",
  },
  {
    headline: "Chapter {n} opens.",
    body: "You left. You came back. The arc doesn't care about the gap — only the return.",
  },
];

/**
 * getReawakeningMessage
 *
 * Returns the message for a given chapter number, with {n} replaced.
 * Deterministic: same chapter → same message, always.
 *
 * @param {number} chapterNumber — which chapter this reawakening is (1-indexed)
 * @returns {{ headline: string, body: string }}
 */
export function getReawakeningMessage(chapterNumber) {
  const index = (chapterNumber - 1) % REAWAKENING_MESSAGES.length;
  const template = REAWAKENING_MESSAGES[index];

  return {
    headline: template.headline.replace("{n}", chapterNumber),
    body: template.body,
  };
}
