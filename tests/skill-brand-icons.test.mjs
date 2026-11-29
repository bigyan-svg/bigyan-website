import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getSkillBrandIcon,
  getSkillIconBadgeColor,
} from "../src/lib/skill-brand-icons.ts";

const aliases = [
  ["JS", "javascript"],
  ["JavaScript", "javascript"],
  ["TS", "typescript"],
  ["TypeScript", "typescript"],
  ["C++", "cplusplus"],
  ["Node.js", "nodedotjs"],
  ["NodeJS", "nodedotjs"],
  ["React.js", "react"],
  ["ReactJS", "react"],
  ["Java", "java"],
  ["VS Code", "vscode"],
  ["Visual Studio Code", "vscode"],
];

for (const [name, expectedSlug] of aliases) {
  test(`maps ${name} to the ${expectedSlug} brand icon`, () => {
    assert.equal(getSkillBrandIcon(name)?.slug, expectedSlug);
  });
}

test("returns no brand icon for an unsupported skill", () => {
  assert.equal(getSkillBrandIcon("Responsive UI development"), undefined);
});

test("uses a dark badge behind bright brand colors", () => {
  assert.equal(getSkillIconBadgeColor("F7DF1E"), "#0f172a");
});

test("uses a light badge behind dark brand colors", () => {
  assert.equal(getSkillIconBadgeColor("00599C"), "#ffffff");
});
