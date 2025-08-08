// src/hooks/useLayerOrdering.js
export default function useLayerOrdering(objects, setObjects, selectedId) {
  const indexOfId = (id, arr = objects) => arr.findIndex((it) => it.id === id);

  const blockRangeForId = (id) => {
    const i = indexOfId(id);
    if (i === -1) return [0, 0];
    const grp = objects[i].group || "";
    if (!grp) return [i, i];
    let start = i, end = i;
    while (start - 1 >= 0 && (objects[start - 1].group || "") === grp) start--;
    while (end + 1 < objects.length && (objects[end + 1].group || "") === grp) end++;
    return [start, end];
  };

  const moveBlock = (start, end, toIndex) => {
    setObjects((prev) => {
      const arr = [...prev];
      const block = arr.splice(start, end - start + 1);
      const insertAt = toIndex > start ? toIndex - (end - start + 1) : toIndex;
      arr.splice(insertAt, 0, ...block);
      return arr;
    });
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
      copy.id = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}_${Math.random()}`;
      copy.name = (copy.name || "Layer") + " copy";
      copy.x += 10; copy.y += 10;
      return [...o.slice(0, idx + 1), copy, ...o.slice(idx + 1)];
    });
  };

  return {
    indexOfId, blockRangeForId, moveBlock,
    bringToFront, sendToBack, moveUp, moveDown, duplicateSel,
  };
}
