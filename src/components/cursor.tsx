"use client";

import { useEffect, useRef, useState } from "react";

import { gsap } from "@/lib/gsap";

type Mode = "idle" | "link" | "label";

/**
 * Contextual cursor. The native cursor stays (usability); this adds an
 * inverting dot that swells over links and turns into a labelled yellow
 * disk over elements with `data-cursor="Label"`. It squashes with speed.
 */
export function Cursor() {
  const root = useRef<HTMLDivElement>(null);
  const blob = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Mode>("idle");
  const [label, setLabel] = useState("");

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const el = root.current;
    const b = blob.current;
    if (!el || !b) return;
    const pos = { x: -100, y: -100 };
    let last = { x: -100, y: -100 };
    const xTo = gsap.quickTo(el, "x", { duration: 0.35, ease: "power3" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.35, ease: "power3" });
    let shown = false;

    const move = (e: PointerEvent) => {
      if (!shown) {
        shown = true;
        gsap.to(el, { opacity: 1, duration: 0.3 });
      }
      pos.x = e.clientX;
      pos.y = e.clientY;
      xTo(pos.x);
      yTo(pos.y);
    };
    const tick = () => {
      const vx = pos.x - last.x;
      const vy = pos.y - last.y;
      last = { ...pos };
      const speed = Math.min(Math.hypot(vx, vy) / 60, 0.35);
      const angle = (Math.atan2(vy, vx) * 180) / Math.PI;
      gsap.to(b, { rotate: angle, scaleX: 1 + speed, scaleY: 1 - speed * 0.6, duration: 0.3, overwrite: "auto" });
    };
    const over = (e: PointerEvent) => {
      const t = e.target as HTMLElement;
      const labelled = t.closest<HTMLElement>("[data-cursor]");
      if (labelled?.dataset.cursor) {
        setLabel(labelled.dataset.cursor);
        setMode("label");
      } else if (t.closest("a, button, [role='button'], input, textarea, label")) {
        setMode("link");
      } else {
        setMode("idle");
      }
    };
    const leave = () => {
      shown = false;
      gsap.to(el, { opacity: 0, duration: 0.3 });
    };

    gsap.ticker.add(tick);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerover", over, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerover", over);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, []);

  const size = mode === "label" ? 112 : mode === "link" ? 56 : 14;

  return (
    <div
      ref={root}
      data-custom-cursor
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-[90] opacity-0"
      style={{ transform: "translate3d(-100px,-100px,0)", mixBlendMode: mode === "label" ? "normal" : "difference" }}
    >
      <div
        ref={blob}
        className="rounded-full transition-[width,height,margin,background-color] duration-500 ease-[var(--ease-out-expo)]"
        style={{ width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2, background: mode === "label" ? "var(--color-yellow)" : "#fff" }}
      />
      <span
        className="display absolute left-0 top-0 whitespace-nowrap text-[15px] text-on-accent transition-[opacity,transform] duration-300"
        style={{ opacity: mode === "label" ? 1 : 0, transform: `translate(-50%,-50%) scale(${mode === "label" ? 1 : 0.4})` }}
      >
        {label}
      </span>
    </div>
  );
}
