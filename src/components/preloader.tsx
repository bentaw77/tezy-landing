"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";

import { gsap } from "@/lib/gsap";
import { markBooted } from "@/lib/boot";
import { LAB } from "@/lib/content";

const CRITICAL = [LAB("hero", "smile"), LAB("ui-ux-design", "idle"), LAB("development", "code")];
const SEEN_KEY = "tezy:booted";

/**
 * Boot sequence: a short counter while the hero posters load, then the panel
 * wipes up and the page intro starts. Repeat visits in a session skip the wait.
 */
export function Preloader() {
  const root = useRef<HTMLDivElement>(null);
  const [count, setCount] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const html = document.documentElement;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let progress = 0;
    let shown = 0;
    let finished = false;
    const start = performance.now();
    const seen = sessionStorage.getItem(SEEN_KEY) === "1";
    const minDuration = reduce || seen ? 0 : 600;

    const tasks = [
      document.fonts.ready,
      ...CRITICAL.map(
        (src) =>
          new Promise<void>((res) => {
            const img = new Image();
            img.onload = img.onerror = () => res();
            img.src = src;
          }),
      ),
    ];
    let settled = 0;
    tasks.forEach((t) =>
      Promise.resolve(t).finally(() => {
        settled += 1;
        progress = settled / tasks.length;
      }),
    );

    const exit = () => {
      if (finished) return;
      finished = true;
      sessionStorage.setItem(SEEN_KEY, "1");
      const el = root.current;
      if (!el || reduce) {
        html.dataset.booting = "false";
        markBooted();
        setDone(true);
        return;
      }
      const tl = gsap.timeline({
        onComplete: () => setDone(true),
      });
      tl.to(el.querySelectorAll("[data-pl-fade]"), { yPercent: -120, opacity: 0, duration: 0.3, stagger: 0.03, ease: "expo.in" })
        .to(el.querySelector("[data-pl-mark]"), { scale: 0.6, opacity: 0, duration: 0.3, ease: "expo.in" }, "<")
        .add(() => {
          html.dataset.booting = "false";
          markBooted();
        }, "-=0.1")
        .to(el, { clipPath: "inset(0% 0% 100% 0%)", duration: 0.7, ease: "expo.inOut" }, "-=0.1");
    };

    let raf = 0;
    const loop = () => {
      const elapsed = performance.now() - start;
      const timeCap = minDuration ? Math.min(1, elapsed / minDuration) : 1;
      const target = Math.min(progress, timeCap) * 100;
      shown += (target - shown) * 0.24;
      if (target - shown < 0.4) shown = target;
      setCount(Math.round(shown));
      if (shown >= 100) {
        exit();
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    // Never trap the user: hard timeout.
    const safety = window.setTimeout(exit, 2500);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(safety);
    };
  }, []);

  if (done) return null;

  return (
    <div
      ref={root}
      data-preloader
      role="status"
      aria-live="polite"
      aria-label={`Loading Tezy, ${count}%`}
      className="fixed inset-0 z-[100] flex flex-col bg-bg p-[var(--pad)]"
      style={{ clipPath: "inset(0% 0% 0% 0%)" }}
    >
      <div data-pl-mark className="pointer-events-none absolute left-1/2 top-[42%] w-[min(46vw,320px)] -translate-x-1/2 -translate-y-1/2">
        <img src={LAB("tezy", "assembled")} alt="" className="aspect-square w-full animate-[float_2.4s_ease-in-out_infinite]" />
      </div>

      <div className="mt-auto flex items-end justify-between gap-6 overflow-hidden">
        <div data-pl-fade className="h-[3px] w-[min(40vw,260px)] overflow-hidden rounded-full bg-line">
          <div className="h-full origin-left bg-yellow" style={{ transform: `scaleX(${count / 100})` }} />
        </div>
        <p data-pl-fade className="display text-[clamp(5rem,16vw,14rem)] leading-[0.78] tabular-nums">
          {count}
          <span className="serif-accent text-[0.5em]">%</span>
        </p>
      </div>
    </div>
  );
}
