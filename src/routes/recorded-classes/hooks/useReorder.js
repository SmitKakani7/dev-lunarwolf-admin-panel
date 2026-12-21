"use client";
import { useRef, useState } from "react";

function moveItem(list, from, to) {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

/**
 * Drag-and-drop ordering for one list. The drag starts from a handle, and
 * `move` gives keyboard and touch users the same result with buttons.
 */
export function useReorder(items, onReorder, isDisabled) {
  const fromRef = useRef(null);
  const [overIndex, setOverIndex] = useState(null);

  const move = (from, to) => {
    if (isDisabled || from === to || to < 0 || to >= items.length) return;
    onReorder(moveItem(items, from, to));
  };
  const clear = () => {
    fromRef.current = null;
    setOverIndex(null);
  };

  return {
    move,
    overIndex,
    getHandleProps: (index) => ({
      draggable: !isDisabled,
      onDragStart: (event) => {
        event.stopPropagation();
        fromRef.current = index;
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", String(index));
        const row = event.currentTarget.closest("[data-reorder-item]");
        if (row) event.dataTransfer.setDragImage(row, 16, 16);
      },
      onDragEnd: clear,
    }),
    // Only reacts to a drag that started in this same list.
    getItemProps: (index) => ({
      "data-reorder-item": true,
      onDragOver: (event) => {
        if (fromRef.current === null) return;
        event.preventDefault();
        event.stopPropagation();
        if (overIndex !== index) setOverIndex(index);
      },
      onDrop: (event) => {
        if (fromRef.current === null) return;
        event.preventDefault();
        event.stopPropagation();
        const from = fromRef.current;
        clear();
        move(from, index);
      },
    }),
  };
}
