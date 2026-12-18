"use client";

import { useEffect, useImperativeHandle, useRef, type Ref, type RefObject } from "react";
import Matter from "matter-js";

import { cn } from "@/lib/cn";
import { Lottie, type LottieHandle } from "@/components/lottie";

const TOYS = [
  { name: "star", r: 0.5 },
  { name: "pixel-heart", r: 0.5 },
  { name: "sparkle", r: 0.42 },
  { name: "link", r: 0.5 },
  { name: "enter", r: 0.52 },
  { name: "mail", r: 0.56 },
  { name: "chat", r: 0.52 },
];

export interface HeroToysHandle {
  /** Positive = normal gravity, negative = objects float away (used while scrolling). */
  setGravity: (y: number) => void;
}

interface HeroToysProps {
  /** Section that receives pointer events and defines the physics world. */
  world: RefObject<HTMLElement | null>;
  /** Elements the toys collide with (wordmark letters, mascot). */
  colliders: RefObject<HTMLElement[]>;
  /** Mascot element: hard hits on it fire onMascotHit. */
  mascot: RefObject<HTMLElement | null>;
  onMascotHit?: () => void;
  start: boolean;
  ref?: Ref<HeroToysHandle>;
}

/**
 * Pocket Lab toys raining onto the TEZY wordmark. Desktop: grab & throw them;
 * hovering one plays its Lottie action; a hard throw at Tezy Pet makes it react.
 * Touch: tap one to pop it.
 */
