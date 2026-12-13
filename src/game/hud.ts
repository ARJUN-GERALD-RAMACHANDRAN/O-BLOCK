import type { PadSnapshot } from "./input";

export interface HudHandles {
    status: HTMLElement;
    required: HTMLElement;
    requiredMessage: HTMLElement;
    audio: HTMLButtonElement;
    fullscreen: HTMLButtonElement;
    hint: HTMLElement;
    sensitivity: HTMLInputElement;
    sensitivityValue: HTMLElement;
    offline: HTMLElement;
}

export function bindHud(): HudHandles {
    return {
        status: el("controller-status"),
        required: el("controller-required"),
        requiredMessage: el("controller-required-message"),
        audio: el("controller-audio") as HTMLButtonElement,
        fullscreen: el("controller-fullscreen") as HTMLButtonElement,
        hint: el("controller-hint"),
        sensitivity: el("controller-sensitivity-input") as HTMLInputElement,
        sensitivityValue: el("controller-sensitivity-value"),
        offline: el("offline-status")
    };
}

function el(id: string): HTMLElement {
    const node = document.getElementById(id);
    if (!node) throw new Error(`Missing #${id}`);
    return node;
}

export function renderHud(
    hud: HudHandles,
    pad: PadSnapshot,
    audioHidden: boolean,
    receiverMode: boolean
): void {
    hud.required.classList.toggle("visible", !pad.connected);
    hud.requiredMessage.innerHTML = pad.connected
        ? ""
        : "<strong>Controller or keyboard</strong>Connect a gamepad, or press WASD / Space to play with the keyboard.";
    if (!pad.connected) {
        hud.status.textContent = "Controller disconnected";
        hud.status.classList.remove("connected");
        hud.status.title = "";
        return;
    }
    const name = /xbox|elite/i.test(pad.id) ? "Xbox Elite" : pad.source === "keyboard" ? "Keyboard" : "Controller";
    hud.status.textContent = `${name} connected · ${receiverMode ? "passes enabled" : "View: pass mode"}`;
    hud.status.title = pad.id;
    hud.status.classList.add("connected");
    hud.audio.hidden = audioHidden;
    hud.hint.textContent = receiverMode
        ? "Hold X/Y/B/RB (Z/X/C/V) to aim. Release to lob or press RT (E) for a bullet. X still dives when you are running."
        : "X / Z dives on a run or after a catch, and dumps a screen while the QB has the ball. View then X/Y/B/RB to aim receivers. Q / LT also dumps.";
}

export function wireFullscreen(button: HTMLButtonElement): void {
    const update = () => {
        const active = Boolean(document.fullscreenElement || (document as Document & { webkitFullscreenElement?: Element }).webkitFullscreenElement);
        button.textContent = active ? "Exit fullscreen" : "Enter fullscreen";
        button.setAttribute("aria-pressed", String(active));
    };
    const toggle = () => {
        const active = Boolean(document.fullscreenElement || (document as Document & { webkitFullscreenElement?: Element }).webkitFullscreenElement);
        const target = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };
        const action = active
            ? (document.exitFullscreen || (document as Document & { webkitExitFullscreen?: () => Promise<void> | void }).webkitExitFullscreen)
            : (target.requestFullscreen || target.webkitRequestFullscreen);
        if (typeof action !== "function") return;
        Promise.resolve(action.call(active ? document : target)).then(update, () => {
            button.title = "Fullscreen could not be changed in this browser.";
        });
    };
    button.addEventListener("click", toggle);
    document.addEventListener("fullscreenchange", update);
    document.addEventListener("webkitfullscreenchange", update);
    update();
}

export function registerOffline(hud: HudHandles): void {
    if (!("serviceWorker" in navigator)) return;
    hud.offline.hidden = false;
    hud.offline.textContent = "Preparing offline game…";
    navigator.serviceWorker.register("./service-worker.js")
        .then(() => navigator.serviceWorker.ready)
        .then(() => {
            hud.offline.textContent = "Offline game ready";
            hud.offline.title = "The TypeScript game is available offline.";
        })
        .catch((error) => {
            console.error("Could not prepare the game for offline use.", error);
            hud.offline.textContent = "Offline setup failed";
        });
}
