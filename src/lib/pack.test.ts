import assert from "node:assert/strict";
import { test } from "node:test";
import { pack, packText, unpack, unpackText } from "./pack.ts";

test("gives back what was packed", () => {
  const value = { name: "Équipe 🤖", list: [1, 2.5, null, "a"], nested: { ok: true, none: null }, 254: [] };
  assert.deepEqual(unpack(pack(value)), value);
  assert.equal(unpack(pack(null)), null);
  assert.equal(unpackText(pack(value)), JSON.stringify(value));
  assert.equal(unpackText(packText("")), "");
});

test("makes a large list much smaller", () => {
  const list = Array.from({ length: 500 }, (_, i) => ({ key: `2026hiho_qm${i}`, red: [i, i + 1, i + 2], score: (i * 7919) % 300 }));
  assert.ok(pack(list).length < JSON.stringify(list).length / 3);
});
