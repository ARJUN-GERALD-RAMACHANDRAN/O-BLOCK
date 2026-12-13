import type { Career } from "./types";

const KEY = "oblockFootballCareer";

export function loadCareer(): Career | null {
    try {
        const raw = localStorage.getItem(KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as Career;
        if (parsed.version !== 1 || !parsed.userTeamId || !Array.isArray(parsed.teams)) return null;
        return parsed;
    } catch (error) {
        console.error("Could not load career.", error);
        return null;
    }
}

export function saveCareer(career: Career): void {
    try {
        localStorage.setItem(KEY, JSON.stringify(career));
    } catch (error) {
        console.error("Could not save career.", error);
    }
}

export function clearCareer(): void {
    try {
        localStorage.removeItem(KEY);
    } catch (error) {
        console.error("Could not clear career.", error);
    }
}
