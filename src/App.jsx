// src/App.jsx
import React, { useMemo, useRef, useState, useEffect } from "react";
import { v4 as uuid } from "uuid";
import { toPng, toSvg } from "html-to-image";

import CanvasObject from "./components/CanvasObject";
import Inspector from "./components/Inspector";
import LayersPanel from "./components/LayersPanel";
import DataEditor from "./components/DataEditor";

import {
  preconnectGoogleFonts,
  ensureFontLoaded,
  DEFAULT_FONT_FAMILY,
  primaryFromFamily,
} from "./utils/fonts";
import { mmToPx, clamp } from "./utils/measure";

preconnectGoogleFonts();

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
const withCommon = (obj, name) => ({
  visible: true,
  locked: false,
  name,
  group: "",
  ...obj,
});
const DEFAULTS = {
  rect: () =>
    withCommon(
      {
        id: uuid(),
        type: "rect",
        x: 10,
        y: 10,
        w: 60,
        h: 30,
        fill: "#ffffff00",
        stroke: "#111827",
        strokeWidth: 2,
        radius: 6,
      },
      "Rectangle",
    ),
  text: () =>
    withCommon(
      {
        id: uuid(),
        type: "text",
        x: 20,
        y: 20,
        w: 160,
        h: 60,
        text: "Text",
        fontFamily: DEFAULT_FONT_FAMILY,
        fontSize: 18,
        fontWeight: 600,
        color: "#111827",
        align: "left",
        pad: 8,
        autoSize: true,
        autoSizeMin: 8,
        autoSizeMax: 72,
        wrap: true,
        radius: 8,
        stroke: "#111827",
        strokeWidth: 0,
        bg: "#ffffff00",
      },
      "Text",
    ),
  line: () =>
    withCommon(
      { id: uuid(), type: "line", x: 10, y: 10, w: 80, h: 2, stroke: "#111827", strokeWidth: 2 },
      "Line",
    ),
  image: () =>
    withCommon(
      {
        id: uuid(),
        type: "image",
        x: 20,
        y: 20,
        w: 80,
        h: 40,
        src: "",
        fit: "contain",
        bg: "#ffffff00",
        radius: 8,
      },
      "Image",
    ),
  dataBox: (dataKey) =>
    withCommon(
      {
        id: uuid(),
        type: "dataBox",
        dataKey,
        x: 20,
        y: 20,
        w: 200,
        h: 60,
        fontFamily: DEFAULT_FONT_FAMILY,
        fontSize: 18,
        fontWeight: 700,
        color: "#111827",
        align: "left",
        pad: 8,
        stroke: "#111827",
        strokeWidth: 1,
        radius: 10,
        bgMode: "auto",
        autoSize: true,
        autoSizeMin: 8,
        autoSizeMax: 72,
        wrap: true,
        stripeMm: 10,
      },
      "Data Box",
    ),
  dataImage: (dataKey) =>
    withCommon(
      {
        id: uuid(),
        type: "dataImage",
        dataKey,
        x: 20,
        y: 20,
        w: 100,
        h: 50,
        fit: "contain",
        bg: "#ffffff00",
        radius: 10,
      },
      "Data Image",
    ),
};

