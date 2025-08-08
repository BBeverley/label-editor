// src/components/Inspector.jsx
import React, { useEffect } from "react";
import { clamp } from "../utils/measure";
import { FONTS, DEFAULT_FONT_FAMILY, ensureFontLoaded } from "../utils/fonts";

const Row = ({ label, children }) => (
  <div className="mb-2 grid grid-cols-[160px_1fr] items-center gap-2">
    <label className="text-sm text-gray-600">{label}</label>
    <div>{children}</div>
  </div>
);

const NumberInput = ({ value, onChange, min = 0, max = 1000, step = 1 }) => (
  <input
    type="number"
    className="w-full rounded border p-1"
    value={value}
    onChange={(e) => onChange(clamp(Number(e.target.value || 0), min, max))}
    step={step}
  />
);

const ColorInput = ({ value, onChange }) => (
  <input
    type="color"
    className="h-8 w-full cursor-pointer rounded border"
    value={value}
    onChange={(e) => onChange(e.target.value)}
  />
);

function FontPicker({ value, onChange }) {
  useEffect(() => {
    FONTS.filter((f) => f.google).forEach((f) => ensureFontLoaded(f.family));
  }, []);
  const current = FONTS.find((f) => f.family === value) || FONTS[0];
  return (
    <select
      className="w-full rounded border p-1"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      style={{ fontFamily: current.family }}
    >
      {FONTS.map((f) => (
        <option key={f.label} value={f.family} style={{ fontFamily: f.family }}>
          {f.label}
        </option>
      ))}
    </select>
  );
}

