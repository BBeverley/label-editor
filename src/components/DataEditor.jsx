// src/components/DataEditor.jsx
import React from "react";

export default function DataEditor({ data, onChange, DATA_KEYS }) {
  const set = (k, v) => onChange({ ...data, [k]: v });
  return (
    <div className="space-y-2">
      {Object.entries(DATA_KEYS).map(([key, meta]) => (
        <div key={key} className="grid grid-cols-[180px_1fr] items-center gap-2">
          <label className="text-sm text-gray-700">{meta.label}</label>
          {meta.type === "text" && (
            <input className="w-full rounded border p-1" value={data[key] || ""} onChange={(e) => set(key, e.target.value)} />
          )}
          {meta.type === "image" && (
            <input className="w-full rounded border p-1" placeholder="https://example.com/logo.png" value={data[key] || ""} onChange={(e) => set(key, e.target.value)} />
          )}
          {meta.type === "colourpair" && (
            <input className="w-full rounded border p-1" placeholder="255,0,0 / 0,0,255" value={data[key] || ""} onChange={(e) => set(key, e.target.value)} />
          )}
        </div>
      ))}
      <div className="text-xs text-gray-500">
        Colour format: <code>R,G,B</code> for solid, or <code>R,G,B / R,G,B</code> for stripes (45°).
      </div>
    </div>
  );
}
