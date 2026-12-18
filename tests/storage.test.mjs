import assert from "node:assert/strict";
import test from "node:test";
import { loadHabits, saveHabits } from "../src/storage.js";

function memoryStorage() {
  const values = new Map();
  return {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, value);
    },
  };
}

test("empty storage loads an empty list", () => {
  assert.deepEqual(loadHabits(memoryStorage()), []);
});

test("saved habits can be loaded again using the same storage", () => {
  const storage = memoryStorage();
  const habits = [{ id: "example-1", name: "Stretch" }];

  saveHabits(habits, storage);
  assert.deepEqual(loadHabits(storage), habits);
});

test("a failed write propagates and leaves the previous save intact", () => {
  const storage = memoryStorage();
  const original = [{ id: "example-1", name: "Stretch" }];
  const error = new Error("storage unavailable");
  saveHabits(original, storage);
  storage.setItem = () => {
    throw error;
  };

  assert.throws(
    () => saveHabits([{ id: "example-2", name: "Walk" }], storage),
    (thrown) => thrown === error,
  );
  assert.deepEqual(loadHabits(storage), original);
});

test("read failures propagate", () => {
  const error = new Error("storage unavailable");
  assert.throws(
    () => loadHabits({ getItem() { throw error; } }),
    (thrown) => thrown === error,
  );
});

test("invalid saved data is rejected instead of treated as empty", () => {
  for (const value of ["not json", "{}", '[{"id":1,"name":"Stretch"}]']) {
    assert.throws(() => loadHabits({ getItem: () => value }));
  }
});

test("invalid data is rejected before writing", () => {
  let written = false;
  assert.throws(
    () => saveHabits([{ name: "Stretch" }], { setItem() { written = true; } }),
    TypeError,
  );
  assert.equal(written, false);
});
