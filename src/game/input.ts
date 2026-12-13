export const BUTTON = {
    A: 0,
    B: 1,
    X: 2,
    Y: 3,
    LB: 4,
    RB: 5,
    LT: 6,
    RT: 7,
    VIEW: 8,
    MENU: 9,
    L3: 10,
    R3: 11,
    UP: 12,
    DOWN: 13,
    LEFT: 14,
    RIGHT: 15
} as const;

export interface PadSnapshot {
    connected: boolean;
    source: "gamepad" | "keyboard" | "none";
    id: string;
    axes: number[];
    pressed: boolean[];
    sensitivity: number;
}

const KEY_AXIS: Record<string, { axis: number; dir: number }> = {
    KeyA: { axis: 0, dir: -1 },
    KeyD: { axis: 0, dir: 1 },
    KeyW: { axis: 1, dir: -1 },
    KeyS: { axis: 1, dir: 1 }
};

const KEY_BUTTON: Record<string, number> = {
    Space: BUTTON.A,
    Enter: BUTTON.A,
    KeyZ: BUTTON.X,
    KeyX: BUTTON.Y,
    KeyC: BUTTON.B,
    KeyV: BUTTON.RB,
    KeyQ: BUTTON.LT,
    KeyE: BUTTON.RT,
    ShiftLeft: BUTTON.RT,
    ShiftRight: BUTTON.RT,
    KeyF: BUTTON.VIEW,
    Tab: BUTTON.VIEW,
    ControlLeft: BUTTON.R3,
    KeyR: BUTTON.R3,
    ArrowUp: BUTTON.UP,
    ArrowDown: BUTTON.DOWN,
    ArrowLeft: BUTTON.LEFT,
    ArrowRight: BUTTON.RIGHT
};

export class InputManager {
    sensitivity = 1;
    private keys = new Set<string>();
    private prevPressed: boolean[] = [];
    private latchedButtons = new Set<number>();

    constructor() {
        window.addEventListener("keydown", (event) => {
            if (event.code === "Tab") event.preventDefault();
            const wasHeld = this.keys.has(event.code);
            this.keys.add(event.code);
            const button = KEY_BUTTON[event.code];
            if (!wasHeld && button !== undefined) this.latchedButtons.add(button);
        });
        window.addEventListener("keyup", (event) => {
            this.keys.delete(event.code);
        });
        window.addEventListener("blur", () => {
            this.keys.clear();
            this.latchedButtons.clear();
        });
    }

    snapshot(): PadSnapshot {
        const pad = this.readGamepad();
        if (pad.connected) {
            this.prevPressed = pad.pressed;
            return pad;
        }
        const keyboard = this.readKeyboard();
        this.prevPressed = keyboard.pressed;
        return keyboard;
    }

    justPressed(snap: PadSnapshot, index: number): boolean {
        return snap.pressed[index] === true && this.prevPressed[index] !== true;
    }

    private readGamepad(): PadSnapshot {
        const pads = navigator.getGamepads ? navigator.getGamepads() : [];
        let chosen: Gamepad | null = null;
        for (const pad of pads) {
            if (!pad || !pad.connected) continue;
            if (!chosen) chosen = pad;
            if (/xbox|elite/i.test(pad.id)) {
                chosen = pad;
                break;
            }
        }
        if (!chosen) {
            return {
                connected: false,
                source: "none",
                id: "",
                axes: [0, 0, 0, 0],
                pressed: emptyButtons(),
                sensitivity: this.sensitivity
            };
        }
        const pressed = emptyButtons();
        chosen.buttons.forEach((button, index) => {
            pressed[index] = Boolean(button && (button.pressed || button.value > 0.5));
        });
        return {
            connected: true,
            source: "gamepad",
            id: chosen.id,
            axes: [chosen.axes[0] || 0, chosen.axes[1] || 0, chosen.axes[2] || 0, chosen.axes[3] || 0],
            pressed,
            sensitivity: this.sensitivity
        };
    }

    private readKeyboard(): PadSnapshot {
        const axes = [0, 0, 0, 0];
        for (const code of this.keys) {
            const axis = KEY_AXIS[code];
            if (axis) axes[axis.axis] += axis.dir;
        }
        const pressed = emptyButtons();
        for (const code of this.keys) {
            const button = KEY_BUTTON[code];
            if (button !== undefined) pressed[button] = true;
        }
        for (const button of this.latchedButtons) pressed[button] = true;
        this.latchedButtons.clear();
        const mag = Math.hypot(axes[0], axes[1]) || 1;
        if (mag > 1) {
            axes[0] /= mag;
            axes[1] /= mag;
        }
        return {
            connected: true,
            source: "keyboard",
            id: "Keyboard",
            axes,
            pressed,
            sensitivity: this.sensitivity
        };
    }
}

function emptyButtons(): boolean[] {
    return Array.from({ length: 19 }, () => false);
}

export function applyDeadzone(x: number, y: number, deadzone: number): { x: number; y: number } {
    const magnitude = Math.hypot(x, y);
    if (magnitude <= deadzone) return { x: 0, y: 0 };
    const scaled = Math.min(1, (magnitude - deadzone) / (1 - deadzone));
    return { x: (x / magnitude) * scaled, y: (y / magnitude) * scaled };
}
