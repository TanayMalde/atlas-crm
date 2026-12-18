export const STORAGE_KEY = "atlas-habits-v1";

function validateHabits(habits) {
  if (
    !Array.isArray(habits) ||
    !habits.every(
      (habit) =>
        habit !== null &&
        typeof habit === "object" &&
        !Array.isArray(habit) &&
        typeof habit.id === "string" &&
        typeof habit.name === "string",
    )
  ) {
    throw new TypeError("Invalid saved habits");
  }
}

export function loadHabits(storage = globalThis.localStorage) {
  const saved = storage.getItem(STORAGE_KEY);
  if (saved === null) return [];

  const habits = JSON.parse(saved);
  validateHabits(habits);
  return habits;
}

export function saveHabits(habits, storage = globalThis.localStorage) {
  validateHabits(habits);
  storage.setItem(STORAGE_KEY, JSON.stringify(habits));
}
