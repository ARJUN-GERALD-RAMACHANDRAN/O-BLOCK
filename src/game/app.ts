import { GameAudio } from "./audio";
import { applyDeadzone, BUTTON, InputManager, type PadSnapshot } from "./input";
import { teamById } from "./league";
import { mulberry32 } from "./rng";
import {
    applyPlayResult,
    createCareer,
    finishGame,
    PLAY_CALLS,
    resolveUntilUserPlays,
    seasonComplete,
    simulateRemainingCpuGames,
    startUserGame
} from "./rules";
import { xButtonAction } from "./controls";
import { createLivePlay, receiverForButton, snapPlay, stepPlay, throwPass, throwScreenPass } from "./play";
import { renderFrame, resizeCanvas } from "./render";
import { clearCareer, loadCareer, saveCareer } from "./save";
import type { Career, LivePlay, PlayCall } from "./types";
import { bindHud, registerOffline, renderHud, wireFullscreen } from "./hud";

type Screen = "title" | "team" | "hub" | "game" | "final" | "season";

const callAtSafe = (index: number): PlayCall => PLAY_CALLS[index]?.id || "short_pass";

export function boot(canvas: HTMLCanvasElement): void {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas is unavailable");

    const input = new InputManager();
    const audio = new GameAudio();
    const hud = bindHud();
    wireFullscreen(hud.fullscreen);
    registerOffline(hud);
    hud.audio.addEventListener("click", () => { void audio.resume(); });
    hud.sensitivity.addEventListener("input", () => {
        input.sensitivity = Number(hud.sensitivity.value);
        hud.sensitivityValue.textContent = input.sensitivity.toFixed(1);
        (hud.sensitivityValue as HTMLOutputElement).value = input.sensitivity.toFixed(1);
    });
    window.addEventListener("pointerdown", (event) => {
        if (event.isTrusted) void audio.resume();
    }, true);

    let career: Career = loadCareer() || createCareer("harbor");
    let screen: Screen = loadCareer() ? "title" : "title";
    let selectedTeam = Math.max(0, career.teams.findIndex((team) => team.team.id === career.userTeamId));
    let selectedCall = 0;
    let live: LivePlay | null = null;
    let receiverMode = false;
    let activeReceiver: "X" | "Y" | "B" | "RB" | null = null;
    let last = performance.now();
    let prev: boolean[] = [];

    resizeCanvas(canvas);
    window.addEventListener("resize", () => resizeCanvas(canvas));

    const just = (snap: PadSnapshot, index: number) => snap.pressed[index] && !prev[index];

    const loop = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const playable = input.snapshot();
        if (playable.pressed[BUTTON.A]) void audio.resume();
        handleInput(playable, dt);
        renderFrame(ctx, career, screen, live, selectedCall, selectedTeam, hintFor());
        renderHud(hud, playable, !audio.suspended, receiverMode);
        prev = playable.pressed.slice();
        requestAnimationFrame(loop);
    };

    function hintFor(): string {
        if (screen === "game" && live?.phase === "live") {
            return live.call === "run"
                ? "WASD / stick to run. X / Z dives. Get to the gold line."
                : "X / Z dumps a screen. View then hold a receiver. E / RT for a bullet.";
        }
        if (screen === "game") return PLAY_CALLS[selectedCall]?.hint || "";
        return "";
    }

    function handleInput(snap: PadSnapshot, dt: number): void {
        if (just(snap, BUTTON.VIEW)) receiverMode = !receiverMode;

        if (screen === "title" && just(snap, BUTTON.A)) {
            screen = loadCareer() ? "hub" : "team";
            audio.play("select");
            return;
        }
        if (screen === "team") {
            if (just(snap, BUTTON.RIGHT)) selectedTeam = (selectedTeam + 1) % career.teams.length;
            if (just(snap, BUTTON.LEFT)) selectedTeam = (selectedTeam + career.teams.length - 1) % career.teams.length;
            if (just(snap, BUTTON.DOWN)) selectedTeam = (selectedTeam + 4) % career.teams.length;
            if (just(snap, BUTTON.UP)) selectedTeam = (selectedTeam + career.teams.length - 4) % career.teams.length;
            if (just(snap, BUTTON.A)) {
                const team = career.teams[selectedTeam];
                if (team) {
                    career = createCareer(team.team.id);
                    saveCareer(career);
                    screen = "hub";
                    audio.play("select");
                }
            }
            return;
        }
        if (screen === "hub") {
            if (just(snap, BUTTON.B)) {
                clearCareer();
                career = createCareer(career.userTeamId);
                screen = "team";
                return;
            }
            if (just(snap, BUTTON.A)) {
                if (seasonComplete(career)) {
                    screen = "season";
                    return;
                }
                career = startUserGame(career);
                live = null;
                selectedCall = 0;
                screen = "game";
                audio.play("select");
                saveCareer(career);
            }
            return;
        }
        if (screen === "final" && just(snap, BUTTON.A)) {
            career = simulateRemainingCpuGames(finishGame(career));
            saveCareer(career);
            screen = seasonComplete(career) ? "season" : "hub";
            return;
        }
        if (screen === "season" && just(snap, BUTTON.A)) {
            clearCareer();
            screen = "team";
            career = createCareer(career.userTeamId);
            return;
        }
        if (screen === "game" && career.game) {
            if (career.game.waitingOn === "final") {
                screen = "final";
                audio.play("score");
                return;
            }
            if (!live || live.phase === "pre_snap") {
                if (just(snap, BUTTON.LEFT)) selectedCall = (selectedCall + 3) % 4;
                if (just(snap, BUTTON.RIGHT)) selectedCall = (selectedCall + 1) % 4;
                if (just(snap, BUTTON.A)) {
                    const offense = career.game.possession === "home"
                        ? teamById(career.teams, career.game.homeTeamId)
                        : teamById(career.teams, career.game.awayTeamId);
                    const defense = career.game.possession === "home"
                        ? teamById(career.teams, career.game.awayTeamId)
                        : teamById(career.teams, career.game.homeTeamId);
                    const dir: 1 | -1 = 1;
                    live = createLivePlay(callAtSafe(selectedCall), offense, defense, career.game.los, dir);
                    snapPlay(live);
                    audio.play("snap");
                }
                return;
            }
            const play = live;
            const stick = applyDeadzone(snap.axes[0] || 0, snap.axes[1] || 0, 0.15);
            const move = {
                x: stick.x * snap.sensitivity,
                y: stick.y * snap.sensitivity
            };
            const carrier = play.players.find((player) => player.id === play.ball.carrierId);
            const xAction = xButtonAction({
                call: play.call,
                receiverMode,
                carrierRole: carrier ? carrier.role : null
            });
            if (play.call !== "run" && play.phase === "live") {
                const held: Array<"X" | "Y" | "B" | "RB"> = [];
                if (xAction === "receiver" && snap.pressed[BUTTON.X]) held.push("X");
                if (snap.pressed[BUTTON.Y]) held.push("Y");
                if (snap.pressed[BUTTON.B]) held.push("B");
                if (snap.pressed[BUTTON.RB]) held.push("RB");
                if (held.length && !activeReceiver) activeReceiver = held[0] as "X" | "Y" | "B" | "RB";
                if (activeReceiver && !held.includes(activeReceiver)) {
                    const target = receiverForButton(play, activeReceiver);
                    if (target) {
                        throwPass(play, target, snap.pressed[BUTTON.RT] || false);
                        audio.play("throw");
                    }
                    activeReceiver = null;
                } else if (activeReceiver && snap.pressed[BUTTON.RT] && play.ball.carrierId) {
                    const target = receiverForButton(play, activeReceiver);
                    if (target) {
                        throwPass(play, target, true);
                        audio.play("throw");
                    }
                } else if ((just(snap, BUTTON.X) && xAction === "screen") || snap.pressed[BUTTON.LT]) {
                    if (throwScreenPass(play)) audio.play("throw");
                }
            }
            const result = stepPlay(play, dt, move, xAction === "dive" && snap.pressed[BUTTON.X], snap.pressed[BUTTON.R3]);
            if (result && play.whistleAt > 0.55) {
                audio.play(result.kind === "touchdown" ? "score" : result.kind === "incomplete" ? "whistle" : "tackle");
                const afterPlay = applyPlayResult(career.game, result);
                const rng = mulberry32(career.seed + afterPlay.clock * 13 + afterPlay.down * 7);
                career = {
                    ...career,
                    game: resolveUntilUserPlays(afterPlay, career.userTeamId, rng),
                    lastResult: result.description
                };
                live = null;
                activeReceiver = null;
                saveCareer(career);
                if (career.game?.waitingOn === "final") screen = "final";
            }
        }
    }

    requestAnimationFrame(loop);
}
