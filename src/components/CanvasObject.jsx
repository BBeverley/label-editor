// src/components/CanvasObject.jsx
import React, { useMemo } from "react";
import { Rnd } from "react-rnd";
import { mmToPx, clamp, fitFontSizeToBox } from "../utils/measure";
import { twoColourBg } from "../utils/color";
import { DEFAULT_FONT_FAMILY } from "../utils/fonts";

export default function CanvasObject({
  obj, isSelected, onSelect, onChange,
  bounds, snap, snapPx, zIndex, data, dpi, fontTick
}) {
  const enable = useMemo(() => ({
    top: true, right: true, bottom: true, left: true,
    topRight: true, bottomRight: true, bottomLeft: true, topLeft: true
  }), []);
  const roundSnap = (v) => (snap ? Math.round(v / snapPx) * snapPx : v);

  const getDataVal = (key) => (key ? data[key] : undefined);

  const computedBg = () => {
    if (obj.type !== "dataBox") return undefined;
    if (obj.bgMode === "custom") return obj.bg || "transparent";
    const stripePx = mmToPx(obj.stripeMm ?? 10, dpi);
    if (obj.dataKey === "caseContentsText") return twoColourBg(getDataVal("caseColours"), stripePx);
    if (obj.dataKey === "department") return twoColourBg(getDataVal("departmentColours"), stripePx);
    return "#ffffff00";
  };

  const textForObj = () => {
    if (obj.type === "text") return obj.text || "";
    if (obj.type === "dataBox") {
      const map = {
        jobNumber: getDataVal("jobNumber"),
        caseContentsText: getDataVal("caseContentsText"),
        showDates: getDataVal("showDates"),
        department: getDataVal("department"),
      };
      return map[obj.dataKey] ?? "";
    }
    return "";
  };

  const shouldAuto = (obj.type === "text" || obj.type === "dataBox") ? !!obj.autoSize : false;
  const fittedFont = useMemo(() => {
    if (!shouldAuto) return obj.fontSize;
    const maxS = clamp(obj.autoSizeMax ?? 72, 6, 400);
    const minS = clamp(obj.autoSizeMin ?? 6, 4, maxS);
    return fitFontSizeToBox({
      text: textForObj(),
      fontFamily: obj.fontFamily || DEFAULT_FONT_FAMILY,
      fontWeight: obj.fontWeight || 600,
      maxSize: maxS,
      minSize: minS,
      boxW: obj.w,
      boxH: obj.h,
      pad: obj.pad ?? 8,
      wrap: obj.wrap ?? true,
    });
  }, [
    obj.w, obj.h, obj.fontWeight, obj.pad, obj.autoSize, obj.autoSizeMax, obj.autoSizeMin,
    obj.text, obj.wrap, obj.fontFamily, data, fontTick
  ]);

  const commonBoxStyle = { borderRadius: obj.radius ?? 0, overflow: "hidden" };

  return (
    <Rnd
      size={{ width: obj.w, height: obj.h }}
      position={{ x: obj.x, y: obj.y }}
      bounds="parent"
      disableDragging={!!obj.locked}
      onDragStart={onSelect}
      onResizeStart={onSelect}
      enableResizing={obj.locked
        ? { top:false,right:false,bottom:false,left:false,topRight:false,bottomRight:false,bottomLeft:false,topLeft:false }
        : enable}
      onDragStop={(e, d) => {
        onChange({
          x: clamp(roundSnap(d.x), 0, bounds.width - obj.w),
          y: clamp(roundSnap(d.y), 0, bounds.height - obj.h),
        });
      }}
      onResizeStop={(e, dir, ref, delta, pos) => {
        const newW = clamp(roundSnap(parseInt(ref.style.width, 10)), 1, bounds.width - pos.x);
        const newH = clamp(roundSnap(parseInt(ref.style.height, 10)), 1, bounds.height - pos.y);
        onChange({ x: roundSnap(pos.x), y: roundSnap(pos.y), w: newW, h: newH });
      }}
      style={{
        zIndex: 10 + zIndex,
        border: isSelected ? "1px dashed #2563eb" : "1px solid transparent",
        userSelect: "none",
      }}
    >
      <div className="h-full w-full" onMouseDown={onSelect}>
        {obj.type === "rect" && (
          <div className="h-full w-full"
               style={{ ...commonBoxStyle, background: obj.fill, border: `${obj.strokeWidth}px solid ${obj.stroke}` }} />
        )}

        {obj.type === "text" && (
          <div className="h-full w-full" style={{
            ...commonBoxStyle,
            background: obj.bg,
            border: `${obj.strokeWidth}px solid ${obj.stroke}`,
            color: obj.color,
            fontFamily: obj.fontFamily || DEFAULT_FONT_FAMILY,
            fontSize: shouldAuto ? fittedFont : obj.fontSize,
            fontWeight: obj.fontWeight,
            display: "flex",
            alignItems: "center",
            justifyContent: obj.align === "left" ? "flex-start" : obj.align === "center" ? "center" : "flex-end",
            padding: obj.pad ?? 8,
            whiteSpace: (obj.wrap ?? true) ? "pre-wrap" : "nowrap",
            wordBreak: (obj.wrap ?? true) ? "break-word" : "normal",
            overflow: "hidden",
            textOverflow: (obj.wrap ?? true) ? "clip" : "ellipsis",
            textAlign: obj.align,
            lineHeight: 1.2,
          }}>
            {obj.text}
          </div>
        )}

        {obj.type === "line" && (
          <div className="h-full w-full" style={{ background: obj.stroke, height: obj.h, width: obj.w }} />
        )}

        {obj.type === "image" && (
          <div className="h-full w-full" style={{ ...commonBoxStyle, background: obj.bg }}>
            {obj.src
              ? <img src={obj.src} alt="" className="h-full w-full" style={{ objectFit: obj.fit }} />
              : <div className="flex h-full w-full items-center justify-center text-xs text-gray-500">Drop/Load Image</div>}
          </div>
        )}

        {obj.type === "dataImage" && (
          <div className="h-full w-full" style={{ ...commonBoxStyle, background: obj.bg }}>
            {getDataVal(obj.dataKey)
              ? <img src={getDataVal(obj.dataKey)} alt={obj.dataKey} className="h-full w-full" style={{ objectFit: obj.fit }} />
              : <div className="flex h-full w-full items-center justify-center text-xs text-gray-500">Bind a URL in Data panel</div>}
          </div>
        )}

        {obj.type === "dataBox" && (
          <div className="h-full w-full" style={{
            ...commonBoxStyle,
            background: computedBg(),
            border: `${obj.strokeWidth}px solid ${obj.stroke}`,
            color: obj.color,
            fontFamily: obj.fontFamily || DEFAULT_FONT_FAMILY,
            fontSize: shouldAuto ? fittedFont : obj.fontSize,
            fontWeight: obj.fontWeight,
            display: "flex",
            alignItems: "center",
            justifyContent: obj.align === "left" ? "flex-start" : obj.align === "center" ? "center" : "flex-end",
            padding: obj.pad ?? 8,
            whiteSpace: (obj.wrap ?? true) ? "pre-wrap" : "nowrap",
            wordBreak: (obj.wrap ?? true) ? "break-word" : "normal",
            overflow: "hidden",
            textOverflow: (obj.wrap ?? true) ? "clip" : "ellipsis",
            textAlign: obj.align,
            lineHeight: 1.2,
          }}>
            {(() => {
              const map = {
                jobNumber: data.jobNumber,
                caseContentsText: data.caseContentsText,
                showDates: data.showDates,
                department: data.department,
              };
              return map[obj.dataKey] ?? `Unbound: ${obj.dataKey}`;
            })()}
          </div>
        )}
      </div>
    </Rnd>
  );
}
