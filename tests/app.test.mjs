import assert from "node:assert/strict";
import test from "node:test";
import { initHabitApp } from "../src/app.js";
import { loadHabits, saveHabits } from "../src/storage.js";

class Element {
  constructor(tagName) {
    this.tagName = tagName;
    this.children = [];
    this.attributes = {};
    this.listeners = {};
    this.value = "";
    this.disabled = false;
    this.text = "";
  }

  set textContent(value) {
    this.text = value;
    this.children = [];
  }

  get textContent() {
    return this.text + this.children.map((child) => child.textContent).join("");
  }

  append(...children) {
    this.children.push(...children);
  }

  replaceChildren(...children) {
    this.text = "";
    this.children = children;
  }

  setAttribute(name, value) {
    this.attributes[name] = value;
  }

  addEventListener(type, listener) {
    this.listeners[type] = listener;
  }

  querySelector(tagName) {
    for (const child of this.children) {
      if (child.tagName === tagName) return child;
      const found = child.querySelector(tagName);
      if (found) return found;
    }
    return null;
  }

  trigger(type) {
    let prevented = false;
    const result = this.listeners[type]?.({ preventDefault() { prevented = true; } });
    if (result && typeof result.then === "function") {
      return result.then(() => prevented);
    }
    return prevented;
  }
}

function memoryLocks() {
  const queues = new Map();
  return {
    request(name, options, callback) {
      assert.equal(options.mode, "exclusive");
      const previous = queues.get(name) ?? Promise.resolve();
      let release;
      const gate = new Promise((resolve) => { release = resolve; });
      const queued = previous.then(() => gate);
      queues.set(name, queued);
      return previous.then(callback).finally(() => {
        release();
        if (queues.get(name) === queued) queues.delete(name);
      });
    },
  };
}

function memoryStorage() {
  const values = new Map();
  return {
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, value); },
  };
}

function setup(storage = memoryStorage(), locks = memoryLocks()) {
  const elements = {
    habits: new Element("div"),
    "add-habit": new Element("form"),
    "habit-name": new Element("input"),
    status: new Element("p"),
  };
  const addButton = new Element("button");
  elements["add-habit"].append(elements["habit-name"], addButton);
  const listeners = {};
  const window = {
    navigator: locks ? { locks } : {},
    addEventListener(type, listener) { listeners[type] = listener; },
    emit(type, event) { listeners[type]?.(event); },
  };
  const document = {
    defaultView: window,
    getElementById(id) { return elements[id]; },
    createElement(tagName) { return new Element(tagName); },
  };
  initHabitApp(document, storage);
  return { ...elements, storage, addButton, window };
}

async function add(app, name) {
  app["habit-name"].value = name;
  assert.equal(await app["add-habit"].trigger("submit"), true);
}

function items(app) {
  return app.habits.children[0]?.children ?? [];
}

test("empty prompt, nonblank validation, add and reload", async () => {
  const app = setup();
  assert.match(app.habits.textContent, /add a habit/i);
  await add(app, "   ");
  assert.match(app.status.textContent, /nonblank/i);
  assert.equal(app.storage.getItem("atlas-habits-v1"), null);

  await add(app, "  Stretch  ");
  assert.equal(items(app)[0].children[0].textContent, "Stretch");
  assert.equal(app["habit-name"].value, "");
  assert.equal(app.status.textContent, "");
  const reloaded = setup(app.storage);
  assert.equal(items(reloaded)[0].children[0].textContent, "Stretch");
});

test("rename validates and persists; delete updates list and storage", async () => {
  const app = setup();
  await add(app, "Stretch");
  await add(app, "Walk");
  let rename = items(app)[0].children[1];
  rename.children[0].value = "  ";
  assert.equal(await rename.trigger("submit"), true);
  assert.match(app.status.textContent, /nonblank/i);
  assert.equal(items(app)[0].children[0].textContent, "Stretch");

  rename.children[0].value = "  Read  ";
  await rename.trigger("submit");
  assert.deepEqual(items(app).map((item) => item.children[0].textContent), ["Read", "Walk"]);
  await items(app)[1].children[2].trigger("click");
  assert.deepEqual(items(setup(app.storage)).map((item) => item.children[0].textContent), ["Read"]);
  await items(app)[0].children[2].trigger("click");
  assert.match(app.habits.textContent, /add a habit/i);
});

