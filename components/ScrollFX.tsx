"use client";

import { useEffect, useRef } from "react";

/**
 * Global motion layer:
 *  - [data-parallax="0.25"] → scroll parallax (fraction of viewport height;
 *    negative values move the opposite way, larger = closer to the viewer)
 *  - [data-depth="1"]       → pointer parallax (multiples of ~22px, desktop only)
 *  - soft amber cursor glow that follows the pointer on fine-pointer devices
 * Respects prefers-reduced-motion and only animates elements near the viewport.
 */

type Item = {
  el: HTMLElement;
  parallax: number;
  depth: number;
  curX: number;
  curY: number;
  visible: boolean;
  last: string;
};

export default function ScrollFX() {
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    const glow = glowRef.current;
    const items: Item[] = Array.from(
      document.querySelectorAll<HTMLElement>("[data-parallax], [data-depth]")
    ).map((el) => ({
      el,
      parallax: parseFloat(el.dataset.parallax ?? "0") || 0,
      depth: parseFloat(el.dataset.depth ?? "0") || 0,
      curX: 0,
      curY: 0,
      visible: true,
      last: "",
    }));

    if (reduced || items.length === 0) {
      items.forEach((it) => {
        it.parallax = 0;
        it.depth = 0;
      });
    }

    let raf = 0;
    let px = 0;
    let py = 0;
    let glowX = -1000;
    let glowY = -1000;
    let glowOn = false;
    let glowDirty = false;

    const onPointer = (e: PointerEvent) => {
      px = (e.clientX / window.innerWidth) * 2 - 1;
      py = (e.clientY / window.innerHeight) * 2 - 1;
      if (glow && fine && !reduced) {
        glowX = e.clientX;
        glowY = e.clientY;
        glowDirty = true;
        if (!glowOn) {
          glowOn = true;
          glow.classList.add("is-on");
        }
      }
    };

    window.addEventListener("pointermove", onPointer, { passive: true });

    // Only animate elements that are near the viewport
    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              entries.forEach((entry) => {
                const item = items.find((it) => it.el === entry.target);
                if (item) item.visible = entry.isIntersecting;
              });
            },
            { rootMargin: "25% 0px 25% 0px" }
          )
        : null;
    if (io) items.forEach((it) => io.observe(it.el));

    const frame = () => {
      raf = requestAnimationFrame(frame);
      if (document.hidden) return;

      const vh = window.innerHeight;

      /* ---- pass 1: reads (no style writes yet, avoids layout thrash) ---- */
      const targets: { x: number; y: number }[] = new Array(items.length);
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        let tx = 0;
        let ty = 0;
        if (it.visible) {
          if (it.parallax !== 0) {
            const rect = it.el.getBoundingClientRect();
            // rect includes our own translate — strip it to get layout position
            const centre = rect.top - it.curY + rect.height / 2;
            const progress = (centre - vh / 2) / vh; // ~ -1 … 1
            ty += -progress * it.parallax * 110;
          }
          if (it.depth !== 0 && fine) {
            tx += px * it.depth * 22;
            ty += py * it.depth * 22;
          }
        }
        targets[i] = { x: tx, y: ty };
      }

      /* ---- pass 2: damped writes ---- */
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        const t = targets[i];
        it.curX += (t.x - it.curX) * 0.11;
        it.curY += (t.y - it.curY) * 0.11;
        if (Math.abs(t.x - it.curX) < 0.03) it.curX = t.x;
        if (Math.abs(t.y - it.curY) < 0.03) it.curY = t.y;

        const val =
          it.curX === 0 && it.curY === 0
            ? ""
            : `${it.curX.toFixed(2)}px ${it.curY.toFixed(2)}px`;
        if (val !== it.last) {
          it.last = val;
          it.el.style.translate = val;
        }
      }

      if (glow && glowDirty) {
        const cur = glow.dataset;
        const cx = cur.x !== undefined ? parseFloat(cur.x) : glowX;
        const cy = cur.y !== undefined ? parseFloat(cur.y) : glowY;
        const nx = cx + (glowX - cx) * 0.12;
        const ny = cy + (glowY - cy) * 0.12;
        cur.x = String(nx);
        cur.y = String(ny);
        glow.style.transform = `translate3d(${nx.toFixed(1)}px, ${ny.toFixed(1)}px, 0)`;
        if (Math.abs(nx - glowX) < 0.5 && Math.abs(ny - glowY) < 0.5) glowDirty = false;
      }
    };

    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPointer);
      io?.disconnect();
    };
  }, []);

  return <div ref={glowRef} className="cursor-glow" aria-hidden="true" />;
}
