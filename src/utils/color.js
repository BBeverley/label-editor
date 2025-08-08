// src/utils/color.js
import { clamp } from "./measure";

export const parseRgb = (s) => {
  if (!s) return null;
  const parts = String(s).split(",").map((x) => x.trim()).filter(Boolean);
  if (parts.length !== 3) return null;
  const [r, g, b] = parts.map((v) => clamp(parseInt(v, 10) || 0, 0, 255));
  return `rgb(${r},${g},${b})`;
};

export const twoColourBg = (pair, stripePx = 16) => {
  if (!pair) return "transparent";
  const pieces = String(pair).split("/").map((p) => p.trim());
  if (!pieces.length) return "transparent";
  const c1 = parseRgb(pieces[0]);
  const c2 = parseRgb(pieces[1] || "");
  if (c1 && c2) {
    const a = Math.max(2, Math.floor(stripePx));
    const b = a * 2;
    return `repeating-linear-gradient(45deg, ${c1} 0 ${a}px, ${c2} ${a}px ${b}px)`;
  }
  if (c1) return c1;
  return "transparent";
};
