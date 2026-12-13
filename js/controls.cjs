"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/game/controls.ts
var controls_exports = {};
__export(controls_exports, {
  xButtonAction: () => xButtonAction
});
module.exports = __toCommonJS(controls_exports);
function xButtonAction(opts) {
  if (opts.carrierRole && opts.carrierRole !== "qb") return "dive";
  if (opts.call === "run") return "dive";
  if (opts.receiverMode) return "receiver";
  return "screen";
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  xButtonAction
});
