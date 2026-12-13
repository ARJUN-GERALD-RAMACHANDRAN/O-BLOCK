"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const {
    applyPlayResult,
    catchWindow,
    createCareer,
    finishGame,
    isTouchdown,
    kickoff,
    mulberry32,
    resolveUntilUserPlays,
    seasonComplete,
    SEASON_WEEKS,
    startUserGame,
    userHasPossession
} = require("../js/rules.cjs");

test("a 10-yard gain on first down resets the chains", () => {
    const after = applyPlayResult(kickoff("harbor", "mesa"), {
        kind: "gain",
        yards: 10,
        description: "first down"
    });
    assert.equal(after.down, 1);
    assert.equal(after.los, 35);
    assert.equal(after.distance, 10);
});

test("three incompletions turn the ball over on downs", () => {
    let game = kickoff("harbor", "mesa");
    game.down = 4;
    game.distance = 8;
    game = applyPlayResult(game, { kind: "incomplete", yards: 0, description: "incomp" });
    assert.equal(game.possession, "away");
    assert.equal(game.down, 1);
});

test("reaching the goal line is a touchdown and seven points", () => {
    assert.equal(isTouchdown(92, 10), true);
    let game = kickoff("harbor", "mesa");
    game.los = 92;
    game = applyPlayResult(game, { kind: "touchdown", yards: 8, description: "score" });
    assert.equal(game.homeScore, 7);
    assert.equal(game.possession, "away");
    assert.equal(game.los, 25);
});

test("bullet passes need tighter separation than lobs", () => {
    assert.equal(catchWindow(1.2, true, 90), true);
    assert.equal(catchWindow(1.2, false, 70), false);
    assert.equal(catchWindow(2.5, false, 70), true);
});

test("a career starts a user game with the user on offense", () => {
    const career = startUserGame(createCareer("cape", 42));
    assert.ok(career.game);
    assert.equal(career.game.homeTeamId, "cape");
    assert.equal(userHasPossession(career.game, "cape"), true);
});

test("CPU possessions run until the user has the ball or the game ends", () => {
    let game = kickoff("harbor", "mesa");
    game.possession = "away";
    game = resolveUntilUserPlays(game, "harbor", mulberry32(9));
    assert.ok(userHasPossession(game, "harbor") || game.waitingOn === "final");
});

test("finishing a game records a win or loss and advances the week", () => {
    let career = startUserGame(createCareer("harbor", 1));
    career.game.homeScore = 21;
    career.game.awayScore = 10;
    career.game.waitingOn = "final";
    career = finishGame(career);
    const user = career.teams.find((team) => team.team.id === "harbor");
    assert.equal(user.wins, 1);
    assert.equal(career.week, 1);
    assert.equal(career.game, null);
    assert.equal(seasonComplete(career), false);
    assert.ok(SEASON_WEEKS >= 7);
});
