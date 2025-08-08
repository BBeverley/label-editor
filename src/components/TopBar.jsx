// src/components/TopBar.jsx
import React from "react";
import { clamp as clampDefault } from "../utils/measure";

export default function TopBar({
  PRESETS, preset, setPreset,
  customSize, setCustomSize,
  dpi, setDpi,
  showGrid, setShowGrid,
  snap, setSnap,
  snapSize, setSnapSize,
  clamp = clampDefault,
  addObject, DEFAULTS,
  saveJSON, loadJSON,
  exportPNG, exportSVG,
  bringToFront, sendToBack, removeSelected,
  selectedId,
}) {
  return (
    <div className="sticky top-0 z-50 flex flex-wrap items-center gap-2 border-b bg-white p-3">
      <div className="flex items-center gap-2">
        <select
          className="rounded border p-2"
          value={preset.name}
          onChange={(e) => {
            const p = PRESETS.find((it) => it.name === e.target.value) || PRESETS[0];
            setPreset(p);
            if (p.name !== "Custom…") setCustomSize({ w: p.w, h: p.h });
          }}
        >
          {PRESETS.map((p) => (<option key={p.name} value={p.name}>{p.name}</option>))}
        </select>

        {preset.name === "Custom…" && (
          <div className="flex items-center gap-2">
            <label className="text-sm">W (mm)</label>
            <input type="number" className="w-24 rounded border p-1" value={customSize.w}
                   onChange={(e) => setCustomSize((s) => ({ ...s, w: clamp(Number(e.target.value || 0), 5, 1000) }))} />
            <label className="text-sm">H (mm)</label>
            <input type="number" className="w-24 rounded border p-1" value={customSize.h}
                   onChange={(e) => setCustomSize((s) => ({ ...s, h: clamp(Number(e.target.value || 0), 5, 1000) }))} />
          </div>
        )}

        <label className="text-sm">Preview DPI</label>
        <input type="number" className="w-24 rounded border p-1" value={dpi}
               onChange={(e) => setDpi(clamp(Number(e.target.value || 1), 72, 300))} />
      </div>

      <div className="mx-2 h-6 w-px bg-gray-300" />

      {/* Basic objects */}
      <div className="flex flex-wrap items-center gap-2">
        <button className="rounded bg-gray-900 px-3 py-2 text-white" onClick={() => addObject(DEFAULTS.text())}>Add Text</button>
        <button className="rounded bg-gray-900 px-3 py-2 text-white" onClick={() => addObject(DEFAULTS.rect())}>Add Rect</button>
        <button className="rounded bg-gray-900 px-3 py-2 text-white" onClick={() => addObject(DEFAULTS.line())}>Add Line</button>
        <button className="rounded bg-gray-900 px-3 py-2 text-white" onClick={() => addObject(DEFAULTS.image())}>Add Image</button>
        <span className="text-sm text-gray-500">(or drop an image onto the canvas)</span>
      </div>

      <div className="mx-2 h-6 w-px bg-gray-300" />

      {/* Data-bound shortcuts */}
      <div className="flex flex-wrap items-center gap-2">
        <button className="rounded border px-3 py-2" onClick={() => addObject(DEFAULTS.dataBox("jobNumber"))}>+ Job Number Box</button>
        <button className="rounded border px-3 py-2" onClick={() => addObject(DEFAULTS.dataBox("caseContentsText"))}>+ Case Contents Box</button>
        <button className="rounded border px-3 py-2" onClick={() => addObject(DEFAULTS.dataBox("showDates"))}>+ Show Dates Box</button>
        <button className="rounded border px-3 py-2" onClick={() => addObject(DEFAULTS.dataBox("department"))}>+ Department Box</button>
        <button className="rounded border px-3 py-2" onClick={() => addObject(DEFAULTS.dataImage("gigLogoUrl"))}>+ Gig Logo</button>
        <button className="rounded border px-3 py-2" onClick={() => addObject(DEFAULTS.dataImage("coloursoundLogoUrl"))}>+ Coloursound Logo</button>
      </div>

      <div className="mx-2 h-6 w-px bg-gray-300" />

      <div className="flex items-center gap-2">
        <button className="rounded border px-3 py-2" onClick={saveJSON}>Save JSON</button>
        <label className="rounded border px-3 py-2">
          Load JSON
          <input type="file" className="hidden" accept="application/json" onChange={(e) => e.target.files?.[0] && loadJSON(e.target.files[0])} />
        </label>
        <button className="rounded border px-3 py-2" onClick={exportPNG}>Export PNG</button>
        <button className="rounded border px-3 py-2" onClick={exportSVG}>Export SVG</button>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={showGrid} onChange={(e) => setShowGrid(e.target.checked)} /> Grid
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={snap} onChange={(e) => setSnap(e.target.checked)} /> Snap
        </label>
        {snap && (
          <label className="flex items-center gap-2 text-sm">
            Snap (mm)
            <input type="number" className="w-16 rounded border p-1" value={snapSize}
                   onChange={(e) => setSnapSize(clamp(Number(e.target.value || 1), 1, 20))} />
          </label>
        )}
        <button className="rounded border px-3 py-2" onClick={sendToBack} disabled={!selectedId}>Send Back</button>
        <button className="rounded border px-3 py-2" onClick={bringToFront} disabled={!selectedId}>Bring Front</button>
        <button className="rounded border px-3 py-2 text-red-600" onClick={removeSelected} disabled={!selectedId}>Delete</button>
      </div>
    </div>
  );
}
