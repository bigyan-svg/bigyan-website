import assert from "node:assert/strict";
import { test } from "node:test";
import {
  consumePublicSamePageReloadMarker,
  createPublicSamePageReloadMarker,
  isSamePublicPage,
  normalizePublicPathname,
} from "../src/lib/public-navigation.ts";
import {
  HOMEPAGE_AVAILABILITY_TEXT,
  HOMEPAGE_PRIMARY_TEXT,
  HOMEPAGE_SUBTITLE_TEXT,
} from "../src/lib/homepage-typewriter.ts";

test("public navigation normalizes trailing slashes", () => {
  assert.equal(normalizePublicPathname("/projects/"), "/projects");
  assert.equal(normalizePublicPathname("/"), "/");
  assert.equal(normalizePublicPathname("/"), "/");
});

test("public navigation recognizes same-page destinations", () => {
  assert.equal(isSamePublicPage("/", "/"), true);
  assert.equal(isSamePublicPage("/projects/", "/projects"), true);
  assert.equal(isSamePublicPage("/blog", "/blog/"), true);
  assert.equal(isSamePublicPage("/", "/#about"), false);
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

test("homepage typewriter uses the exact required text", () => {
  assert.equal(HOMEPAGE_PRIMARY_TEXT, "Hi, I'm Bigyan Sanjyal");
  assert.equal(
    HOMEPAGE_SUBTITLE_TEXT,
    "Computer Engineering Student & Internship Candidate"
  );
  assert.equal(
    HOMEPAGE_AVAILABILITY_TEXT,
    "Available for internship opportunities"
  );
});
