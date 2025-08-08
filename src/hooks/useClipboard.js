// src/hooks/useClipboard.js
import React from "react";
import { v4 as uuid } from "uuid";
import { clamp } from "../utils/measure";


export default function useClipboard(objects, selectedId, addObject, sizePx) {
  const [clipboard, setClipboard] = React.useState(null);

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
    newObj.x = clamp((newObj.x || 0) + 12, 0, Math.max(0, sizePx.w - (newObj.w || 1)));
    newObj.y = clamp((newObj.y || 0) + 12, 0, Math.max(0, sizePx.h - (newObj.h || 1)));
    addObject(newObj);
  };

  return { clipboard, copySelected, pasteClipboard };
}
