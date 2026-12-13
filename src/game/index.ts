import { boot } from "./app";

const canvas = document.getElementById("canvas");
if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error("Game canvas is missing");
}
boot(canvas);
