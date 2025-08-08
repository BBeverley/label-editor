// src/components/LayersPanel.jsx
import React from "react";

const TypeBadge = ({ type }) => {
  const map = { text: "TXT", rect: "RECT", line: "LINE", image: "IMG", dataBox: "DBOX", dataImage: "DIMG" };
  return (
    <span className="inline-block rounded bg-gray-200 px-1.5 py-0.5 text-[10px] font-semibold text-gray-700">
      {map[type] || type}
    </span>
  );
};

export default function LayersPanel({
  objects, selectedId, onSelect, onToggleVisible, onToggleLocked,
  moveUp, moveDown, bringToFront, sendToBack, duplicate, remove
}) {
  const list = [...objects].map((o) => ({ o })).reverse(); // top-most first
  return (
    <div className="rounded border">
      {list.length === 0 && (
        <div className="p-2 text-sm text-gray-500">No layers yet. Add something!</div>
      )}
      {list.map(({ o }) => (
        <div
          key={o.id}
          className={`flex items-center gap-2 border-b p-2 ${selectedId === o.id ? "bg-blue-50" : "bg-white"}`}
        >
          <button className="rounded px-1 text-xs" title={o.visible === false ? "Show" : "Hide"} onClick={() => onToggleVisible(o.id)}>
            {o.visible === false ? "👁️‍🗨️" : "👁️"}
          </button>
          <button className="rounded px-1 text-xs" title={o.locked ? "Unlock" : "Lock"} onClick={() => onToggleLocked(o.id)}>
            {o.locked ? "🔒" : "🔓"}
          </button>

          <button className="flex-1 truncate text-left" onClick={() => onSelect(o.id)}>
            <div className="flex items-center gap-2">
              <TypeBadge type={o.type} />
              <span className="truncate text-sm">
                {(o.name || "Layer")}{o.group ? ` — ${o.group}` : ""}
              </span>
            </div>
          </button>

          <div className="flex items-center gap-1">
            <button className="rounded border px-1 text-xs" title="Up" onClick={moveUp}>▲</button>
            <button className="rounded border px-1 text-xs" title="Down" onClick={moveDown}>▼</button>
            <button className="rounded border px-1 text-xs" title="Front" onClick={bringToFront}>⤴</button>
            <button className="rounded border px-1 text-xs" title="Back" onClick={sendToBack}>⤵</button>
            <button className="rounded border px-1 text-xs" title="Duplicate" onClick={duplicate}>⧉</button>
            <button className="rounded border px-1 text-xs text-red-600" title="Delete" onClick={remove}>✕</button>
          </div>
        </div>
      ))}
    </div>
  );
}
