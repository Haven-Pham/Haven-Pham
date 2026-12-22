const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const { SCENES, MAP, ART } = require("../scripts/build-scenes.js");
const ROOT = path.join(__dirname, "..");

test("every scene uses known drawings and has a built file", () => {
  for (const [repo, { stages }] of Object.entries(SCENES)) {
    assert.strictEqual(stages.length, 3, repo);
    for (const [art] of stages) assert.ok(ART[art], `${repo}: ${art}`);
    const svg = fs.readFileSync(path.join(ROOT, "assets", "scenes", `${repo}.svg`), "utf8");
    assert.ok(!/NaN|undefined/.test(svg), repo);
    assert.ok(svg.includes("prefers-reduced-motion"), repo);
  }
});

test("profile README links every tile to its repository", () => {
  const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
  for (const repo of MAP) {
    assert.ok(readme.includes(`<a href="https://github.com/Haven-Pham/${repo}"><img src="assets/scenes/tile-${repo}.svg"`), repo);
    assert.ok(fs.existsSync(path.join(ROOT, "assets", "scenes", `tile-${repo}.svg`)), repo);
  }
});
