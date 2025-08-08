// src/hooks/useClipboard.js
import { useEffect, useRef } from "react";

// In-memory fallback clipboard if navigator.clipboard is unavailable/blocked.
let memoryClipboard = null;

function isEditableTarget(t) {
  if (!t) return false;
  const tag = (t.tagName || "").toLowerCase();
  if (tag === "input" || tag === "textarea") return true;
  if (t.isContentEditable) return true;
  return false;
}

/**
 * useClipboard
 * Wires up copy/paste/duplicate/delete and keyboard shortcuts.
 *
 * Required props:
 * - selectedId
 * - setSelectedId
 * - objects
 * - setObjects
 * - indexOfId(id)
 * - blockRangeForId(id)
 * - duplicateSel()   (optional; we provide a default)
 * - removeSelected() (optional; we provide a default)
 */
export default function useClipboard({
  selectedId,
  setSelectedId,
  objects,
  setObjects,
  indexOfId,
  blockRangeForId,
  duplicateSel,
  removeSelected,
}) {
  const lastCopiedRef = useRef(null);

  // Default duplicate/remove if not provided
  const _duplicateSel = duplicateSel ?? (() => {
    if (!selectedId) return;
    setObjects((o) => {
      const idx = indexOfId(selectedId, o);
      if (idx === -1) return o;
      const copy = JSON.parse(JSON.stringify(o[idx]));
      copy.id = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}_${Math.random()}`;
      copy.x += 10; copy.y += 10;
      const out = [...o.slice(0, idx + 1), copy, ...o.slice(idx + 1)];
      return out;
    });
  });

  const _removeSelected = removeSelected ?? (() => {
    if (!selectedId) return;
    setObjects((o) => o.filter((it) => it.id !== selectedId));
    setSelectedId(null);
  });

  const getSelectedBlock = () => {
    if (!selectedId) return null;
    const [s, e] = blockRangeForId(selectedId);
    if (s == null || e == null) return null;
    return { start: s, end: e, items: objects.slice(s, e + 1) };
  };

  const onCopy = async () => {
    const block = getSelectedBlock();
    if (!block) return;
    const payload = {
      kind: "label-editor-objects",
      version: 1,
      items: block.items,
    };
    const text = JSON.stringify(payload);
    try {
      await navigator.clipboard.writeText(text);
      lastCopiedRef.current = payload;
      memoryClipboard = payload; // also keep fallback updated
    } catch {
      // Fallback to memory only
      lastCopiedRef.current = payload;
      memoryClipboard = payload;
    }
  };

  const onPaste = async () => {
    let parsed = null;

    // Try system clipboard
    try {
      const txt = await navigator.clipboard.readText();
      if (txt) parsed = JSON.parse(txt);
    } catch {
      // Ignore — we’ll try memory next
    }

    // Fallback to memory
    if (!parsed && memoryClipboard) parsed = memoryClipboard;

    if (!parsed || parsed.kind !== "label-editor-objects" || !Array.isArray(parsed.items)) return;

    // Create new IDs + nudge
    const pasted = parsed.items.map((it) => {
      const n = JSON.parse(JSON.stringify(it));
      n.id = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}_${Math.random()}`;
      n.x = (n.x || 0) + 10;
      n.y = (n.y || 0) + 10;
      return n;
    });

    setObjects((o) => [...o, ...pasted]);
    setSelectedId(pasted[pasted.length - 1]?.id || null);
  };

  const onCut = async () => {
    await onCopy();
    _removeSelected();
  };

  const onDuplicate = () => _duplicateSel();
  const onDelete = () => _removeSelected();

  const onMoveUp = (moveUpFn) => moveUpFn && moveUpFn();
  const onMoveDown = (moveDownFn) => moveDownFn && moveDownFn();
  const onBringToFront = (bringToFrontFn) => bringToFrontFn && bringToFrontFn();
  const onSendToBack = (sendToBackFn) => sendToBackFn && sendToBackFn();

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e) => {
      const target = e.target;
      const meta = e.metaKey || e.ctrlKey;

      // Don't hijack shortcuts while typing in inputs/textareas
      if (isEditableTarget(target)) return;

      // Copy / Cut / Paste
      if (meta && e.key.toLowerCase() === "c") {
        e.preventDefault();
        onCopy();
      } else if (meta && e.key.toLowerCase() === "x") {
        e.preventDefault();
        onCut();
      } else if (meta && e.key.toLowerCase() === "v") {
        e.preventDefault();
        onPaste();
      }

      // Delete
      if (e.key === "Delete" || e.key === "Backspace") {
        if (selectedId) {
          e.preventDefault();
          onDelete();
        }
      }
    };

    window.addEventListener("keydown", handler, { capture: true });
    return () => window.removeEventListener("keydown", handler, { capture: true });
  }, [selectedId, objects]); // eslint-disable-line react-hooks/exhaustive-deps

  return {
    onCopy,
    onPaste,
    onCut,
    onDuplicate,
    onDelete,
    onMoveUp,
    onMoveDown,
    onBringToFront,
    onSendToBack,
  };
}
