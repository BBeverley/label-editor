// src/App.jsx
import React, { useMemo, useRef, useState, useEffect } from "react";
import { v4 as uuid } from "uuid";
import { toPng, toSvg } from "html-to-image";

import CanvasObject from "./components/CanvasObject";
import Inspector from "./components/Inspector";
import LayersPanel from "./components/LayersPanel";
import DataEditor from "./components/DataEditor";
import TopBar from "./components/TopBar";
import ContextMenu from "./components/ContextMenu";

import { mmToPx, clamp } from "./utils/measure";
import { DEFAULT_FONT_FAMILY } from "./utils/fonts";
import useFonts from "./hooks/useFonts";
import useLayerOrdering from "./hooks/useLayerOrdering";
import useClipboard from "./hooks/useClipboard";

// Preset sizes (mm)
const PRESETS = [
  { name: "A6 (148×105 mm)", w: 148, h: 105 },
  { name: "210×150 mm", w: 210, h: 150 },
  { name: "100×50 mm", w: 100, h: 50 },
  { name: "Custom…", w: 150, h: 100 },
];

// Data keys meta
const DATA_KEYS = {
  jobNumber: { label: "Job Number", type: "text" },
  caseContentsText: { label: "Case Contents", type: "text" },
  showDates: { label: "Show Dates", type: "text" },
  department: { label: "Department", type: "text" },
  gigLogoUrl: { label: "Gig Logo URL", type: "image" },
  coloursoundLogoUrl: { label: "Coloursound Logo URL", type: "image" },
  caseColours: { label: "Case Colours (RGB / RGB)", type: "colourpair" },
  departmentColours: { label: "Department Colours (RGB / RGB)", type: "colourpair" },
};

// Layer factories (with common props)
const withCommon = (obj, name) => ({ visible: true, locked: false, name, group: "", ...obj });
const DEFAULTS = {
  rect: () => withCommon({ id: uuid(), type: "rect", x: 10, y: 10, w: 60, h: 30, fill: "#ffffff00", stroke: "#111827", strokeWidth: 2, radius: 6 }, "Rectangle"),
  text: () => withCommon({
    id: uuid(), type: "text", x: 20, y: 20, w: 160, h: 60,
    text: "Text", fontFamily: DEFAULT_FONT_FAMILY, fontSize: 18, fontWeight: 600,
    color: "#111827", align: "left", pad: 8,
    autoSize: true, autoSizeMin: 8, autoSizeMax: 72,
    wrap: true, radius: 8, stroke: "#111827", strokeWidth: 0, bg: "#ffffff00",
  }, "Text"),
  line: () => withCommon({ id: uuid(), type: "line", x: 10, y: 10, w: 80, h: 2, stroke: "#111827", strokeWidth: 2 }, "Line"),
  image: () => withCommon({ id: uuid(), type: "image", x: 20, y: 20, w: 80, h: 40, src: "", fit: "contain", bg: "#ffffff00", radius: 8 }, "Image"),
  dataBox: (dataKey) => withCommon({
    id: uuid(), type: "dataBox", dataKey,
    x: 20, y: 20, w: 200, h: 60, fontFamily: DEFAULT_FONT_FAMILY,
    fontSize: 18, fontWeight: 700, color: "#111827", align: "left", pad: 8,
    stroke: "#111827", strokeWidth: 1, radius: 10,
    bgMode: "auto", autoSize: true, autoSizeMin: 8, autoSizeMax: 72,
    wrap: true, stripeMm: 10,
  }, "Data Box"),
  dataImage: (dataKey) => withCommon({ id: uuid(), type: "dataImage", dataKey, x: 20, y: 20, w: 100, h: 50, fit: "contain", bg: "#ffffff00", radius: 10 }, "Data Image"),
};

// Fallback names for older objects that don't have `name`
const DEFAULT_NAME_BY_TYPE = {
  rect: "Rectangle",
  text: "Text",
  line: "Line",
  image: "Image",
  dataBox: "Data Box",
  dataImage: "Data Image",
};