test("failed writes report an error and do not change saved or displayed habits", async () => {
  const app = setup();
  await add(app, "Stretch");
  const previous = app.storage.getItem("atlas-habits-v1");
  app.storage.setItem = () => { throw new Error("quota"); };

  await add(app, "Walk");
  assert.match(app.status.textContent, /could not.*save/i);
  assert.deepEqual(items(app).map((item) => item.children[0].textContent), ["Stretch"]);
  const rename = items(app)[0].children[1];
  rename.children[0].value = "Read";
  await rename.trigger("submit");
  assert.match(app.status.textContent, /could not.*save/i);
  assert.equal(items(app)[0].children[0].textContent, "Stretch");
  await items(app)[0].children[2].trigger("click");
  assert.match(app.status.textContent, /could not.*save/i);
  assert.equal(items(app)[0].children[0].textContent, "Stretch");
  assert.equal(app.storage.getItem("atlas-habits-v1"), previous);
});

test("unreadable storage disables editing without overwriting data", () => {
  let writes = 0;
  const app = setup({
    getItem() { return "invalid json"; },
    setItem() { writes++; },
  });
  assert.match(app.habits.textContent, /could not load/i);
  assert.equal(app["habit-name"].disabled, true);
  assert.equal(app.addButton.disabled, true);
  app["add-habit"].trigger("submit");
  assert.equal(writes, 0);
});

test("habit names are rendered as text and duplicate names remain distinct", async () => {
  const app = setup();
  await add(app, "<img src=x>");
  await add(app, "<img src=x>");
  assert.equal(items(app)[0].children[0].textContent, "<img src=x>");
  assert.equal(items(app)[0].children[0].children.length, 0);
  await items(app)[0].children[2].trigger("click");
  assert.equal(items(app).length, 1);
});

test("two tabs serialize adds from their latest saved lists and refresh on storage changes", async () => {
  const storage = memoryStorage();
  const locks = memoryLocks();
  const first = setup(storage, locks);
  const second = setup(storage, locks);

  const firstSave = add(first, "Tab A");
  const secondSave = add(second, "Tab B");
  await Promise.all([firstSave, secondSave]);

  assert.deepEqual(loadHabits(storage).map((habit) => habit.name).sort(), ["Tab A", "Tab B"]);
  second.window.emit("storage", { key: "atlas-habits-v1" });
  assert.deepEqual(items(second).map((item) => item.children[0].textContent).sort(), ["Tab A", "Tab B"]);
  first.window.emit("storage", { key: "atlas-habits-v1" });
  assert.deepEqual(items(first).map((item) => item.children[0].textContent).sort(), ["Tab A", "Tab B"]);
});

test("stale rename and delete targets conflict instead of restoring old data", async () => {
  const storage = memoryStorage();
  const locks = memoryLocks();
  const original = [{ id: "shared-habit", name: "Original" }];
  saveHabits(original, storage);
  const first = setup(storage, locks);
  const staleRenameTab = setup(storage, locks);

  await items(first)[0].children[2].trigger("click");
  const staleRename = items(staleRenameTab)[0].children[1];
  staleRename.children[0].value = "Renamed";
  await staleRename.trigger("submit");
  assert.match(staleRenameTab.status.textContent, /changed in another tab/i);
  assert.equal(items(staleRenameTab)[0].children[0].textContent, "Original");
  assert.deepEqual(loadHabits(storage), []);

  saveHabits(original, storage);
  const renameTab = setup(storage, locks);
  const staleDeleteTab = setup(storage, locks);
  const rename = items(renameTab)[0].children[1];
  rename.children[0].value = "Updated elsewhere";
  await rename.trigger("submit");
  await items(staleDeleteTab)[0].children[2].trigger("click");
  assert.match(staleDeleteTab.status.textContent, /changed in another tab/i);
  assert.equal(items(staleDeleteTab)[0].children[0].textContent, "Original");
  assert.deepEqual(loadHabits(storage), [{ id: "shared-habit", name: "Updated elsewhere" }]);
});

test("mutations fail closed with a clear error when Web Locks are unavailable", async () => {
  const app = setup(memoryStorage(), null);
  await add(app, "Not saved");
  assert.match(app.status.textContent, /Web Locks API/i);
  assert.deepEqual(items(app), []);
  assert.equal(app.storage.getItem("atlas-habits-v1"), null);
});

test("a write that cannot be read back is not shown as a successful mutation", async () => {
  const storage = memoryStorage();
  const app = setup(storage);
  storage.setItem = () => {};
  await add(app, "Unverified");
  assert.match(app.status.textContent, /could not safely save/i);
  assert.deepEqual(items(app), []);
});
