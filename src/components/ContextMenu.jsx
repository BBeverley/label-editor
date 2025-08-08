// src/components/ContextMenu.jsx
import React, { useEffect } from "react";

function MenuItem({ label, onClick, disabled }) {
  return (
    <button
      className={`w-full px-3 py-1 text-left text-sm hover:bg-gray-100 ${
        disabled ? "opacity-40 cursor-not-allowed" : ""
      }`}
      onClick={onClick}
      disabled={disabled}
    >
      {label}
    </button>
  );
}

export default function ContextMenu({
  menu,              // { visible: bool, x: number, y: number }
  closeMenu,

  // availability flags
  canCopy = false,
  canPaste = false,
  canMoveUp = false,
  canMoveDown = false,
  canBringToFront = false,
  canSendToBack = false,

  // actions
  onCopy,
  onPaste,
  onDuplicate,
  onDelete,
  onMoveUp,
  onMoveDown,
  onBringToFront,
  onSendToBack,
}) {
  const { visible, x, y } = menu || {};

  // Close on escape / click elsewhere
  useEffect(() => {
    if (!visible) return;
    const onEsc = (e) => e.key === "Escape" && closeMenu?.();
    const onClickAway = () => closeMenu?.();
    window.addEventListener("keydown", onEsc);
    window.addEventListener("mousedown", onClickAway);
    return () => {
      window.removeEventListener("keydown", onEsc);
      window.removeEventListener("mousedown", onClickAway);
    };
  }, [visible, closeMenu]);

  if (!visible) return null;

  return (
    <div
      className="fixed z-[9999]"
      style={{ left: x, top: y }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="min-w-[180px] overflow-hidden rounded border bg-white shadow-lg">
        <MenuItem label="Copy" onClick={() => { onCopy?.(); closeMenu?.(); }} disabled={!canCopy} />
        <MenuItem label="Paste" onClick={() => { onPaste?.(); closeMenu?.(); }} disabled={!canPaste} />
        <MenuItem label="Duplicate" onClick={() => { onDuplicate?.(); closeMenu?.(); }} disabled={!canCopy} />
        <MenuItem label="Delete" onClick={() => { onDelete?.(); closeMenu?.(); }} disabled={!canCopy} />
        <div className="my-1 h-px bg-gray-200" />
        <MenuItem label="Bring to Front" onClick={() => { onBringToFront?.(); closeMenu?.(); }} disabled={!canBringToFront} />
        <MenuItem label="Send to Back" onClick={() => { onSendToBack?.(); closeMenu?.(); }} disabled={!canSendToBack} />
        <MenuItem label="Move Up" onClick={() => { onMoveUp?.(); closeMenu?.(); }} disabled={!canMoveUp} />
        <MenuItem label="Move Down" onClick={() => { onMoveDown?.(); closeMenu?.(); }} disabled={!canMoveDown} />
      </div>
    </div>
  );
}
