'use client';

import React, { useEffect, useRef } from 'react';

type CursorMode = 'default' | 'pointer' | 'zoom' | 'hidden';

export default function CustomCursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    // Enable only on fine-pointer devices (desktop/laptop) and respect reduced motion
    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!isFinePointer || prefersReducedMotion) return;

    const dot = dotRef.current;
    const ring = ringRef.current;
    const label = labelRef.current;
    if (!dot || !ring || !label) return;

    document.body.classList.add('has-custom-cursor');

    let mouseX = -100;
    let mouseY = -100;
    let ringX = -100;
    let ringY = -100;
    let visible = false;
    let pressed = false;
    let mode: CursorMode = 'default';
    let rafId = 0;

    const updateDOMState = () => {
      dot.dataset.mode = mode;
      ring.dataset.mode = mode;
      dot.dataset.pressed = pressed ? 'true' : 'false';
      ring.dataset.pressed = pressed ? 'true' : 'false';
      dot.dataset.visible = visible && mode !== 'hidden' ? 'true' : 'false';
      ring.dataset.visible = visible && mode !== 'hidden' ? 'true' : 'false';

      if (mode === 'zoom') {
        label.textContent = 'VIEW';
      } else {
        label.textContent = '';
      }
    };

    const resolveMode = (target: EventTarget | null): CursorMode => {
      if (!(target instanceof Element)) return 'default';

      // Yield to native cursor on text inputs, 3D canvases, model-viewers, and iframes
      if (
        target.closest(
          'input, textarea, select, [contenteditable="true"], canvas, model-viewer, iframe, [data-cursor="native"]'
        )
      ) {
        return 'hidden';
      }

      // Custom explicit zoom/view targets or inspection cards
      if (
        target.closest(
          '[data-cursor="zoom"], [data-cursor="view"], .material-card-hover, .sequence-step-item'
        ) &&
        !target.closest('a, button, [role="button"]')
      ) {
        return 'zoom';
      }

      // Interactive elements
      if (
        target.closest(
          'a, button, [role="button"], .button, .text-link, summary, label[for], [data-cursor="pointer"]'
        )
      ) {
        return 'pointer';
      }

      return 'default';
    };

    const handleMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;

      if (!visible) {
        ringX = mouseX;
        ringY = mouseY;
        visible = true;
      }

      // Precision dot follows immediately with zero lag
      dot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;

      const nextMode = resolveMode(e.target);
      if (nextMode !== mode) {
        mode = nextMode;
      }
      updateDOMState();
    };

    const handleMouseDown = () => {
      pressed = true;
      updateDOMState();
    };

    const handleMouseUp = () => {
      pressed = false;
      updateDOMState();
    };

    const handleMouseLeave = () => {
      visible = false;
      updateDOMState();
    };

    const handleMouseEnter = () => {
      visible = true;
      updateDOMState();
    };

    const tick = () => {
      // Smooth architectural trailing interpolation
      const ease = 0.2;
      ringX += (mouseX - ringX) * ease;
      ringY += (mouseY - ringY) * ease;
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mousedown', handleMouseDown, { passive: true });
    window.addEventListener('mouseup', handleMouseUp, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);
    document.addEventListener('mouseenter', handleMouseEnter);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('mouseleave', handleMouseLeave);
      document.removeEventListener('mouseenter', handleMouseEnter);
      document.body.classList.remove('has-custom-cursor');
    };
  }, []);

  return (
    <>
      <div
        ref={ringRef}
        className="ace-cursor-ring"
        aria-hidden="true"
        data-mode="default"
        data-pressed="false"
        data-visible="false"
      >
        <span ref={labelRef} className="ace-cursor-label" />
      </div>
      <div
        ref={dotRef}
        className="ace-cursor-dot"
        aria-hidden="true"
        data-mode="default"
        data-pressed="false"
        data-visible="false"
      />
    </>
  );
}
