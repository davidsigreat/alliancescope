import assert from "node:assert/strict";
import { test } from "node:test";
import { callerOf, RateLimit } from "./limit.ts";

test("a caller over the limit waits for the next window, and others aren't affected", () => {
  const limit = new RateLimit(2, 60_000);
  assert.deepEqual([limit.take("a", 0), limit.take("a", 1000), limit.take("a", 15_000)], [0, 0, 45]);
  assert.equal(limit.take("b", 15_000), 0);
  assert.equal(limit.take("a", 60_000), 0);
});

test("a caller is its address, or its network for IPv6", () => {
  const of = (h: Record<string, string>) => callerOf(new Headers(h));
  assert.equal(of({ "x-real-ip": "203.0.113.7" }), "203.0.113.7");
  assert.equal(of({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }), "203.0.113.7");
  assert.equal(of({ "x-real-ip": "2001:db8:1:2:aaaa::1" }), of({ "x-real-ip": "2001:0db8:0001:0002:bbbb:1:2:3" }));
  assert.notEqual(of({ "x-real-ip": "2001:db8:1:2::1" }), of({ "x-real-ip": "2001:db8:1:3::1" }));
  assert.equal(of({ "x-real-ip": "2001:db8::1" }), "2001:db8:0:0");
  assert.equal(of({}), null);
});