export default function App() {
  const [dpi, setDpi] = useState(96);
  const [preset, setPreset] = useState(PRESETS[1]);
  const [customSize, setCustomSize] = useState({ w: PRESETS[1].w, h: PRESETS[1].h });
  const [objects, setObjects] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [showGrid, setShowGrid] = useState(true);
  const [snap, setSnap] = useState(true);
  const [snapSize, setSnapSize] = useState(2);

  // Clipboard + context menu
  const [clipboard, setClipboard] = useState(null);
  const [menu, setMenu] = useState({ open: false, x: 0, y: 0 });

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

  const sizeMm = useMemo(
    () => (preset.name === "Custom…" ? customSize : { w: preset.w, h: preset.h }),
    [preset, customSize],
  );
  const sizePx = useMemo(
    () => ({ w: mmToPx(sizeMm.w, dpi), h: mmToPx(sizeMm.h, dpi) }),
    [sizeMm, dpi],
  );
  const snapPx = useMemo(() => (snap ? mmToPx(snapSize, dpi) : 1), [snap, snapSize, dpi]);

  const gridBg = useMemo(() => {
    if (!showGrid) return {};
    const step = mmToPx(5, dpi);
    const sub = mmToPx(1, dpi);
    return {
      backgroundImage: `linear-gradient(90deg, rgba(0,0,0,0.08) 1px, transparent 1px),
         linear-gradient(0deg, rgba(0,0,0,0.08) 1px, transparent 1px),
         linear-gradient(90deg, rgba(0,0,0,0.06) 1px, transparent 1px),
         linear-gradient(0deg, rgba(0,0,0,0.06) 1px, transparent 1px)`,
      backgroundSize: `${step}px ${step}px, ${step}px ${step}px, ${sub}px ${sub}px, ${sub}px ${sub}px`,
      backgroundPosition: `-1px -1px, -1px -1px, -1px -1px, -1px -1px`,
    };
  }, [showGrid, dpi]);

  // Load Google fonts used by current objects + wait until they are ready
  const WEIGHTS_TO_LOAD = ["400", "600", "700"];
  const [fontTick, setFontTick] = useState(0);
  useEffect(() => {
    const families = Array.from(
      new Set(
        objects
          .filter((o) => o.type === "text" || o.type === "dataBox")
          .map((o) => o.fontFamily)
          .filter(Boolean),
      ),
    );
    families.forEach(ensureFontLoaded);

    if (document.fonts?.load && families.length) {
      Promise.all(
        families.map((fam) => {
          const name = primaryFromFamily(fam);
          return Promise.all(WEIGHTS_TO_LOAD.map((w) => document.fonts.load(`${w} 16px '${name}'`)));
        }),
      )
        .then(() => setFontTick((t) => t + 1))
        .catch(() => {});
    }
  }, [objects]);

  // --------- CRUD helpers ---------
  const addObject = (obj) => {
    setObjects((o) => [...o, obj]);
    setSelectedId(obj.id);
  };
  const updateObject = (id, patch) =>
    setObjects((o) => o.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  const removeSelected = () => {
    if (!selectedId) return;
    setObjects((o) => o.filter((it) => it.id !== selectedId));
    setSelectedId(null);
  };

  const indexOfId = (id, arr = objects) => arr.findIndex((it) => it.id === id);
  const blockRangeForId = (id) => {
    const i = indexOfId(id);
    if (i === -1) return [0, 0];
    const grp = objects[i].group || "";
    if (!grp) return [i, i];
    // expand to contiguous block with same group
    let start = i,
      end = i;
    while (start - 1 >= 0 && (objects[start - 1].group || "") === grp) start--;
    while (end + 1 < objects.length && (objects[end + 1].group || "") === grp) end++;
    return [start, end];
  };
  const moveBlock = (start, end, toIndex) => {
    const arr = [...objects];
    const block = arr.splice(start, end - start + 1);
    const insertAt = toIndex > start ? toIndex - (end - start + 1) : toIndex;
    arr.splice(insertAt, 0, ...block);
    setObjects(arr);
  };
  const bringToFront = () => {
    if (!selectedId) return;
    const [s, e] = blockRangeForId(selectedId);
    moveBlock(s, e, objects.length);
  };
  const sendToBack = () => {
    if (!selectedId) return;
    const [s, e] = blockRangeForId(selectedId);
    moveBlock(s, e, 0);
  };
  const moveUp = () => {
    if (!selectedId) return;
    const [s, e] = blockRangeForId(selectedId);
    if (e >= objects.length - 1) return;
    moveBlock(s, e, e + 2);
  };
  const moveDown = () => {
    if (!selectedId) return;
    const [s, e] = blockRangeForId(selectedId);
    if (s <= 0) return;
    moveBlock(s, e, s - 1);
  };
  const duplicateSel = () => {
    if (!selectedId) return;
    setObjects((o) => {
      const idx = indexOfId(selectedId, o);
      if (idx === -1) return o;
      const copy = JSON.parse(JSON.stringify(o[idx]));
      copy.id = uuid();
      copy.x += 10;
      copy.y += 10; // nudge
      return [...o.slice(0, idx + 1), copy, ...o.slice(idx + 1)];
    });
  };

  // Copy / Paste helpers
  const copySelected = () => {
    if (!selectedId) return;
    const obj = objects.find((o) => o.id === selectedId);
    if (!obj) return;
    const copy = JSON.parse(JSON.stringify(obj));
    delete copy.id;
    setClipboard(copy);
  };

  const pasteClipboard = () => {
    if (!clipboard) return;
    const newObj = { ...JSON.parse(JSON.stringify(clipboard)), id: uuid() };
    // nudge into view and avoid negative
    newObj.x = clamp((newObj.x || 0) + 12, 0, Math.max(0, sizePx.w - (newObj.w || 1)));
    newObj.y = clamp((newObj.y || 0) + 12, 0, Math.max(0, sizePx.h - (newObj.h || 1)));
    addObject(newObj);
  };

  // Export/save/load
  const downloadDataUrl = (dataUrl, filename) => {
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = filename;
    a.click();
  };
  const exportPNG = async () => {
    if (!boardRef.current) return;
    try {
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      const scale = 300 / dpi;
      const dataUrl = await toPng(boardRef.current, {
        pixelRatio: scale,
        backgroundColor: "#ffffff",
        cacheBust: true,
      });
      downloadDataUrl(dataUrl, `label_${sizeMm.w}x${sizeMm.h}mm_${dpi}dpi.png`);
    } catch (e) {
      alert("Export failed: " + e.message);
    }
  };
  const exportSVG = async () => {
    if (!boardRef.current) return;
    try {
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      const dataUrl = await toSvg(boardRef.current, { cacheBust: true, backgroundColor: "#ffffff" });
      downloadDataUrl(dataUrl, `label_${sizeMm.w}x${sizeMm.h}mm.svg`);
    } catch (e) {
      alert("Export failed: " + e.message);
    }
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
        if (payload.objects) setObjects(payload.objects);
        if (payload.data) setData(payload.data);
        if (payload.sizeMm) setCustomSize(payload.sizeMm);
        if (payload.dpi) setDpi(payload.dpi);
        setPreset(PRESETS.find((p) => p.name === "Custom…") || PRESETS[0]);
      } catch (e) {
        alert("Failed to load: " + e.message);
      }
    };
    reader.readAsText(file);
  };

  // ----- Right-click menu targeting -----
  const getTopmostIdAt = (clientX, clientY) => {
    const board = boardRef.current;
    if (!board) return null;
    const rect = board.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    // last in array is top-most
    for (let i = objects.length - 1; i >= 0; i--) {
      const o = objects[i];
      if (o.visible === false) continue;
      if (x >= o.x && x <= o.x + o.w && y >= o.y && y <= o.y + o.h) {
        return o.id;
      }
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
    const handleEsc = (e) => {
      if (e.key === "Escape") closeMenu();
    };
    document.addEventListener("click", handleClick);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("click", handleClick);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  // ----- Keyboard shortcuts -----
  useEffect(() => {
    const onKeyDown = (e) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "c") {
        e.preventDefault();
        copySelected();
      }
      if (mod && e.key.toLowerCase() === "v") {
        e.preventDefault();
        pasteClipboard();
      }
      if (e.key === "Delete" || e.key === "Backspace") {
        if (selectedId) {
          e.preventDefault();
          removeSelected();
        }
      }
      if (mod && e.key === "]") {
        e.preventDefault();
        bringToFront();
      }
      if (mod && e.key === "[") {
        e.preventDefault();
        sendToBack();
      }
      if (mod && e.key.toLowerCase() === "arrowup") {
        e.preventDefault();
        moveUp();
      }
      if (mod && e.key.toLowerCase() === "arrowdown") {
        e.preventDefault();
        moveDown();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedId, objects]); // deps so it sees latest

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
      {/* Top bar */}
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
            {PRESETS.map((p) => (
              <option key={p.name} value={p.name}>
                {p.name}
              </option>
            ))}
          </select>

          {preset.name === "Custom…" && (
            <div className="flex items-center gap-2">
              <label className="text-sm">W (mm)</label>
              <input
                type="number"
                className="w-24 rounded border p-1"
                value={customSize.w}
                onChange={(e) =>
                  setCustomSize((s) => ({ ...s, w: clamp(Number(e.target.value || 0), 5, 1000) }))
                }
              />
              <label className="text-sm">H (mm)</label>
              <input
                type="number"
                className="w-24 rounded border p-1"
                value={customSize.h}
                onChange={(e) =>
                  setCustomSize((s) => ({ ...s, h: clamp(Number(e.target.value || 0), 5, 1000) }))
                }
              />
            </div>
          )}

          <label className="text-sm">Preview DPI</label>
          <input
            type="number"
            className="w-24 rounded border p-1"
            value={dpi}
            onChange={(e) => setDpi(clamp(Number(e.target.value || 1), 72, 300))}
          />
        </div>

        <div className="mx-2 h-6 w-px bg-gray-300" />

        {/* Basic objects */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            className="rounded bg-gray-900 px-3 py-2 text-white"
            onClick={() => addObject(DEFAULTS.text())}
          >
            Add Text
          </button>
          <button
            className="rounded bg-gray-900 px-3 py-2 text-white"
            onClick={() => addObject(DEFAULTS.rect())}
          >
            Add Rect
          </button>
          <button
            className="rounded bg-gray-900 px-3 py-2 text-white"
            onClick={() => addObject(DEFAULTS.line())}
          >
            Add Line
          </button>
          <button
            className="rounded bg-gray-900 px-3 py-2 text-white"
            onClick={() => addObject(DEFAULTS.image())}
          >
            Add Image
          </button>
          <span className="text-sm text-gray-500">(or drop an image onto the canvas)</span>
        </div>

        <div className="mx-2 h-6 w-px bg-gray-300" />

        {/* Data-bound shortcuts */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            className="rounded border px-3 py-2"
            onClick={() => addObject(DEFAULTS.dataBox("jobNumber"))}
          >
            + Job Number Box
          </button>
          <button
            className="rounded border px-3 py-2"
            onClick={() => addObject(DEFAULTS.dataBox("caseContentsText"))}
          >
            + Case Contents Box
          </button>
          <button
            className="rounded border px-3 py-2"
            onClick={() => addObject(DEFAULTS.dataBox("showDates"))}
          >
            + Show Dates Box
          </button>
          <button
            className="rounded border px-3 py-2"
            onClick={() => addObject(DEFAULTS.dataBox("department"))}
          >
            + Department Box
          </button>
          <button
            className="rounded border px-3 py-2"
            onClick={() => addObject(DEFAULTS.dataImage("gigLogoUrl"))}
          >
            + Gig Logo
          </button>
          <button
            className="rounded border px-3 py-2"
            onClick={() => addObject(DEFAULTS.dataImage("coloursoundLogoUrl"))}
          >
            + Coloursound Logo
          </button>
        </div>

        <div className="mx-2 h-6 w-px bg-gray-300" />

        <div className="flex items-center gap-2">
          <button className="rounded border px-3 py-2" onClick={saveJSON}>
            Save JSON
          </button>
          <label className="rounded border px-3 py-2">
            Load JSON
            <input
              type="file"
              className="hidden"
              accept="application/json"
              onChange={(e) => e.target.files?.[0] && loadJSON(e.target.files[0])}
            />
          </label>
          <button className="rounded border px-3 py-2" onClick={exportPNG}>
            Export PNG
          </button>
          <button className="rounded border px-3 py-2" onClick={exportSVG}>
            Export SVG
          </button>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={showGrid}
              onChange={(e) => setShowGrid(e.target.checked)}
            />{" "}
            Grid
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={snap} onChange={(e) => setSnap(e.target.checked)} /> Snap
          </label>
          {snap && (
            <label className="flex items-center gap-2 text-sm">
              Snap (mm)
              <input
                type="number"
                className="w-16 rounded border p-1"
                value={snapSize}
                onChange={(e) => setSnapSize(clamp(Number(e.target.value || 1), 1, 20))}
              />
            </label>
          )}
          <button className="rounded border px-3 py-2" onClick={sendToBack} disabled={!selectedId}>
            Send Back
          </button>
          <button className="rounded border px-3 py-2" onClick={bringToFront} disabled={!selectedId}>
            Bring Front
          </button>
          <button
            className="rounded border px-3 py-2 text-red-600"
            onClick={removeSelected}
            disabled={!selectedId}
          >
            Delete
          </button>
        </div>
      </div>

      {/* Workspace: LEFT (layers) — MIDDLE (canvas) — RIGHT (inspector+data) */}
      <div className="mx-auto grid max-w-[1600px] grid-cols-1 gap-4 p-4 md:grid-cols-[260px_1fr_360px]">
        {/* LEFT: Layers */}
        <aside className="max-h-[calc(100vh-140px)] overflow-auto rounded-xl border bg-white p-3 shadow">
          <h3 className="mb-2 text-lg font-semibold">Layers</h3>
          <LayersPanel
            objects={objects}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onToggleVisible={(id) =>
              updateObject(id, { visible: !(objects.find((o) => o.id === id)?.visible ?? true) })
            }
            onToggleLocked={(id) =>
              updateObject(id, { locked: !(objects.find((o) => o.id === id)?.locked ?? false) })
            }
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

            {/* Context Menu */}
            {menu.open && (
              <div
                style={{ position: "fixed", top: menu.y, left: menu.x, zIndex: 10000 }}
                className="min-w-[180px] overflow-hidden rounded-md border bg-white shadow-lg"
                onContextMenu={(e) => e.preventDefault()}
              >
                <MenuButton onClick={() => { copySelected(); closeMenu(); }} disabled={!selectedId}>
                  Copy
                </MenuButton>
                <MenuButton onClick={() => { pasteClipboard(); closeMenu(); }} disabled={!clipboard}>
                  Paste
                </MenuButton>
                <hr className="my-1 border-gray-200" />
                <MenuButton onClick={() => { duplicateSel(); closeMenu(); }} disabled={!selectedId}>
                  Duplicate
                </MenuButton>
                <MenuButton onClick={() => { removeSelected(); closeMenu(); }} disabled={!selectedId} danger>
                  Delete
                </MenuButton>
                <hr className="my-1 border-gray-200" />
                <MenuButton onClick={() => { moveUp(); closeMenu(); }} disabled={!selectedId}>
                  Move Up
                </MenuButton>
                <MenuButton onClick={() => { moveDown(); closeMenu(); }} disabled={!selectedId}>
                  Move Down
                </MenuButton>
                <MenuButton onClick={() => { bringToFront(); closeMenu(); }} disabled={!selectedId}>
                  Bring to Front
                </MenuButton>
                <MenuButton onClick={() => { sendToBack(); closeMenu(); }} disabled={!selectedId}>
                  Send to Back
                </MenuButton>
              </div>
            )}
          </div>

          <div className="mt-2 text-xs text-gray-500">
            Tip: right-click on the canvas for layer actions. Hold Shift while resizing corners to keep
            aspect (react-rnd).
          </div>
        </main>

        {/* RIGHT: Inspector + Data */}
        <aside className="flex max-h-[calc(100vh-140px)] flex-col gap-4 overflow-auto rounded-xl border bg-white p-3 shadow">
          <div>
            <h3 className="mb-2 text-lg font-semibold">Inspector</h3>
            {!selectedId && (
              <div className="text-sm text-gray-500">Select an object to edit its properties.</div>
            )}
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
            <p className="mb-2 text-xs text-gray-500">
              This simulates your database. Later we can swap this for a real API.
            </p>
            <DataEditor data={data} onChange={setData} DATA_KEYS={DATA_KEYS} />
          </div>
        </aside>
      </div>
    </div>
  );
}

// --- Small helper for menu items ---
function MenuButton({ children, onClick, disabled, danger }) {
  return (
    <button
      onClick={disabled ? undefined : onClick}
      className={`block w-full px-3 py-2 text-left text-sm ${
        disabled
          ? "cursor-not-allowed text-gray-300"
          : danger
          ? "text-red-600 hover:bg-red-50"
          : "hover:bg-gray-100"
      }`}
    >
      {children}
    </button>
  );
}
