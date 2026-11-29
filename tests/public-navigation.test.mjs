import assert from "node:assert/strict";
import { test } from "node:test";
import {
  consumePublicSamePageReloadMarker,
  createPublicSamePageReloadMarker,
  isSamePublicPage,
  normalizePublicPathname,
} from "../src/lib/public-navigation.ts";

test("public navigation normalizes trailing slashes", () => {
  assert.equal(normalizePublicPathname("/projects/"), "/projects");
  assert.equal(normalizePublicPathname("/"), "/");
  assert.equal(normalizePublicPathname("/"), "/");
});

test("public navigation recognizes same-page destinations", () => {
  assert.equal(isSamePublicPage("/", "/"), true);
  assert.equal(isSamePublicPage("/projects/", "/projects"), true);
  assert.equal(isSamePublicPage("/blog", "/blog/"), true);
  assert.equal(isSamePublicPage("/", "/#about"), true);
});

test("public navigation preserves different-page destinations", () => {
  assert.equal(isSamePublicPage("/projects", "/skills"), false);
  assert.equal(isSamePublicPage("/education", "/"), false);
  assert.equal(isSamePublicPage("/blog", "/projects/"), false);
});

test("same-page reload marker is consumed only before expiry", () => {
  const marker = createPublicSamePageReloadMarker(1_000, 10_000);
  assert.equal(consumePublicSamePageReloadMarker(marker, 10_999), true);
  assert.equal(consumePublicSamePageReloadMarker(marker, 11_000), false);
  assert.equal(consumePublicSamePageReloadMarker("malformed", 1_000), false);
  assert.equal(consumePublicSamePageReloadMarker(null, 1_000), false);
});
