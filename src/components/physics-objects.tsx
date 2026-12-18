"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef } from "react";
import Matter from "matter-js";

import { LAB } from "@/lib/content";

const OBJECTS = [
  { name: "mail", state: "idle", r: 0.22 },
  { name: "star", state: "idle", r: 0.17 },
  { name: "enter", state: "idle", r: 0.18 },
  { name: "pixel-heart", state: "idle", r: 0.17 },
  { name: "sparkle", state: "idle", r: 0.14 },
  { name: "link", state: "idle", r: 0.17 },
];

/**
 * Matter.js playground: lab objects drop into the panel when it scrolls into
 * view and can be grabbed & thrown (tapped, on touch). DOM images follow the bodies, so nothing
 * is drawn to canvas and the pointer layer stays out of the form's way.
 */
export function PhysicsObjects() {
  const box = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let engine: Matter.Engine | null = null;
    let raf = 0;
    let started = false;
    const cleanup: (() => void)[] = [];

    const start = () => {
      started = true;
      const { width: w, height: h } = el.getBoundingClientRect();
      const unit = Math.min(w, 900);
      engine = Matter.Engine.create({ gravity: { y: 1.1 } });
      const wall = { isStatic: true, render: { visible: false } };
      const t = 200;
      Matter.Composite.add(engine.world, [
        Matter.Bodies.rectangle(w / 2, h + t / 2, w * 2, t, wall),
        Matter.Bodies.rectangle(-t / 2, h / 2, t, h * 4, wall),
        Matter.Bodies.rectangle(w + t / 2, h / 2, t, h * 4, wall),
      ]);

      const bodies = OBJECTS.map((o, i) => {
        const radius = (o.r * unit) / 2;
        const b = Matter.Bodies.circle(w * (0.12 + 0.15 * i), -radius * 2 - i * 120, radius, {
          restitution: 0.55,
          friction: 0.05,
          frictionAir: 0.01,
        });
        Matter.Body.setAngularVelocity(b, (i % 2 ? 1 : -1) * 0.08);
        const node = items.current[i];
        if (node) {
          node.style.width = node.style.height = `${radius * 2.3}px`;
          node.style.opacity = "1";
        }
        return b;
      });
      Matter.Composite.add(engine.world, bodies);

      let last = performance.now();
      const loop = (now: number) => {
        Matter.Engine.update(engine!, Math.min(32, now - last));
        last = now;
        bodies.forEach((b, i) => {
          const node = items.current[i];
          if (node) node.style.transform = `translate(${b.position.x}px, ${b.position.y}px) translate(-50%, -50%) rotate(${b.angle}rad)`;
        });
        raf = requestAnimationFrame(loop);
      };
      // Simulate only while the panel is on screen.
      const view = new IntersectionObserver(([e]) => {
        cancelAnimationFrame(raf);
        if (!e.isIntersecting) return;
        last = performance.now();
        raf = requestAnimationFrame(loop);
      });
      view.observe(el);
      cleanup.push(() => view.disconnect());

      // Grab & throw only with a mouse/trackpad: Matter's touch handlers would block page scrolling.
      const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
      if (!fine) {
        // Touch: tap an object to pop it into the air.
        const onTap = (e: PointerEvent) => {
          const r = el.getBoundingClientRect();
          const x = e.clientX - r.left;
          const y = e.clientY - r.top;
          bodies.forEach((b) => {
            if (Math.hypot(b.position.x - x, b.position.y - y) > (b.circleRadius ?? 0) * 1.3) return;
            Matter.Body.setVelocity(b, { x: (b.position.x - x) * 0.2 + (Math.random() - 0.5) * 5, y: -11 - Math.random() * 3 });
            Matter.Body.setAngularVelocity(b, (Math.random() - 0.5) * 0.5);
          });
        };
        el.addEventListener("pointerdown", onTap, { passive: true });
        cleanup.push(() => {
          el.removeEventListener("pointerdown", onTap);
          Matter.Engine.clear(engine!);
        });
        return;
      }

      const mouse = Matter.Mouse.create(el);
      // Let the page keep scrolling with the wheel.
      const m = mouse as unknown as { element: HTMLElement; mousewheel: EventListener };
      m.element.removeEventListener("wheel", m.mousewheel);
      m.element.removeEventListener("mousewheel", m.mousewheel);
      const mc = Matter.MouseConstraint.create(engine, { mouse, constraint: { stiffness: 0.2, render: { visible: false } } });
      Matter.Composite.add(engine.world, mc);
      cleanup.push(() => {
        Matter.Mouse.clearSourceEvents(mouse);
        Matter.Engine.clear(engine!);
      });
    };

    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !started) start();
      },
      { threshold: 0.35 },
    );
    io.observe(el);

    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      cleanup.forEach((c) => c());
    };
  }, []);

  return (
    <div ref={box} aria-hidden data-cursor="Grab" className="absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing">
      {OBJECTS.map((o, i) => (
        <div
          key={o.name}
          ref={(n) => {
            items.current[i] = n;
          }}
          className="pointer-events-none absolute left-0 top-0 opacity-0 will-change-transform"
          style={{ transform: "translate(-200px,-200px)" }}
        >
          <img src={LAB(o.name, o.state)} alt="" draggable={false} decoding="sync" className="h-full w-full select-none object-contain" />
        </div>
      ))}
    </div>
  );
}
