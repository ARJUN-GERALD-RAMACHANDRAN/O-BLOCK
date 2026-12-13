import type { PlayCall, PlayerRole } from "./types";

export type XButtonAction = "dive" | "screen" | "receiver";

/** Xbox X / keyboard Z: dive while running, screen dump while the QB still has the ball. */
export function xButtonAction(opts: {
    call: PlayCall;
    receiverMode: boolean;
    carrierRole: PlayerRole | null;
}): XButtonAction {
    if (opts.carrierRole && opts.carrierRole !== "qb") return "dive";
    if (opts.call === "run") return "dive";
    if (opts.receiverMode) return "receiver";
    return "screen";
}
