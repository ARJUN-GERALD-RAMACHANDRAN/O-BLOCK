"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const gameJs = fs.readFileSync(path.join(root, "js", "game.js"), "utf8");

test("the page loads the TypeScript game bundle, not GameMaker", () => {
    assert.match(html, /js\/game\.js/);
    assert.doesNotMatch(html, /html5game\/RetroBowl\.js/);
    assert.doesNotMatch(html, /GameMaker_Init/);
    assert.match(html, /O-BLOCK Football/);
    assert.match(html, /retrobowl\.html/);
});

test("the compiled game includes the arcade football boot path", () => {
    assert.match(gameJs, /O-BLOCK/);
    assert.match(gameJs, /Arcade Football/);
    assert.match(gameJs, /function boot/);
    assert.match(gameJs, /short_pass/);
    assert.doesNotMatch(gameJs, /GameMaker_Init/);
});

test("keyboard and Xbox mappings are present", () => {
    assert.match(gameJs, /KeyZ/);
    assert.match(gameJs, /Space/);
    assert.match(gameJs, /xbox\|elite/);
    assert.match(gameJs, /dumps a screen/);
    assert.match(gameJs, /xButtonAction/);
});
