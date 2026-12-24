import { useState, useRef, useEffect, useCallback } from 'react';

/**
 * Reusable 2-second hold-to-reorder hook for both vertical song lists and responsive playlist grids.
 * After holding an item for `holdDuration` ms (default 2000ms), it highlights and smoothly slides
 * up/down (or across grid slots) with pointer/touch tracking.
 */
export const useHoldToReorder = ({ itemCount, onReorder, holdDuration = 2000 }) => {
  const [activeIndex, setActiveIndex] = useState(null);
  const [hoverIndex, setHoverIndex] = useState(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  const itemRefs = useRef([]);
  const rectsRef = useRef([]);
  const holdTimerRef = useRef(null);
  const startPosRef = useRef({ x: 0, y: 0 });
  const activeIdxRef = useRef(null);
  const hoverIdxRef = useRef(null);
  const justDraggedRef = useRef(false);

  const clearHoldTimer = useCallback(() => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  }, []);

  const resetDrag = useCallback(() => {
    clearHoldTimer();
    activeIdxRef.current = null;
    hoverIdxRef.current = null;
    rectsRef.current = [];
    setActiveIndex(null);
    setHoverIndex(null);
    setDragOffset({ x: 0, y: 0 });
  }, [clearHoldTimer]);

  // Prevent touch scrolling while actively dragging
  useEffect(() => {
    if (activeIndex === null) return;

    const handleTouchMove = (e) => {
      if (activeIdxRef.current !== null) {
        e.preventDefault();
      }
    };

    const handlePointerMove = (e) => {
      if (activeIdxRef.current === null) return;
      const dx = e.clientX - startPosRef.current.x;
      const dy = e.clientY - startPosRef.current.y;
      setDragOffset({ x: dx, y: dy });

      // Find which slot center is closest / contains the pointer
      const rects = rectsRef.current;
      if (!rects || rects.length === 0) return;

      let target = hoverIdxRef.current;
      // First check direct hit inside any snapshot rect
      for (let i = 0; i < rects.length; i++) {
        const r = rects[i];
        if (!r) continue;
        if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
          target = i;
          break;
        }
      }

      // If pointer is outside rects (e.g. gap or edge), pick nearest center
      if (target === hoverIdxRef.current) {
        let bestDist = Infinity;
        for (let i = 0; i < rects.length; i++) {
          const r = rects[i];
          if (!r) continue;
          const cx = r.left + r.width / 2;
          const cy = r.top + r.height / 2;
          const dist = Math.hypot(e.clientX - cx, e.clientY - cy);
          if (dist < bestDist) {
            bestDist = dist;
            target = i;
          }
        }
      }

      if (typeof target === 'number' && target >= 0 && target < itemCount && target !== hoverIdxRef.current) {
        hoverIdxRef.current = target;
        setHoverIndex(target);
      }
    };

    const handlePointerEnd = () => {
      const from = activeIdxRef.current;
      const to = hoverIdxRef.current;
      resetDrag();
      if (from !== null && to !== null && from !== to && typeof onReorder === 'function') {
        onReorder(from, to);
      }
      setTimeout(() => {
        justDraggedRef.current = false;
      }, 180);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerEnd);
    window.addEventListener('pointercancel', handlePointerEnd);
    window.addEventListener('touchmove', handleTouchMove, { passive: false });

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerEnd);
      window.removeEventListener('pointercancel', handlePointerEnd);
      window.removeEventListener('touchmove', handleTouchMove);
    };
  }, [activeIndex, itemCount, onReorder, resetDrag]);

  // Cancel pending 2s hold if user moves finger/mouse to scroll before 2s completes
  useEffect(() => {
    const handlePreDragMove = (e) => {
      if (activeIdxRef.current !== null || !holdTimerRef.current) return;
      const dist = Math.hypot(e.clientX - startPosRef.current.x, e.clientY - startPosRef.current.y);
      if (dist > 12) {
        clearHoldTimer();
      }
    };

    const handlePreDragEnd = () => {
      if (activeIdxRef.current === null) {
        clearHoldTimer();
      }
    };

    window.addEventListener('pointermove', handlePreDragMove);
    window.addEventListener('pointerup', handlePreDragEnd);
    window.addEventListener('pointercancel', handlePreDragEnd);
    return () => {
      window.removeEventListener('pointermove', handlePreDragMove);
      window.removeEventListener('pointerup', handlePreDragEnd);
      window.removeEventListener('pointercancel', handlePreDragEnd);
    };
  }, [clearHoldTimer]);

  useEffect(() => () => clearHoldTimer(), [clearHoldTimer]);

  const getItemProps = (index) => {
    const isDraggingThis = activeIndex === index;
    const isAnyDragging = activeIndex !== null;

    let style = undefined;
    if (isAnyDragging) {
      if (isDraggingThis) {
        style = {
          transform: `translate3d(${dragOffset.x}px, ${dragOffset.y}px, 0) scale(1.02)`,
          zIndex: 40,
          transition: 'box-shadow 150ms ease',
          touchAction: 'none',
        };
      } else {
        const rects = rectsRef.current;
        let dx = 0;
        let dy = 0;
        if (rects[index]) {
          if (activeIndex < hoverIndex && index > activeIndex && index <= hoverIndex && rects[index - 1]) {
            dx = rects[index - 1].left - rects[index].left;
            dy = rects[index - 1].top - rects[index].top;
          } else if (activeIndex > hoverIndex && index >= hoverIndex && index < activeIndex && rects[index + 1]) {
            dx = rects[index + 1].left - rects[index].left;
            dy = rects[index + 1].top - rects[index].top;
          }
        }
        style = {
          transform: `translate3d(${dx}px, ${dy}px, 0)`,
          transition: 'transform 200ms cubic-bezier(0.2, 0.8, 0.2, 1)',
        };
      }
    }

    return {
      ref: (el) => {
        itemRefs.current[index] = el;
      },
      style,
      onPointerDown: (e) => {
        if (e.button === 2) return;
        if (e.target.closest('button, a, input, select, textarea')) return;

        clearHoldTimer();
        startPosRef.current = { x: e.clientX, y: e.clientY };

        holdTimerRef.current = setTimeout(() => {
          holdTimerRef.current = null;
          rectsRef.current = itemRefs.current
            .slice(0, itemCount)
            .map((el) => (el ? el.getBoundingClientRect() : null));
          activeIdxRef.current = index;
          hoverIdxRef.current = index;
          justDraggedRef.current = true;
          setActiveIndex(index);
          setHoverIndex(index);
          setDragOffset({ x: 0, y: 0 });
          if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
            try {
              navigator.vibrate(40);
            } catch (err) {}
          }
        }, holdDuration);
      },
      onClickCapture: (e) => {
        if (justDraggedRef.current) {
          e.preventDefault();
          e.stopPropagation();
        }
      },
      onContextMenu: (e) => {
        if (activeIdxRef.current !== null || justDraggedRef.current) {
          e.preventDefault();
        }
      },
    };
  };

  return {
    activeIndex,
    hoverIndex,
    isDragging: activeIndex !== null,
    getItemProps,
  };
};

export default useHoldToReorder;
