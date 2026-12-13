import { clockLabel, describeDown, FIELD_LENGTH } from "./rules";
import type { Career, DownState, FieldPlayer, LivePlay, TeamRecord } from "./types";
import { PLAY_CALLS } from "./rules";
import type { PlayCall } from "./types";

const VIEW_W = 1280;
const VIEW_H = 720;

export function resizeCanvas(canvas: HTMLCanvasElement): void {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = VIEW_W * ratio;
    canvas.height = VIEW_H * ratio;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    const ctx = canvas.getContext("2d");
    if (ctx) ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function yardsToX(play: LivePlay, yards: number, cameraX: number): number {
    const shown = 46;
    return ((yards - cameraX) / shown) * VIEW_W;
}

function yToCanvas(y: number): number {
    return 90 + (y / 53.3) * 520;
}

export function renderFrame(
    ctx: CanvasRenderingContext2D,
    career: Career,
    screen: string,
    live: LivePlay | null,
    selectedCall: number,
    selectedTeam: number,
    hint: string
): void {
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = "#071018";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    if (screen === "title") drawTitle(ctx, career);
    else if (screen === "team") drawTeamSelect(ctx, career, selectedTeam);
    else if (screen === "hub") drawHub(ctx, career);
    else if (screen === "game" && career.game) drawGame(ctx, career, career.game, live, selectedCall, hint);
    else if (screen === "final" && career.game) drawFinal(ctx, career);
    else if (screen === "season") drawSeason(ctx, career);
}

function drawTitle(ctx: CanvasRenderingContext2D, career: Career): void {
    paintBackdrop(ctx);
    ctx.fillStyle = "#f4c542";
    ctx.font = "700 72px Trebuchet MS, sans-serif";
    ctx.fillText("O-BLOCK", 80, 220);
    ctx.fillStyle = "#e8eef4";
    ctx.font = "32px Trebuchet MS, sans-serif";
    ctx.fillText("Arcade Football", 84, 270);
    ctx.font = "20px Trebuchet MS, sans-serif";
    ctx.fillStyle = "#9db0c0";
    ctx.fillText("A new TypeScript game. Not a GameMaker port.", 84, 312);
    ctx.fillStyle = "#fff";
    ctx.font = "22px Trebuchet MS, sans-serif";
    ctx.fillText("A / Space  Play", 84, 420);
    ctx.fillText("D-pad / arrows  choose   ·   Keyboard or gamepad", 84, 460);
    ctx.fillStyle = "#9db0c0";
    ctx.font = "18px Trebuchet MS, sans-serif";
    ctx.fillText("Classic Retro Bowl with the Xbox bridge: retrobowl.html", 84, 510);
}

function drawTeamSelect(ctx: CanvasRenderingContext2D, career: Career, selected: number): void {
    paintBackdrop(ctx);
    ctx.fillStyle = "#fff";
    ctx.font = "700 36px Trebuchet MS, sans-serif";
    ctx.fillText("Choose your club", 80, 90);
    career.teams.forEach((team, index) => {
        const x = 80 + (index % 4) * 290;
        const y = 140 + Math.floor(index / 4) * 210;
        ctx.fillStyle = team.team.primary;
        roundRect(ctx, x, y, 260, 180, 16);
        ctx.fill();
        if (index === selected) {
            ctx.strokeStyle = "#f4c542";
            ctx.lineWidth = 4;
            ctx.stroke();
        }
        ctx.fillStyle = team.team.secondary;
        ctx.font = "700 28px Trebuchet MS, sans-serif";
        ctx.fillText(team.team.abbr, x + 22, y + 56);
        ctx.fillStyle = "#fff";
        ctx.font = "20px Trebuchet MS, sans-serif";
        ctx.fillText(team.team.city, x + 22, y + 96);
        ctx.fillText(team.team.name, x + 22, y + 126);
    });
    ctx.fillStyle = "#c5d0da";
    ctx.font = "18px Trebuchet MS, sans-serif";
    ctx.fillText("A to lock in this team", 80, 680);
}

function drawHub(ctx: CanvasRenderingContext2D, career: Career): void {
    paintBackdrop(ctx);
    const user = career.teams.find((team) => team.team.id === career.userTeamId);
    if (!user) return;
    ctx.fillStyle = user.team.secondary;
    ctx.font = "700 40px Trebuchet MS, sans-serif";
    ctx.fillText(`${user.team.city} ${user.team.name}`, 80, 90);
    ctx.fillStyle = "#fff";
    ctx.font = "24px Trebuchet MS, sans-serif";
    ctx.fillText(`Record ${user.wins}-${user.losses}   Week ${career.week + 1}`, 80, 136);
    ctx.fillStyle = "#9db0c0";
    ctx.font = "20px Trebuchet MS, sans-serif";
    ctx.fillText(career.lastResult, 80, 176);

    ctx.fillStyle = "rgba(15,22,28,0.82)";
    roundRect(ctx, 80, 220, 700, 380, 18);
    ctx.fill();
    ctx.fillStyle = "#f4c542";
    ctx.font = "700 22px Trebuchet MS, sans-serif";
    ctx.fillText("Standings", 110, 260);
    const ranked = [...career.teams].sort((a, b) => b.wins - a.wins || (b.pointsFor - b.pointsAgainst) - (a.pointsFor - a.pointsAgainst));
    ranked.forEach((team, index) => {
        ctx.fillStyle = team.team.id === career.userTeamId ? "#f4c542" : "#e8eef4";
        ctx.font = "18px Trebuchet MS, sans-serif";
        ctx.fillText(
            `${index + 1}. ${team.team.abbr}  ${team.wins}-${team.losses}   ${team.pointsFor}-${team.pointsAgainst}`,
            110,
            300 + index * 34
        );
    });

    ctx.fillStyle = "#fff";
    ctx.font = "22px Trebuchet MS, sans-serif";
    ctx.fillText("A  Play this week     B  New career", 80, 640);
    ctx.fillStyle = "#9db0c0";
    ctx.font = "18px Trebuchet MS, sans-serif";
    ctx.fillText("Classic Retro Bowl: use the Classic Retro Bowl link", 80, 676);
}

function drawFinal(ctx: CanvasRenderingContext2D, career: Career): void {
    const game = career.game;
    if (!game) return;
    paintBackdrop(ctx);
    ctx.fillStyle = "#f4c542";
    ctx.font = "700 48px Trebuchet MS, sans-serif";
    ctx.fillText("Final", 80, 180);
    ctx.fillStyle = "#fff";
    ctx.font = "36px Trebuchet MS, sans-serif";
    ctx.fillText(`${scoreboardName(career, game.homeTeamId)}  ${game.homeScore}`, 80, 280);
    ctx.fillText(`${scoreboardName(career, game.awayTeamId)}  ${game.awayScore}`, 80, 340);
    ctx.font = "22px Trebuchet MS, sans-serif";
    ctx.fillText("A  Return to hub", 80, 460);
}

function drawSeason(ctx: CanvasRenderingContext2D, career: Career): void {
    paintBackdrop(ctx);
    ctx.fillStyle = "#f4c542";
    ctx.font = "700 48px Trebuchet MS, sans-serif";
    ctx.fillText("Season complete", 80, 180);
    const user = career.teams.find((team) => team.team.id === career.userTeamId);
    ctx.fillStyle = "#fff";
    ctx.font = "28px Trebuchet MS, sans-serif";
    if (user) ctx.fillText(`${user.team.name} finished ${user.wins}-${user.losses}`, 80, 260);
    ctx.font = "22px Trebuchet MS, sans-serif";
    ctx.fillText("A  Start a new career", 80, 360);
}

function drawGame(
    ctx: CanvasRenderingContext2D,
    career: Career,
    game: DownState,
    live: LivePlay | null,
    selectedCall: number,
    hint: string
): void {
    const camera = live ? live.ball.x - 18 : game.los - 18;
    drawField(ctx, live, camera, game, career);
    drawScorebar(ctx, career, game);
    if (!live || live.phase === "pre_snap") drawPlayCall(ctx, selectedCall);
    if (live && live.phase !== "pre_snap") drawPlayers(ctx, live, camera);
    if (hint) {
        ctx.fillStyle = "rgba(7,16,24,0.82)";
        roundRect(ctx, 40, 640, 1200, 52, 12);
        ctx.fill();
        ctx.fillStyle = "#e8eef4";
        ctx.font = "18px Trebuchet MS, sans-serif";
        ctx.fillText(hint, 58, 672);
    }
}

function drawField(
    ctx: CanvasRenderingContext2D,
    live: LivePlay | null,
    camera: number,
    game: DownState,
    career: Career
): void {
    const home = career.teams.find((team) => team.team.id === game.homeTeamId);
    const away = career.teams.find((team) => team.team.id === game.awayTeamId);
    ctx.fillStyle = "#147a3a";
    ctx.fillRect(0, 70, VIEW_W, 560);
    for (let yard = Math.floor(camera / 5) * 5; yard < camera + 50; yard += 5) {
        const x = ((yard - camera) / 46) * VIEW_W;
        const major = yard % 10 === 0;
        ctx.fillStyle = yard % 10 === 0 ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.08)";
        ctx.fillRect(x, 70, major ? 3 : 1, 560);
        if (yard > 0 && yard < FIELD_LENGTH && yard % 10 === 0) {
            ctx.fillStyle = "rgba(255,255,255,0.85)";
            ctx.font = "700 28px Trebuchet MS, sans-serif";
            const label = String(yard <= 50 ? yard : 100 - yard);
            ctx.fillText(label, x + 8, 130);
            ctx.fillText(label, x + 8, 600);
        }
    }
    const endHome = ((0 - camera) / 46) * VIEW_W;
    const endAway = ((FIELD_LENGTH - camera) / 46) * VIEW_W;
    ctx.fillStyle = home?.team.endzone || "#0d2d54";
    ctx.fillRect(endHome - 200, 70, 200, 560);
    ctx.fillStyle = away?.team.endzone || "#6d1515";
    ctx.fillRect(endAway, 70, 200, 560);
    const losX = ((game.los - camera) / 46) * VIEW_W;
    ctx.fillStyle = "#f4c542";
    ctx.fillRect(losX, 70, 4, 560);
    ctx.fillStyle = "#7ec8ff";
    ctx.fillRect(((game.firstDownLine - camera) / 46) * VIEW_W, 70, 3, 560);
    if (live) {
        ctx.fillStyle = "#6d3b1e";
        const bx = yardsToX(live, live.ball.x, camera);
        const by = yToCanvas(live.ball.y) - live.ball.z * 6;
        ctx.beginPath();
        ctx.ellipse(bx, by, 7, 5, 0.4, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawPlayers(ctx: CanvasRenderingContext2D, live: LivePlay, camera: number): void {
    for (const player of live.players) {
        const x = yardsToX(live, player.x, camera);
        const y = yToCanvas(player.y);
        ctx.fillStyle = player.side === "offense" ? "#e8eef4" : "#c45c4a";
        ctx.beginPath();
        ctx.arc(x, y, player.role === "qb" ? 14 : 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#111";
        ctx.font = "700 11px Trebuchet MS, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(labelFor(player), x, y + 4);
        ctx.textAlign = "left";
        if (live.ball.carrierId === player.id) {
            ctx.strokeStyle = "#f4c542";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(x, y, 18, 0, Math.PI * 2);
            ctx.stroke();
        }
    }
}

function labelFor(player: FieldPlayer): string {
    if (player.role === "qb") return "QB";
    if (player.role === "rb") return "RB";
    if (player.role === "te") return "TE";
    if (player.role === "wr") return player.y < 18 ? "X" : player.y > 35 ? "Y" : "B";
    if (player.role === "s") return "S";
    return player.side === "defense" ? "D" : "O";
}

function drawScorebar(ctx: CanvasRenderingContext2D, career: Career, game: DownState): void {
    ctx.fillStyle = "rgba(7,16,24,0.92)";
    ctx.fillRect(0, 0, VIEW_W, 70);
    ctx.fillStyle = "#fff";
    ctx.font = "700 22px Trebuchet MS, sans-serif";
    ctx.fillText(`${scoreboardName(career, game.homeTeamId)}  ${game.homeScore}`, 24, 32);
    ctx.fillText(`${scoreboardName(career, game.awayTeamId)}  ${game.awayScore}`, 24, 58);
    ctx.fillStyle = "#f4c542";
    ctx.font = "700 26px Trebuchet MS, sans-serif";
    ctx.fillText(`Q${game.quarter}  ${clockLabel(game.clock)}   ${describeDown(game)}   Ball ${game.los}`, 420, 46);
}

function drawPlayCall(ctx: CanvasRenderingContext2D, selected: number): void {
    PLAY_CALLS.forEach((call, index) => {
        const x = 36 + index * 248;
        ctx.fillStyle = index === selected ? "rgba(244,197,66,0.98)" : "rgba(7,16,24,0.94)";
        roundRect(ctx, x, 528, 232, 86, 12);
        ctx.fill();
        ctx.fillStyle = index === selected ? "#1b1404" : "#fff";
        ctx.font = "700 20px Trebuchet MS, sans-serif";
        ctx.fillText(call.label, x + 14, 564);
        ctx.font = "13px Trebuchet MS, sans-serif";
        ctx.fillText(call.hint, x + 14, 592);
    });
}

function scoreboardName(career: Career, id: string): string {
    return career.teams.find((team) => team.team.id === id)?.team.abbr || id;
}

function paintBackdrop(ctx: CanvasRenderingContext2D): void {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, "#102033");
    g.addColorStop(1, "#071018");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = "#147a3a";
    ctx.fillRect(0, 500, VIEW_W, 220);
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

export function callAt(index: number): PlayCall {
    return PLAY_CALLS[Math.max(0, Math.min(PLAY_CALLS.length - 1, index))]?.id || "short_pass";
}