export default function Inspector({ obj, onChange, DATA_KEYS }) {
  const showStripe =
    obj.type === "dataBox" &&
    (obj.dataKey === "caseContentsText" || obj.dataKey === "department") &&
    obj.bgMode === "auto";

  return (
    <div>
      <Row label="Type">
        <div className="rounded bg-gray-100 px-2 py-1 text-sm">{obj.type}</div>
      </Row>

      {(obj.type === "text" || obj.type === "dataBox") && (
        <Row label="Font Family">
          <FontPicker
            value={obj.fontFamily || DEFAULT_FONT_FAMILY}
            onChange={(fam) => onChange({ fontFamily: fam })}
          />
        </Row>
      )}

      {(obj.type === "dataBox" || obj.type === "dataImage") && (
        <Row label="Data Key">
          <select
            className="w-full rounded border p-1"
            value={obj.dataKey}
            onChange={(e) => onChange({ dataKey: e.target.value })}
          >
            {Object.entries(DATA_KEYS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label} ({k})
              </option>
            ))}
          </select>
        </Row>
      )}

      <Row label="Position (px)">
        <div className="flex gap-2">
          <NumberInput value={obj.x} onChange={(v) => onChange({ x: v })} />
          <NumberInput value={obj.y} onChange={(v) => onChange({ y: v })} />
        </div>
      </Row>

      <Row label="Size (px)">
        <div className="flex gap-2">
          <NumberInput value={obj.w} onChange={(v) => onChange({ w: v })} />
          <NumberInput value={obj.h} onChange={(v) => onChange({ h: v })} />
        </div>
      </Row>

      {(obj.type === "rect" ||
        obj.type === "image" ||
        obj.type === "dataImage" ||
        obj.type === "dataBox" ||
        obj.type === "text") && (
        <Row label="Corner Radius (px)">
          <NumberInput
            value={obj.radius ?? 0}
            onChange={(v) => onChange({ radius: v })}
            min={0}
            max={200}
          />
        </Row>
      )}

      {obj.type === "rect" && (
        <>
          <Row label="Fill">
            <ColorInput value={obj.fill} onChange={(v) => onChange({ fill: v })} />
          </Row>
          <Row label="Stroke">
            <ColorInput value={obj.stroke} onChange={(v) => onChange({ stroke: v })} />
          </Row>
          <Row label="Stroke W">
            <NumberInput
              value={obj.strokeWidth}
              onChange={(v) => onChange({ strokeWidth: v })}
              min={0}
              max={20}
            />
          </Row>
        </>
      )}

      {obj.type === "text" && (
        <>
          <Row label="Text">
            <textarea
              className="h-20 w-full rounded border p-2"
              value={obj.text}
              onChange={(e) => onChange({ text: e.target.value })}
            />
          </Row>
          <Row label="Background">
            <ColorInput value={obj.bg} onChange={(v) => onChange({ bg: v })} />
          </Row>
          <Row label="Border Color">
            <ColorInput value={obj.stroke} onChange={(v) => onChange({ stroke: v })} />
          </Row>
          <Row label="Border W">
            <NumberInput
              value={obj.strokeWidth ?? 0}
              onChange={(v) => onChange({ strokeWidth: v })}
              min={0}
              max={12}
            />
          </Row>
          <Row label="Auto-size text">
            <input
              type="checkbox"
              checked={!!obj.autoSize}
              onChange={(e) => onChange({ autoSize: e.target.checked })}
            />
          </Row>
          {obj.autoSize ? (
            <>
              <Row label="Auto min size">
                <NumberInput
                  value={obj.autoSizeMin ?? 8}
                  onChange={(v) => onChange({ autoSizeMin: v })}
                  min={4}
                  max={200}
                />
              </Row>
              <Row label="Auto max size">
                <NumberInput
                  value={obj.autoSizeMax ?? 72}
                  onChange={(v) => onChange({ autoSizeMax: v })}
                  min={8}
                  max={400}
                />
              </Row>
            </>
          ) : (
            <Row label="Font size">
              <NumberInput
                value={obj.fontSize}
                onChange={(v) => onChange({ fontSize: v })}
                min={8}
                max={200}
              />
            </Row>
          )}
          <Row label="Wrap text">
            <input
              type="checkbox"
              checked={obj.wrap ?? true}
              onChange={(e) => onChange({ wrap: e.target.checked })}
            />
          </Row>
          <Row label="Weight">
            <select
              className="w-full rounded border p-1"
              value={obj.fontWeight}
              onChange={(e) => onChange({ fontWeight: Number(e.target.value) })}
            >
              <option value={400}>Normal</option>
              <option value={600}>Semibold</option>
              <option value={700}>Bold</option>
            </select>
          </Row>
          <Row label="Align">
            <select
              className="w-full rounded border p-1"
              value={obj.align}
              onChange={(e) => onChange({ align: e.target.value })}
            >
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
            </select>
          </Row>
          <Row label="Text Color">
            <ColorInput value={obj.color} onChange={(v) => onChange({ color: v })} />
          </Row>
          <Row label="Padding">
            <NumberInput
              value={obj.pad ?? 8}
              onChange={(v) => onChange({ pad: v })}
              min={0}
              max={80}
            />
          </Row>
        </>
      )}

      {obj.type === "image" && (
        <>
          <Row label="Load Image">
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const src = URL.createObjectURL(file);
                onChange({ src });
              }}
            />
          </Row>
          <Row label="Fit">
            <select
              className="w-full rounded border p-1"
              value={obj.fit}
              onChange={(e) => onChange({ fit: e.target.value })}
            >
              <option value="contain">Contain</option>
              <option value="cover">Cover</option>
              <option value="fill">Fill</option>
              <option value="scale-down">Scale Down</option>
            </select>
          </Row>
          <Row label="Background">
            <ColorInput value={obj.bg} onChange={(v) => onChange({ bg: v })} />
          </Row>
        </>
      )}

      {obj.type === "dataImage" && (
        <>
          <Row label="Fit">
            <select
              className="w-full rounded border p-1"
              value={obj.fit}
              onChange={(e) => onChange({ fit: e.target.value })}
            >
              <option value="contain">Contain</option>
              <option value="cover">Cover</option>
              <option value="fill">Fill</option>
              <option value="scale-down">Scale Down</option>
            </select>
          </Row>
          <Row label="Background">
            <ColorInput value={obj.bg} onChange={(v) => onChange({ bg: v })} />
          </Row>
        </>
      )}

      {obj.type === "line" && (
        <>
          <Row label="Stroke">
            <ColorInput value={obj.stroke} onChange={(v) => onChange({ stroke: v })} />
          </Row>
          <Row label="Stroke W">
            <NumberInput
              value={obj.strokeWidth}
              onChange={(v) => onChange({ strokeWidth: v })}
              min={1}
              max={20}
            />
          </Row>
        </>
      )}

      {obj.type === "dataBox" && (
        <>
          <Row label="Auto-size text">
            <input
              type="checkbox"
              checked={!!obj.autoSize}
              onChange={(e) => onChange({ autoSize: e.target.checked })}
            />
          </Row>
          {obj.autoSize ? (
            <>
              <Row label="Auto min size">
                <NumberInput
                  value={obj.autoSizeMin ?? 8}
                  onChange={(v) => onChange({ autoSizeMin: v })}
                  min={4}
                  max={200}
                />
              </Row>
              <Row label="Auto max size">
                <NumberInput
                  value={obj.autoSizeMax ?? 72}
                  onChange={(v) => onChange({ autoSizeMax: v })}
                  min={8}
                  max={400}
                />
              </Row>
            </>
          ) : (
            <Row label="Font size">
              <NumberInput
                value={obj.fontSize}
                onChange={(v) => onChange({ fontSize: v })}
                min={8}
                max={200}
              />
            </Row>
          )}
          <Row label="Wrap text">
            <input
              type="checkbox"
              checked={obj.wrap ?? true}
              onChange={(e) => onChange({ wrap: e.target.checked })}
            />
          </Row>
          <Row label="Weight">
            <select
              className="w-full rounded border p-1"
              value={obj.fontWeight}
              onChange={(e) => onChange({ fontWeight: Number(e.target.value) })}
            >
              <option value={400}>Normal</option>
              <option value={600}>Semibold</option>
              <option value={700}>Bold</option>
            </select>
          </Row>
          <Row label="Align">
            <select
              className="w-full rounded border p-1"
              value={obj.align}
              onChange={(e) => onChange({ align: e.target.value })}
            >
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
            </select>
          </Row>
          <Row label="Text Color">
            <ColorInput value={obj.color} onChange={(v) => onChange({ color: v })} />
          </Row>
          <Row label="Padding">
            <NumberInput
              value={obj.pad ?? 8}
              onChange={(v) => onChange({ pad: v })}
              min={0}
              max={80}
            />
          </Row>
          <Row label="Stroke">
            <ColorInput value={obj.stroke} onChange={(v) => onChange({ stroke: v })} />
          </Row>
          <Row label="Stroke W">
            <NumberInput
              value={obj.strokeWidth}
              onChange={(v) => onChange({ strokeWidth: v })}
              min={0}
              max={12}
            />
          </Row>
          <Row label="BG Mode">
            <select
              className="w-full rounded border p-1"
              value={obj.bgMode}
              onChange={(e) => onChange({ bgMode: e.target.value })}
            >
              <option value="auto">Auto (from data)</option>
              <option value="custom">Custom Color</option>
            </select>
          </Row>
          {showStripe && (
            <Row label="Stripe Size (mm)">
              <NumberInput
                value={obj.stripeMm ?? 10}
                onChange={(v) => onChange({ stripeMm: v })}
                min={1}
                max={50}
              />
            </Row>
          )}
        </>
      )}
    </div>
  );
}
