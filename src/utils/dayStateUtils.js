/**
 * dayStateUtils.js
 *
 * Utilities for the unified daily state object.
 *
 * The daily state shape (lives in DailyPulse's useState, later in Dexie):
 *
 *   {
 *     signals: {
 *       trained: 'yes' | 'no' | 'rest',
 *       trainedWithFriend: boolean,
 *       cronoSynced: boolean,
 *     },
 *     tasks: {
 *       eveningPulseComplete: boolean,
 *     }
 *   }
 *
 * Tasks are DERIVED from this state via getTasksFromDayState().
 * They are never stored separately — computing them is cheap (microseconds),
 * and storing them separately creates sync problems that are expensive (hours).
 */

/**
 * getTasksFromDayState
 *
 * Returns the current task list as a derived view of dayState.
 * Call this in the render path — it's pure and fast.
 *
 * The `linkedSignal` field tells the interaction handler how to write back:
 *   - null            → directly toggle tasks[id]
 *   - 'cronoSynced'   → toggle signals.cronoSynced
 *   - 'trained'       → set signals.trained to 'yes' (if currently 'no')
 *                       or 'no' (if currently 'yes') — rest day is set via signal, not task
 *
 * @param {{ signals: object, tasks: object }} dayState
 * @returns {Array<TaskObject>}
 */
export function getTasksFromDayState(dayState) {
  const { signals, tasks } = dayState;

  return [
    {
      id: "workout",
      // Label changes based on training state — rest day is positive, not a miss
      label: signals.trained === "rest" ? "Rest day" : "Log workout",
      category: "fitness",
      // Complete if you trained OR if you're on a rest day — both are valid
      completed: signals.trained === "yes" || signals.trained === "rest",
      // Checking this task in the UI should set trained → 'yes'
      // Unchecking should set trained → 'no' (not 'rest' — rest is set explicitly via signal)
      linkedSignal: "trained",
      // Rest days show as complete but visually muted — done, not missed
      isRestDay: signals.trained === "rest",
    },
    {
      id: "cronometer",
      label: "Sync Cronometer",
      category: "nutrition",
      completed: signals.cronoSynced,
      linkedSignal: "cronoSynced",
      isRestDay: false,
    },
    {
      id: "evening",
      label: "Complete evening pulse",
      category: "habit",
      completed: tasks.eveningPulseComplete,
      // null = directly checkable, no signal to update
      linkedSignal: null,
      isRestDay: false,
    },
  ];
}

/**
 * areAllTasksComplete
 *
 * Used to determine whether the "Close the Pulse" action should be available.
 * Does NOT write `completed: true` to anything — that's the explicit close action's job.
 *
 * @param {{ signals: object, tasks: object }} dayState
 * @returns {boolean}
 */
export function areAllTasksComplete(dayState) {
  const tasks = getTasksFromDayState(dayState);
  return tasks.every((t) => t.completed);
}

/**
 * applyTaskToggle
 *
 * Pure function — takes current dayState and a task id, returns the next dayState.
 * All toggle logic lives here, not scattered across components.
 *
 * WHY A PURE FUNCTION?
 *   Components call setDayState(applyTaskToggle(dayState, taskId)).
 *   This pattern means the toggle logic is testable in isolation — you can
 *   verify it with console.log(applyTaskToggle(state, 'workout')) without
 *   rendering anything. When bugs appear, you find them in the logic layer,
 *   not inside a component event handler.
 *
 * @param {{ signals: object, tasks: object }} dayState
 * @param {string} taskId — id of the task being toggled
 * @returns {{ signals: object, tasks: object }} new dayState (never mutates the input)
 */
export function applyTaskToggle(dayState, taskId) {
  const tasks = getTasksFromDayState(dayState);
  const task = tasks.find((t) => t.id === taskId);
  if (!task) return dayState; // unknown task id — return unchanged, don't crash

  // Spread to avoid mutation — always return a fresh object
  const next = {
    ...dayState,
    signals: { ...dayState.signals },
    tasks: { ...dayState.tasks },
  };

  if (task.linkedSignal === "trained") {
    // Toggling the workout task flips between 'yes' and 'no'.
    // 'rest' can only be set via the signal directly — it's a deliberate choice,
    // not something you arrive at by clicking the task checkbox.
    next.signals.trained = dayState.signals.trained === "yes" ? "no" : "yes";
    // If un-training, also clear the friend toggle — you can't have trained with
    // a friend if you didn't train. This is cascade logic, not "sync."
    if (next.signals.trained !== "yes") {
      next.signals.trainedWithFriend = false;
    }
  } else if (task.linkedSignal === "cronoSynced") {
    next.signals.cronoSynced = !dayState.signals.cronoSynced;
  } else if (task.linkedSignal === null) {
    // Direct toggle — the task id matches a key in dayState.tasks
    next.tasks["eveningPulseComplete"] = !dayState.tasks["eveningPulseComplete"];
  }

  return next;
}

/**
 * applySignalChange
 *
 * Same pattern as applyTaskToggle but for direct signal interactions
 * (the Today's Signals section, where the user explicitly sets trained/rest/etc).
 *
 * @param {{ signals: object, tasks: object }} dayState
 * @param {string} signalKey — key in dayState.signals
 * @param {*} value — the new value for that signal
 * @returns {{ signals: object, tasks: object }}
 */
export function applySignalChange(dayState, signalKey, value) {
  const next = {
    ...dayState,
    signals: { ...dayState.signals, [signalKey]: value },
    tasks: { ...dayState.tasks },
  };

  // Cascade: if trained changes away from 'yes', clear trainedWithFriend
  if (signalKey === "trained" && value !== "yes") {
    next.signals.trainedWithFriend = false;
  }

  return next;
}

/**
 * DEFAULT_DAY_STATE
 * The initial state for a new day — everything unchecked, not trained.
 * Used in DailyPulse's useState initializer.
 * When Dexie is wired, this becomes the default for a new log entry.
 */
export const DEFAULT_DAY_STATE = {
  signals: {
    trained: "no",
    trainedWithFriend: false,
    cronoSynced: false,
  },
  tasks: {
    eveningPulseComplete: false,
  },
};