const normalizeObjects = (arr) =>
  (arr || []).map((o) => ({
    ...o,
    name: o.name ?? DEFAULT_NAME_BY_TYPE[o.type] ?? "Layer",
  }));

export default function App() {
  const [dpi, setDpi] = useState(96);
  const [preset, setPreset] = useState(PRESETS[1]);
  const [customSize, setCustomSize] = useState({ w: PRESETS[1].w, h: PRESETS[1].h });
  const [objects, setObjects] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [showGrid, setShowGrid] = useState(true);
  const [snap, setSnap] = useState(true);
  const [snapSize, setSnapSize] = useState(2);

  // Data
  const [data, setData] = useState({
    jobNumber: "CS-000123",
    caseContentsText: "MA3 Light Console + Networking Kit",
    showDates: "12–18 Sep 2025",
    department: "Lighting",
    gigLogoUrl: "",
    coloursoundLogoUrl: "",
    caseColours: "0,0,255 / 255,0,0",
    departmentColours: "255,255,0",
  });

  const boardRef = useRef(null);

  // Normalize objects on initial load
  useEffect(() => {
  setObjects((prev) => normalizeObjects(prev));
}, []);

  // Derived sizes
  const sizeMm = useMemo(() => (preset.name === "Custom…" ? customSize : { w: preset.w, h: preset.h }), [preset, customSize]);
  const sizePx = useMemo(() => ({ w: mmToPx(sizeMm.w, dpi), h: mmToPx(sizeMm.h, dpi) }), [sizeMm, dpi]);
  const snapPx = useMemo(() => (snap ? mmToPx(snapSize, dpi) : 1), [snap, snapSize, dpi]);

  // Grid style
  const gridBg = useMemo(() => {
    if (!showGrid) return {};
    const step = mmToPx(5, dpi);
    const sub = mmToPx(1, dpi);
    return {
      backgroundImage:
        `linear-gradient(90deg, rgba(0,0,0,0.08) 1px, transparent 1px),
         linear-gradient(0deg, rgba(0,0,0,0.08) 1px, transparent 1px),
         linear-gradient(90deg, rgba(0,0,0,0.06) 1px, transparent 1px),
         linear-gradient(0deg, rgba(0,0,0,0.06) 1px, transparent 1px)`,
      backgroundSize: `${step}px ${step}px, ${step}px ${step}px, ${sub}px ${sub}px, ${sub}px ${sub}px`,
      backgroundPosition: `-1px -1px, -1px -1px, -1px -1px, -1px -1px`,
    };
  }, [showGrid, dpi]);

  // Fonts: load & tick when ready
  const fontTick = useFonts(objects);

  // Layer ordering helpers
  const {
    bringToFront, sendToBack, moveUp, moveDown, duplicateSel,
    indexOfId, blockRangeForId, moveBlock,
  } = useLayerOrdering(objects, setObjects, selectedId);

  // Basic CRUD
  const addObject = (obj) => { setObjects((o) => [...o, obj]); setSelectedId(obj.id); };
  const updateObject = (id, patch) => setObjects((o) => o.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  const removeSelected = () => { if (!selectedId) return; setObjects((o) => o.filter((it) => it.id !== selectedId)); setSelectedId(null); };

  // Clipboard + context menu
  const { clipboard, copySelected, pasteClipboard } = useClipboard(objects, selectedId, addObject, sizePx);

  // Keyboard shortcuts (copy/paste/move/delete)
  useEffect(() => {
    const onKeyDown = (e) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "c") { e.preventDefault(); copySelected(); }
      if (mod && e.key.toLowerCase() === "v") { e.preventDefault(); pasteClipboard(); }
      if ((e.key === "Delete" || e.key === "Backspace") && selectedId) { e.preventDefault(); removeSelected(); }
      if (mod && e.key === "]") { e.preventDefault(); bringToFront(); }
      if (mod && e.key === "[") { e.preventDefault(); sendToBack(); }
      if (mod && e.key.toLowerCase() === "arrowup") { e.preventDefault(); moveUp(); }
      if (mod && e.key.toLowerCase() === "arrowdown") { e.preventDefault(); moveDown(); }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [objects, selectedId, clipboard]);

  // Export/save/load
  const downloadDataUrl = (dataUrl, filename) => { const a = document.createElement("a"); a.href = dataUrl; a.download = filename; a.click(); };
  const exportPNG = async () => {
    if (!boardRef.current) return;
    try {
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      const scale = 300 / dpi;
      const dataUrl = await toPng(boardRef.current, { pixelRatio: scale, backgroundColor: "#ffffff", cacheBust: true });
      downloadDataUrl(dataUrl, `label_${sizeMm.w}x${sizeMm.h}mm_${dpi}dpi.png`);
    } catch (e) { alert("Export failed: " + e.message); }
  };
  const exportSVG = async () => {
    if (!boardRef.current) return;
    try {
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      const dataUrl = await toSvg(boardRef.current, { cacheBust: true, backgroundColor: "#ffffff" });
      downloadDataUrl(dataUrl, `label_${sizeMm.w}x${sizeMm.h}mm.svg`);
    } catch (e) { alert("Export failed: " + e.message); }
  };
  const saveJSON = () => {
    const payload = { version: 4, sizeMm, dpi, objects, data };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `label_${sizeMm.w}x${sizeMm.h}mm.json`;
    a.click();
    URL.revokeObjectURL(url);
  };
  const loadJSON = (file) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const payload = JSON.parse(reader.result);
        if (payload.objects) setObjects(normalizeObjects(payload.objects));
        if (payload.data) setData(payload.data);
        if (payload.sizeMm) setCustomSize(payload.sizeMm);
        if (payload.dpi) setDpi(payload.dpi);
        setPreset(PRESETS.find((p) => p.name === "Custom…") || PRESETS[0]);
      } catch (e) { alert("Failed to load: " + e.message); }
    };
    reader.readAsText(file);
  };

  // Right-click menu state + placement
  const [menu, setMenu] = useState({ open: false, x: 0, y: 0 });
  const getTopmostIdAt = (clientX, clientY) => {
    const board = boardRef.current;
    if (!board) return null;
    const rect = board.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    for (let i = objects.length - 1; i >= 0; i--) {
      const o = objects[i];
      if (o.visible === false) continue;
      if (x >= o.x && x <= o.x + o.w && y >= o.y && y <= o.y + o.h) return o.id;
    }
    return null;
  };
  const openMenu = (e) => {
    e.preventDefault();
    const idAtPoint = getTopmostIdAt(e.clientX, e.clientY);
    if (idAtPoint) setSelectedId(idAtPoint);
    setMenu({ open: true, x: e.clientX, y: e.clientY });
  };
  const closeMenu = () => setMenu((m) => (m.open ? { ...m, open: false } : m));
  useEffect(() => {
    const handleClick = () => closeMenu();
    const handleEsc = (e) => { if (e.key === "Escape") closeMenu(); };
    document.addEventListener("click", handleClick);
    document.addEventListener("keydown", handleEsc);
    return () => { document.removeEventListener("click", handleClick); document.removeEventListener("keydown", handleEsc); };
  }, []);

  const onDropImage = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    const src = URL.createObjectURL(file);
    const obj = DEFAULTS.image();
    obj.src = src;
    addObject(obj);
  };

  return (
    <div className="min-h-screen w-full bg-gray-100 text-gray-900">
      <TopBar
        PRESETS={PRESETS}
        preset={preset}
        setPreset={setPreset}
        customSize={customSize}
        setCustomSize={setCustomSize}
        dpi={dpi}
        setDpi={setDpi}
        showGrid={showGrid}
        setShowGrid={setShowGrid}
        snap={snap}
        setSnap={setSnap}
        snapSize={snapSize}
        setSnapSize={setSnapSize}
        clamp={clamp}
        addObject={addObject}
        DEFAULTS={DEFAULTS}
        saveJSON={saveJSON}
        loadJSON={loadJSON}
        exportPNG={exportPNG}
        exportSVG={exportSVG}
        bringToFront={bringToFront}
        sendToBack={sendToBack}
        removeSelected={removeSelected}
        selectedId={selectedId}
      />

      {/* Workspace: LEFT (layers) — MIDDLE (canvas) — RIGHT (inspector+data) */}
      <div className="mx-auto grid max-w-[1600px] grid-cols-1 gap-4 p-4 md:grid-cols-[260px_1fr_360px]">
        {/* LEFT: Layers */}
        <aside className="max-h-[calc(100vh-140px)] overflow-auto rounded-xl border bg-white p-3 shadow">
          <h3 className="mb-2 text-lg font-semibold">Layers</h3>
          <LayersPanel
            objects={objects}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onToggleVisible={(id) => updateObject(id, { visible: !(objects.find((o) => o.id === id)?.visible ?? true) })}
            onToggleLocked={(id) => updateObject(id, { locked: !(objects.find((o) => o.id === id)?.locked ?? false) })}
            moveUp={moveUp}
            moveDown={moveDown}
            bringToFront={bringToFront}
            sendToBack={sendToBack}
            duplicate={duplicateSel}
            remove={() => removeSelected()}
          />
        </aside>

        {/* MIDDLE: Canvas */}
        <main className="flex flex-col items-center">
          <div className="mb-2 text-sm text-gray-600">
            {sizeMm.w}×{sizeMm.h} mm · {sizePx.w}×{sizePx.h} px @ {dpi} dpi
          </div>

          <div
            ref={boardRef}
            onDrop={onDropImage}
            onDragOver={(e) => e.preventDefault()}
            onContextMenu={openMenu}
            className="relative border bg-white shadow"
            style={{ width: sizePx.w, height: sizePx.h, ...gridBg }}
          >
            {objects.map((obj, idx) =>
              obj.visible === false ? null : (
                <CanvasObject
                  key={obj.id}
                  obj={obj}
                  isSelected={selectedId === obj.id}
                  onSelect={() => setSelectedId(obj.id)}
                  onChange={(patch) => updateObject(obj.id, patch)}
                  bounds={{ width: sizePx.w, height: sizePx.h }}
                  snap={snap}
                  snapPx={snapPx}
                  zIndex={idx}
                  data={data}
                  dpi={dpi}
                  fontTick={fontTick}
                />
              ),
            )}

            <ContextMenu
              menu={menu}
              closeMenu={closeMenu}
              canCopy={!!selectedId}
              canPaste={!!clipboard}
              onCopy={copySelected}
              onPaste={pasteClipboard}
              onDuplicate={duplicateSel}
              onDelete={removeSelected}
              onMoveUp={moveUp}
              onMoveDown={moveDown}
              onBringToFront={bringToFront}
              onSendToBack={sendToBack}
            />
          </div>

          <div className="mt-2 text-xs text-gray-500">
            Tip: right-click the canvas for layer actions. Hold Shift while resizing corners to keep aspect (react-rnd).
          </div>
        </main>

        {/* RIGHT: Inspector + Data */}
        <aside className="flex max-h-[calc(100vh-140px)] flex-col gap-4 overflow-auto rounded-xl border bg-white p-3 shadow">
          <div>
            <h3 className="mb-2 text-lg font-semibold">Inspector</h3>
            {!selectedId && <div className="text-sm text-gray-500">Select an object to edit its properties.</div>}
            {selectedId && (
              <Inspector
                key={selectedId}
                obj={objects.find((o) => o.id === selectedId)}
                onChange={(patch) => updateObject(selectedId, patch)}
                DATA_KEYS={DATA_KEYS}
              />
            )}
          </div>

          <div className="border-t pt-3">
            <h3 className="mb-2 text-lg font-semibold">Data</h3>
            <p className="mb-2 text-xs text-gray-500">This simulates your database. Later we can swap this for a real API.</p>
            <DataEditor data={data} onChange={setData} DATA_KEYS={DATA_KEYS} />
          </div>
        </aside>
      </div>
    </div>
  );
}
