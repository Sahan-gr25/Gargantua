"use client";

import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { Confirmation, ContactControls } from "./ContactControls";
import { useContactForm } from "./useContactForm";
import styles from "./QuickContact.module.css";

const storageKey = "gargantua.quickContact.position";
const home = { x: 1, y: 1 };
const clamp = (n: number, max = 1) => Math.max(0, Math.min(n, max));

function readPosition() {
  try {
    const p = JSON.parse(localStorage.getItem(storageKey) || "null");
    if (Number.isFinite(p?.x) && Number.isFinite(p?.y)) {
      return { x: clamp(p.x), y: clamp(p.y) };
    }
  } catch { /* Storage may be disabled. */ }
  return home;
}

const fields = [
  { name: "name", label: "Name", placeholder: "Your name" },
  { name: "email", label: "Email", placeholder: "you@example.com" },
  { name: "message", label: "Message", placeholder: "How can we help?" },
] as const;

export default function QuickContact() {
  const area = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDialogElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; start: typeof home } | null>(null);
  const moved = useRef(false);
  const [position, setPosition] = useState(home);
  const [open, setOpen] = useState(false);
  const [dockedHidden, setDockedHidden] = useState(true);
  const form = useContactForm("widget");
  const { errors, clearError, fieldProps } = form;

  useLayoutEffect(() => setPosition(readPosition()), []);

  // Keep the floating contact button out of the way: hidden over the Hero,
  // the main Contact section and the Footer so it never covers key content/CTAs.
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") {
      setDockedHidden(false);
      return;
    }
    const targets = [
      { key: "hero", el: document.querySelector<HTMLElement>(".hero") },
      { key: "contact", el: document.querySelector<HTMLElement>("#contact") },
      { key: "footer", el: document.querySelector<HTMLElement>("footer.footer") },
    ].filter((t): t is { key: string; el: HTMLElement } => t.el !== null);
    if (targets.length === 0) {
      setDockedHidden(false);
      return;
    }
    // Assume the hero occupies the first screen until observers report in.
    const visible: Record<string, boolean> = { hero: true, contact: false, footer: false };
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const key = (entry.target as HTMLElement).dataset.quickZone;
          if (key) visible[key] = entry.isIntersecting;
        });
        setDockedHidden(Boolean(visible.hero || visible.contact || visible.footer));
      },
      { threshold: 0 }
    );
    targets.forEach(({ key, el }) => {
      el.dataset.quickZone = key;
      io.observe(el);
    });
    return () => {
      io.disconnect();
      targets.forEach(({ el }) => {
        delete el.dataset.quickZone;
      });
    };
  }, []);

  // If the user scrolls into a hidden zone while the dialog is open, close it.
  useEffect(() => {
    if (dockedHidden && open) panel.current?.close();
  }, [dockedHidden, open]);

  // A tap immediately after dragging may produce pointerup without a click.
  // Handle touch on release and suppress the delayed compatibility click.
  useLayoutEffect(() => {
    const button = trigger.current!;
    const preventClick = (event: TouchEvent) => {
      if (event.cancelable) event.preventDefault();
    };
    button.addEventListener("touchend", preventClick, { passive: false });
    return () => button.removeEventListener("touchend", preventClick);
  }, []);

  function showPanel() {
    panel.current?.showModal();
    setOpen(true);
  }

  function save(value: typeof home) {
    setPosition(value);
    try {
      localStorage.setItem(storageKey, JSON.stringify(value));
    } catch { /* Keep the in-memory position. */ }
  }

  function move(event: PointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    const dx = event.clientX - d.x;
    const dy = event.clientY - d.y;
    if (!moved.current && Math.hypot(dx, dy) < 6) return;
    moved.current = true;
    const bounds = area.current!;
    const button = event.currentTarget;
    return {
      x: clamp(d.start.x + dx / Math.max(1, bounds.clientWidth - button.offsetWidth)),
      y: clamp(d.start.y + dy / Math.max(1, bounds.clientHeight - button.offsetHeight)),
    };
  }

  useLayoutEffect(() => {
    if (!open) return;
    const dialog = panel.current!;
    const view = window.visualViewport;
    function place() {
      const bounds = area.current!.getBoundingClientRect();
      const button = trigger.current!.getBoundingClientRect();
      const left = bounds.left + (view?.offsetLeft ?? 0);
      const top = bounds.top + (view?.offsetTop ?? 0);
      const width = (view?.width ?? innerWidth) - bounds.left - (innerWidth - bounds.right);
      const height = (view?.height ?? innerHeight) - bounds.top - (innerHeight - bounds.bottom);
      const sheet = width < 480 || height < 480;
      dialog.style.width = (sheet ? Math.min(width, 400) : 344) + "px";
      dialog.style.maxHeight = height + "px";
      const w = dialog.offsetWidth;
      const h = dialog.offsetHeight;
      const x = sheet ? (width - w) / 2 : button.right - left - w;
      const above = button.top - top - h - 10;
      const below = button.bottom - top + 10;
      const beside = !sheet && above < 0 && below + h > height;
      const side = button.right - left + 10 + w <= width
        ? button.right - left + 10
        : button.left - left - w - 10;
      const y = beside ? (height - h) / 2 : above >= 0 ? above : below;
      dialog.style.left = left + clamp(beside ? side : x, width - w) + "px";
      dialog.style.top = top + (sheet ? height - h : y) + "px";
    }
    place();
    const observer = new ResizeObserver(place);
    observer.observe(dialog);
    window.addEventListener("resize", place);
    view?.addEventListener("resize", place);
    view?.addEventListener("scroll", place);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", place);
      view?.removeEventListener("resize", place);
      view?.removeEventListener("scroll", place);
    };
  }, [open]);

  return (
    <div ref={area} className={styles.area}>
      <button
        ref={trigger}
        type="button"
        className={`${styles.launch}${dockedHidden ? ` ${styles.isHidden}` : ""}`}
        aria-label="Let's Talk – Quick contact"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="quick-contact"
        tabIndex={dockedHidden ? -1 : undefined}
        style={{
          left: position.x * 100 + "%",
          top: position.y * 100 + "%",
          transform: `translate(${-position.x * 100}%, ${-position.y * 100}%)`,
        }}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          moved.current = false;
          drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, start: position };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const next = move(e);
          if (next) setPosition(next);
        }}
        onPointerUp={(e) => {
          const next = move(e);
          if (next) save(next);
          else if (e.pointerType === "touch" && drag.current?.id === e.pointerId) showPanel();
        }}
        onLostPointerCapture={(e) => {
          if (drag.current?.id === e.pointerId) drag.current = null;
        }}
        onClick={(e) => {
          if (moved.current && e.detail) return;
          showPanel();
        }}
      >
        <img src={`${process.env.NEXT_PUBLIC_BASE_PATH}/quick-contact.webp`} alt="" draggable={false} width="420" height="205" />
      </button>
      <dialog
        className={styles.panel}
        id="quick-contact"
        ref={panel}
        aria-labelledby="quick-title"
        aria-describedby="quick-description"
        onClose={() => {
          setOpen(false);
          trigger.current?.focus({ preventScroll: true });
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            const r = e.currentTarget.getBoundingClientRect();
            if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
              e.currentTarget.close();
          }
        }}
      >
        <header>
          <h2 id="quick-title">Let&apos;s Talk</h2>
          <button type="button" aria-label="Close quick contact" onClick={() => panel.current?.close()}>×</button>
        </header>
        <p id="quick-description">Tell us how we can help.</p>
        {form.confirmation ? <Confirmation form={form} /> : (
          <form method="post" action="/api/contact/" noValidate onSubmit={form.handleSubmit}>
            {fields.map(({ name, label, placeholder }) => {
              const props = {
                readOnly: !!form.pending, id: "quick-" + name, name, placeholder, required: true,
                onInput: () => clearError(name), ...fieldProps(name),
              };
              return (
                <div key={name}>
                  <label htmlFor={props.id}>{label}</label>
                  {name === "message" ? <textarea {...props} rows={3} /> :
                    <input {...props} type={name === "email" ? "email" : "text"} autoComplete={name} />}
                  {errors[name] && <p className={styles.error} role="alert" id={props.id + "-error"}>{errors[name]}</p>}
                </div>
              );
            })}
            <ContactControls form={form} button={styles.send} note={styles.note} />
          </form>
        )}
        {(position.x !== 1 || position.y !== 1) && (
          <button className={styles.reset} type="button" onClick={() => {
            save(home);
            panel.current?.close();
          }}>Reset button position</button>
        )}
      </dialog>
    </div>
  );
}
