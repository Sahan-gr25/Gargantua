"use client";

import { useEffect, useRef } from "react";

/**
 * On-demand global motion layer:
 *  - [data-parallax="0.25"] -> scroll parallax
 *  - [data-depth="1"]       -> pointer parallax (fine-pointer desktop only)
 *  - subtle silver cursor glow on fine-pointer desktop
 *
 * Runs strictly on demand (scroll / pointer events) and stops its rAF loop
 * immediately once motion settles -> 0% idle CPU/GPU cost on mobile & desktop.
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
    if (reduced) return;

    const glow = glowRef.current;
    const items: Item[] = Array.from(
      document.querySelectorAll<HTMLElement>("[data-parallax], [data-depth]")
    )
      .map((el) => ({
        el,
        parallax: parseFloat(el.dataset.parallax ?? "0") || 0,
        depth: fine ? parseFloat(el.dataset.depth ?? "0") || 0 : 0,
        curX: 0,
        curY: 0,
        visible: true,
        last: "",
      }))
      .filter((it) => it.parallax !== 0 || it.depth !== 0);

    if (items.length === 0 && !fine) return;

    let raf = 0;
    let px = 0;
    let py = 0;
    let glowX = -1000;
    let glowY = -1000;
    let glowCurX = -1000;
    let glowCurY = -1000;
    let glowOn = false;
    let glowDirty = false;

    const wake = () => {
      if (!raf && !document.hidden) {
        raf = requestAnimationFrame(frame);
      }
    };

    const onPointer = (e: PointerEvent) => {
      if (!fine) return;
      px = (e.clientX / window.innerWidth) * 2 - 1;
      py = (e.clientY / window.innerHeight) * 2 - 1;
      if (glow) {
        glowX = e.clientX;
        glowY = e.clientY;
        if (!glowOn) {
          glowCurX = glowX;
          glowCurY = glowY;
          glowOn = true;
          glow.classList.add("is-on");
        }
        glowDirty = true;
      }
      wake();
    };

    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              entries.forEach((entry) => {
                const item = items.find((it) => it.el === entry.target);
                if (item) item.visible = entry.isIntersecting;
              });
              wake();
            },
            { rootMargin: "20% 0px 20% 0px" }
          )
        : null;
    if (io) items.forEach((it) => io.observe(it.el));

    const targets: { x: number; y: number }[] = items.map(() => ({ x: 0, y: 0 }));

    const frame = () => {
      raf = 0;
      if (document.hidden) return;

      const vh = window.innerHeight;
      let stillMoving = false;

      // Pass 1: reads (only visible elements)
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        let tx = 0;
        let ty = 0;
        if (it.visible) {
          if (it.parallax !== 0) {
            const rect = it.el.getBoundingClientRect();
            const centre = rect.top - it.curY + rect.height / 2;
            const progress = (centre - vh / 2) / vh;
            ty += -progress * it.parallax * 100;
          }
          if (it.depth !== 0) {
            tx += px * it.depth * 20;
            ty += py * it.depth * 20;
          }
        }
        targets[i].x = tx;
        targets[i].y = ty;
      }

      // Pass 2: damped writes
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        const t = targets[i];
        it.curX += (t.x - it.curX) * 0.14;
        it.curY += (t.y - it.curY) * 0.14;

        if (Math.abs(t.x - it.curX) < 0.08) it.curX = t.x;
        else stillMoving = true;

        if (Math.abs(t.y - it.curY) < 0.08) it.curY = t.y;
        else stillMoving = true;

        const val =
          it.curX === 0 && it.curY === 0
            ? ""
            : `${it.curX.toFixed(1)}px ${it.curY.toFixed(1)}px`;
        if (val !== it.last) {
          it.last = val;
          it.el.style.translate = val;
        }
      }

      if (glow && glowDirty) {
        glowCurX += (glowX - glowCurX) * 0.14;
        glowCurY += (glowY - glowCurY) * 0.14;
        glow.style.transform = `translate3d(${glowCurX.toFixed(1)}px, ${glowCurY.toFixed(1)}px, 0)`;
        if (Math.abs(glowCurX - glowX) < 0.6 && Math.abs(glowCurY - glowY) < 0.6) {
          glowDirty = false;
        } else {
          stillMoving = true;
        }
      }

      if (stillMoving) {
        raf = requestAnimationFrame(frame);
      }
    };

    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", wake, { passive: true });
    if (fine) window.addEventListener("pointermove", onPointer, { passive: true });
    wake();

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
      if (fine) window.removeEventListener("pointermove", onPointer);
      io?.disconnect();
    };
  }, []);

  return <div ref={glowRef} className="cursor-glow" aria-hidden="true" />;
}
