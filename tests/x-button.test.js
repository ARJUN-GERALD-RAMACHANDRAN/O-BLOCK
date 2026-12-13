"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { xButtonAction } = require("../js/controls.cjs");
const { createCareer } = require("../js/rules.cjs");
const { createLivePlay, snapPlay, throwScreenPass } = require("../js/play.cjs");

test("Xbox X dives on a run and after a catch", () => {
    assert.equal(xButtonAction({ call: "run", receiverMode: false, carrierRole: "rb" }), "dive");
    assert.equal(xButtonAction({ call: "run", receiverMode: false, carrierRole: "qb" }), "dive");
    assert.equal(xButtonAction({ call: "short_pass", receiverMode: false, carrierRole: "wr" }), "dive");
    assert.equal(xButtonAction({ call: "short_pass", receiverMode: true, carrierRole: "rb" }), "dive");
});

test("Xbox X dumps a screen while the quarterback still has the ball", () => {
    assert.equal(xButtonAction({ call: "screen", receiverMode: false, carrierRole: "qb" }), "screen");
    assert.equal(xButtonAction({ call: "short_pass", receiverMode: false, carrierRole: "qb" }), "screen");
    assert.equal(xButtonAction({ call: "deep_pass", receiverMode: false, carrierRole: "qb" }), "screen");
});

test("View / receiver mode keeps X as the top receiver on a pass", () => {
    assert.equal(xButtonAction({ call: "short_pass", receiverMode: true, carrierRole: "qb" }), "receiver");
    assert.equal(xButtonAction({ call: "run", receiverMode: true, carrierRole: "qb" }), "dive");
});

test("a screen dump from X puts the ball in the air to the running back", () => {
    const career = createCareer("harbor", 7);
    const offense = career.teams.find((team) => team.team.id === "harbor");
    const defense = career.teams.find((team) => team.team.id === "mesa");
    const live = createLivePlay("short_pass", offense, defense, 25, 1);
    snapPlay(live);
    const back = live.players.find((player) => player.role === "rb");
    assert.ok(back);
    assert.equal(throwScreenPass(live), true);
    assert.equal(live.ball.inAir, true);
    assert.equal(live.ball.targetId, back.id);
    assert.equal(live.ball.carrierId, null);
});
