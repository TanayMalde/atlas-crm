import { loadHabits, saveHabits, STORAGE_KEY } from "./storage.js";

const MUTATION_LOCK = "atlas-habits-v1-mutations";

export function initHabitApp(document, storage) {
  const container = document.getElementById("habits");
  const form = document.getElementById("add-habit");
  const nameInput = document.getElementById("habit-name");
  const status = document.getElementById("status");
  const locks = document.defaultView
    ? document.defaultView.navigator?.locks
    : globalThis.navigator?.locks;
  let habits;
  let nextId = 0;

  function render() {
    container.replaceChildren();

    if (habits.length === 0) {
      container.textContent = "No habits yet. Add a habit above.";
      return;
    }

    const list = document.createElement("ul");
    for (const habit of habits) {
      const item = document.createElement("li");
      const name = document.createElement("span");
      name.textContent = habit.name;

      const renameForm = document.createElement("form");
      const renameInput = document.createElement("input");
      renameInput.value = habit.name;
      renameInput.setAttribute("aria-label", `Rename ${habit.name}`);
      const renameButton = document.createElement("button");
      renameButton.type = "submit";
      renameButton.textContent = "Save name";
      renameForm.append(renameInput, renameButton);
      renameForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const newName = renameInput.value.trim();
        if (!newName) {
          status.textContent = "Enter a nonblank habit name.";
          return;
        }
        return mutate((latest) => {
          if (!latest.some((entry) => entry.id === habit.id && entry.name === habit.name)) {
            return null;
          }
          return latest.map((entry) =>
            entry.id === habit.id ? { ...entry, name: newName } : entry,
          );
        });
      });

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.textContent = "Delete";
      deleteButton.setAttribute("aria-label", `Delete ${habit.name}`);
      deleteButton.addEventListener("click", () => {
        return mutate((latest) => {
          if (!latest.some((entry) => entry.id === habit.id && entry.name === habit.name)) {
            return null;
          }
          return latest.filter((entry) => entry.id !== habit.id);
        });
      });

      item.append(name, renameForm, deleteButton);
      list.append(item);
    }
    container.append(list);
  }

  async function mutate(makeUpdated) {
    if (!locks || typeof locks.request !== "function") {
      status.textContent =
        "Safe cross-tab editing is unavailable because this browser does not support the Web Locks API. No changes were saved.";
      return false;
    }

    let result;
    try {
      await locks.request(MUTATION_LOCK, { mode: "exclusive" }, async () => {
        const latest = loadHabits(storage);
        const updated = makeUpdated(latest);
        if (updated === null) {
          result = { conflict: true };
          return;
        }

        saveHabits(updated, storage);
        const verified = loadHabits(storage);
        if (JSON.stringify(verified) !== JSON.stringify(updated)) {
          throw new Error("Saved habits did not match the requested update");
        }
        result = { habits: verified };
      });
    } catch {
      status.textContent =
        "Could not safely save habits to this browser's storage. The displayed list was not changed.";
      return false;
    }

    if (!result || result.conflict) {
      status.textContent =
        "This habit changed in another tab. Reload this page before trying again.";
      return false;
    }

    habits = result.habits;
    status.textContent = "";
    render();
    return true;
  }

  try {
    habits = loadHabits(storage);
    render();
  } catch {
    container.textContent = "Could not load habits from this browser's storage. Editing is unavailable.";
    nameInput.disabled = true;
    form.querySelector("button").disabled = true;
    return;
  }

  document.defaultView?.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    try {
      habits = loadHabits(storage);
      status.textContent = "";
      render();
    } catch {
      status.textContent = "Could not refresh habits from this browser's storage.";
    }
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = nameInput.value.trim();
    if (!name) {
      status.textContent = "Enter a nonblank habit name.";
      return;
    }
    return mutate((latest) => {
      let id;
      do {
        id = `habit-${Date.now()}-${nextId++}`;
      } while (latest.some((habit) => habit.id === id));
      return [...latest, { id, name }];
    }).then((saved) => {
      if (saved) nameInput.value = "";
    });
  });
}

if (typeof document !== "undefined") {
  initHabitApp(document);
}
