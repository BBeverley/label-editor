// src/utils/measure.js
export const mmToPx = (mm, dpi = 96) => Math.round((mm / 25.4) * dpi);
export const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

const _measureCanvas = typeof document !== "undefined" ? document.createElement("canvas") : null;

export function measureWrapped(text, ctx, fontPx, maxWidth) {
  const words = String(text || "").split(" ");
  const lines = [];
  let line = "";
  for (let i = 0; i < words.length; i++) {
    const test = line ? line + " " + words[i] : words[i];
    const w = ctx.measureText(test).width;
    if (w <= maxWidth || !line) line = test;
    else { lines.push(line); line = words[i]; }
  }
  if (line) lines.push(line);

  // fallback for one mega-long word
  if (lines.length === 1 && ctx.measureText(lines[0]).width > maxWidth) {
    const chars = [...lines[0]];
    lines.length = 0;
    let chunk = "";
    for (const ch of chars) {
      const t = chunk + ch;
      if (ctx.measureText(t).width <= maxWidth || !chunk) chunk = t;
      else { lines.push(chunk); chunk = ch; }
    }
    if (chunk) lines.push(chunk);
  }

  const lineHeight = fontPx * 1.2;
  const height = lines.length * lineHeight;
  let width = 0;
  for (const ln of lines) width = Math.max(width, ctx.measureText(ln).width);
  return { lines, width, height, lineHeight };
}

export function fitFontSizeToBox({
  text,
  fontFamily = "Inter, system-ui, sans-serif",
  fontWeight = 600,
  maxSize = 64,
  minSize = 8,
  boxW,
  boxH,
  pad = 4,
  wrap = true,
}) {
  if (!text) return minSize;
  if (!_measureCanvas) return minSize;
  const ctx = _measureCanvas.getContext("2d");
  const availableW = Math.max(1, boxW - pad * 2);
  const availableH = Math.max(1, boxH - pad * 2);

  let hi = maxSize;
  let lo = minSize;
  let best = minSize;
  for (let i = 0; i < 12; i++) {
    const mid = Math.floor((hi + lo) / 2);
    ctx.font = `${fontWeight} ${mid}px ${fontFamily}`;
    if (wrap) {
      const m = measureWrapped(text, ctx, mid, availableW);
      if (m.width <= availableW && m.height <= availableH) { best = mid; lo = mid + 1; }
      else hi = mid - 1;
    } else {
      const w = ctx.measureText(text).width;
      const h = mid * 1.2;
      if (w <= availableW && h <= availableH) { best = mid; lo = mid + 1; }
      else hi = mid - 1;
    }
  }
  return best;
}
