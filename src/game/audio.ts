export class GameAudio {
    private context: AudioContext | null = null;

    get suspended(): boolean {
        return Boolean(this.context && this.context.state === "suspended");
    }

    get missing(): boolean {
        return !this.context;
    }

    resume(): Promise<void> {
        this.ensure();
        if (!this.context) return Promise.resolve();
        return this.context.resume().then(() => undefined);
    }

    play(kind: "snap" | "throw" | "catch" | "tackle" | "whistle" | "score" | "select"): void {
        this.ensure();
        const ctx = this.context;
        if (!ctx || ctx.state !== "running") return;
        const now = ctx.currentTime;
        const tones: Record<string, number[]> = {
            snap: [180, 120],
            throw: [420, 280],
            catch: [520, 640],
            tackle: [90, 70],
            whistle: [1400, 1100],
            score: [440, 554, 659],
            select: [330]
        };
        const notes = tones[kind] || [220];
        notes.forEach((freq, index) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = kind === "tackle" ? "square" : "triangle";
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.exponentialRampToValueAtTime(0.08, now + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16 + index * 0.08);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + index * 0.07);
            osc.stop(now + 0.22 + index * 0.08);
        });
    }

    private ensure(): void {
        if (this.context) return;
        const Ctor = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return;
        this.context = new Ctor();
    }
}
