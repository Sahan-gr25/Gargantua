"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";

type TiltCardProps = {
  children: ReactNode;
  className?: string;
  /** Max tilt in degrees */
  max?: number;
};

/**
 * 3D pointer-tilt card: nudges rotateX / rotateY toward the cursor and
 * exposes --mx / --my for a warm spotlight highlight.
 */
export default function TiltCard({ children, className = "", max = 5 }: TiltCardProps) {
  const ref = useRef<HTMLDivElement>(null);

  const handleMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = el.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / rect.width; // 0..1
    const ny = (event.clientY - rect.top) / rect.height;
    el.style.setProperty("--tilt-x", ((0.5 - ny) * max).toFixed(2));
    el.style.setProperty("--tilt-y", ((nx - 0.5) * max).toFixed(2));
    el.style.setProperty("--mx", `${event.clientX - rect.left}px`);
    el.style.setProperty("--my", `${event.clientY - rect.top}px`);
  };

  const handleLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--tilt-x", "0");
    el.style.setProperty("--tilt-y", "0");
  };

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={`tilt-card ${className}`.trim()}
    >
      {children}
    </div>
  );
}