export function HeroToys({ world, colliders, mascot, onMascotHit, start, ref }: HeroToysProps) {
  const nodes = useRef<(HTMLDivElement | null)[]>([]);
  const lotties = useRef<(LottieHandle | null)[]>([]);
  const engineRef = useRef<Matter.Engine | null>(null);
  // Rebuilds the static colliders once the letters are back in place (see setGravity).
  const settle = useRef<() => void>(() => {});
  const hitCb = useRef(onMascotHit);

  useEffect(() => {
    hitCb.current = onMascotHit;
  }, [onMascotHit]);

  useImperativeHandle(ref, () => ({
    setGravity: (y) => {
      if (!engineRef.current) return;
      engineRef.current.gravity.y = y;
      if (y > 0) settle.current();
    },
  }));

  useEffect(() => {
    const host = world.current;
    if (!start || !host) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    // Layout rects, ignoring intro/scroll transforms on the mascot.
    const rectOf = (el: HTMLElement) => {
      if (el === mascot.current) return { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight };
      const h = host.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      return { x: r.left - h.left, y: r.top - h.top, w: r.width, h: r.height };
    };

    const W = () => host.clientWidth;
    const H = () => host.clientHeight;
    const unit = () => Math.min(Math.max(W() * 0.085, 64), 132);

    if (reduce) {
      // Static arrangement resting on the letters.
      const letters = colliders.current.filter((el) => el !== mascot.current);
      nodes.current.forEach((n, i) => {
        const l = letters[i % letters.length];
        if (!n || !l) return;
        const r = rectOf(l);
        const size = unit() * TOYS[i].r * 2;
        n.style.width = n.style.height = `${size}px`;
        n.style.opacity = "1";
        n.style.transform = `translate(${r.x + r.w * (0.25 + 0.5 * ((i * 37) % 10) / 10)}px, ${r.y + r.h * 0.1}px) translate(-50%, -100%)`;
      });
      return;
    }

    const engine = Matter.Engine.create({ gravity: { y: 1 } });
    engineRef.current = engine;
    const wall = { isStatic: true };
    let statics: Matter.Body[] = [];

    const buildStatics = () => {
      Matter.Composite.remove(engine.world, statics);
      const w = W();
      const h = H();
      const t = 400;
      statics = [
        Matter.Bodies.rectangle(w / 2, h + t / 2, w * 3, t, wall),
        Matter.Bodies.rectangle(-t / 2, h / 2, t, h * 6, wall),
        Matter.Bodies.rectangle(w + t / 2, h / 2, t, h * 6, wall),
        ...colliders.current.map((el) => {
          const r = rectOf(el);
          const isMascot = el === mascot.current;
          // Letters: trim the empty line-box padding. Mascot: approximate the CRT body.
          const box = isMascot
            ? { x: r.x + r.w * 0.12, y: r.y + r.h * 0.24, w: r.w * 0.66, h: r.h * 0.6 }
            : { x: r.x + r.w * 0.04, y: r.y + r.h * 0.12, w: r.w * 0.92, h: r.h * 0.8 };
          return Matter.Bodies.rectangle(box.x + box.w / 2, box.y + box.h / 2, box.w, box.h, {
            ...wall,
            chamfer: { radius: Math.min(box.w, box.h) * 0.12 },
            label: isMascot ? "mascot" : "letter",
          });
        }),
      ];
      Matter.Composite.add(engine.world, statics);
    };
    buildStatics();
    let builtW = W();
    let builtH = H();
    let stale = false;
    settle.current = () => {
      if (!stale) return;
      stale = false;
      builtW = W();
      builtH = H();
      buildStatics();
    };

    // Drop toys one by one from above.
    const bodies: Matter.Body[] = [];
    const timers: number[] = [];
    TOYS.forEach((toy, i) => {
      timers.push(
        window.setTimeout(() => {
          const radius = unit() * toy.r;
          const b = Matter.Bodies.circle(W() * (0.12 + 0.12 * i), -radius * 2, radius, {
            restitution: 0.5,
            friction: 0.08,
            frictionAir: 0.012,
            density: 0.002,
            label: `toy-${i}`,
          });
          Matter.Body.setAngularVelocity(b, (i % 2 ? 1 : -1) * 0.1);
          bodies[i] = b;
          Matter.Composite.add(engine.world, b);
          const n = nodes.current[i];
          if (n) {
            n.style.width = n.style.height = `${radius * 2.25}px`;
            n.style.opacity = "1";
          }
        }, 1300 + i * 170),
      );
    });

    // Hard hits on the mascot.
    let lastHit = 0;
    Matter.Events.on(engine, "collisionStart", (ev) => {
      for (const pair of ev.pairs) {
        const toy = pair.bodyA.label === "mascot" ? pair.bodyB : pair.bodyB.label === "mascot" ? pair.bodyA : null;
        if (!toy) continue;
        if (toy.speed > 9 && performance.now() - lastHit > 1200) {
          lastHit = performance.now();
          hitCb.current?.();
        }
      }
    });

    // Grab & throw (mouse only, so touch scrolling is never hijacked).
    let mouse: Matter.Mouse | null = null;
    const hovered = new Set<number>();
    const onMove = (e: PointerEvent) => {
      const h = host.getBoundingClientRect();
      const p = { x: e.clientX - h.left, y: e.clientY - h.top };
      const hit = Matter.Query.point(bodies.filter(Boolean), p);
      host.style.cursor = hit.length ? "grab" : "";
      const ids = new Set(hit.map((b) => bodies.indexOf(b)));
      ids.forEach((i) => !hovered.has(i) && lotties.current[i]?.play());
      hovered.clear();
      ids.forEach((i) => hovered.add(i));
    };
    if (fine) {
      mouse = Matter.Mouse.create(host);
      const m = mouse as unknown as { element: HTMLElement; mousewheel: EventListener };
      m.element.removeEventListener("wheel", m.mousewheel);
      m.element.removeEventListener("mousewheel", m.mousewheel);
      m.element.removeEventListener("DOMMouseScroll", m.mousewheel);
      const mc = Matter.MouseConstraint.create(engine, { mouse, constraint: { stiffness: 0.18, damping: 0.1 } });
      Matter.Composite.add(engine.world, mc);
      host.addEventListener("pointermove", onMove);
    }

    // Touch: tap a toy to pop it into the air (never blocks scrolling).
    const onTap = (e: PointerEvent) => {
      const h = host.getBoundingClientRect();
      const x = e.clientX - h.left;
      const y = e.clientY - h.top;
      bodies.forEach((b, i) => {
        if (!b || Math.hypot(b.position.x - x, b.position.y - y) > (b.circleRadius ?? 0) * 1.3) return;
        Matter.Body.setVelocity(b, { x: (b.position.x - x) * 0.2 + (Math.random() - 0.5) * 5, y: -10 - Math.random() * 3 });
        Matter.Body.setAngularVelocity(b, (Math.random() - 0.5) * 0.5);
        lotties.current[i]?.play();
      });
    };
    if (!fine) host.addEventListener("pointerdown", onTap, { passive: true });

    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(32, now - last);
      last = now;
      Matter.Engine.update(engine, dt);
      const h = H();
      bodies.forEach((b, i) => {
        if (!b) return;
        if (engine.gravity.y < 0 && b.position.y < -h * 0.7) {
          Matter.Body.setPosition(b, { x: b.position.x, y: -h * 0.7 });
          Matter.Body.setVelocity(b, { x: 0, y: 0 });
        }
        const n = nodes.current[i];
        if (n) n.style.transform = `translate(${b.position.x}px, ${b.position.y}px) translate(-50%, -50%) rotate(${b.angle}rad)`;
      });
      raf = requestAnimationFrame(loop);
    };
    // Simulate only while the hero is on screen.
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (!e.isIntersecting) return;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    });
    io.observe(host);

    // Phones fire resize whenever the address bar moves: rebuild only when the
    // hero really changed size, and only while the letters are in place.
    let resizeT = 0;
    const onResize = () => {
      window.clearTimeout(resizeT);
      resizeT = window.setTimeout(() => {
        if (W() === builtW && H() === builtH) return;
        stale = true;
        if (engine.gravity.y > 0 && window.scrollY < 8) settle.current();
      }, 200);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      settle.current = () => {};
      host.removeEventListener("pointerdown", onTap);
      timers.forEach(window.clearTimeout);
      window.clearTimeout(resizeT);
      window.removeEventListener("resize", onResize);
      host.removeEventListener("pointermove", onMove);
      if (mouse) Matter.Mouse.clearSourceEvents(mouse);
      Matter.Events.off(engine, "collisionStart");
      Matter.Engine.clear(engine);
      engineRef.current = null;
    };
  }, [start, world, colliders, mascot]);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-[3]">
      {TOYS.map((t, i) => (
        <div
          key={t.name}
          ref={(n) => {
            nodes.current[i] = n;
          }}
          className={cn("absolute left-0 top-0 opacity-0 will-change-transform")}
          style={{ transform: "translate(-300px,-300px)" }}
        >
          <Lottie
            name={t.name}
            mode="manual"
            load="interaction"
            className="h-full w-full"
            ref={(h) => {
              lotties.current[i] = h;
            }}
          />
        </div>
      ))}
    </div>
  );
}
