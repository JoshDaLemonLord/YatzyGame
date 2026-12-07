const test = require("node:test");
const assert = require("node:assert/strict");
const { createStorageAdapter } = require("../storage.js");

test("keeps the game usable when browser storage is blocked", () => {
  let warnings = 0;
  const storage = createStorageAdapter(() => {
    throw new Error("Storage access denied");
  }, () => warnings++);

  storage.set("game", "saved");
  assert.equal(storage.get("game"), "saved");
  storage.remove("game");
  assert.equal(storage.get("game"), null);
  assert.equal(warnings, 4);
});

test("retains in-session fallback until data is persisted successfully", () => {
  let blocked = true;
  const values = new Map();
  const adapter = createStorageAdapter(() => {
    if (blocked) throw new Error("Storage access denied");
    return {
      getItem: key => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
      removeItem: key => values.delete(key)
    };
  }, () => {});

  adapter.set("game", "session copy");
  blocked = false;
  assert.equal(adapter.get("game"), "session copy");
  adapter.set("game", "persistent copy");
  assert.equal(adapter.get("game"), "persistent copy");
});
