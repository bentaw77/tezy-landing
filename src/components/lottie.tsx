"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type Ref } from "react";

import { LAB } from "@/lib/content";
import { whenIdleAfterBoot } from "@/lib/boot";
import { cn } from "@/lib/cn";

export interface LottieHandle {
  /** Play the object's action loop once (idle → states → idle). */
  play: () => void;
  /** Play an explicit frame range. */
  segment: (from: number, to: number) => void;
  /** Scrub the action loop, 0–1 (used by ScrollTrigger). */
  scrub: (progress: number) => void;
}

interface LottieProps {
  name: string;
  /** Poster state shown until the Lottie is ready (and for reduced motion). */
  poster?: string;
  /** hover: act on pointer enter · loop: play continuously while visible · manual: only via ref. */
  mode?: "hover" | "loop" | "manual";
  alt?: string;
  className?: string;
  style?: CSSProperties;
  ref?: Ref<LottieHandle>;
  /**
   * When to download the frames (the poster looks identical until then):
   * view: near the viewport · idle: after the intro, when the browser is idle ·
   * interaction: on first hover / play(). Hover mode defaults to interaction.
   */
  load?: "view" | "idle" | "interaction";
}

/** A Pocket Lab Lottie reduced to what it is: a timeline of full-frame images. */
interface Clip {
  w: number;
  h: number;
  /** Timeline ticks per second. */
  rate: number;
  /** Length of the timeline in ticks. */
  total: number;
  /** End of the idle hold; the action loop runs from here to `total`. */
  idleEnd: number;
  frames: string[];
  /** Timeline tick → index into `frames`. */
  at: Uint16Array;
}

interface LottieJson {
  w: number;
  h: number;
  fr: number;
  op: number;
  assets: { id: string; u?: string; p: string }[];
  layers: { ty: number; refId?: string; ip: number; op: number }[];
}

interface Player {
  act: () => void;
  run: (from: number, to: number, loop?: boolean) => void;
  scrub: (progress: number) => void;
}

const clips = new Map<string, Promise<Clip>>();
const loadClip = (name: string) => {
  let clip = clips.get(name);
  if (!clip) {
    clip = fetch(`/lottie/${name}/data.json`)
      .then((r) => r.json() as Promise<LottieJson>)
      .then((d) => {
        const urls = new Map(d.assets.map((a) => [a.id, `${a.u ?? ""}${a.p}`]));
        const total = Math.max(1, Math.round(d.op));
        const at = new Uint16Array(total);
        const frames: string[] = [];
        const seen = new Map<string, number>();
        for (const l of d.layers) {
          const src = l.ty === 2 && l.refId ? urls.get(l.refId) : undefined;
          if (!src) continue;
          let i = seen.get(src);
          if (i === undefined) {
            i = frames.push(src) - 1;
            seen.set(src, i);
          }
          for (let t = Math.max(0, Math.round(l.ip)); t < Math.min(total, Math.round(l.op)); t++) at[t] = i;
        }
        return { w: d.w, h: d.h, rate: d.fr, total, idleEnd: Math.round(d.layers[0]?.op ?? 0), frames, at };
      });
    clips.set(name, clip);
  }
  return clip;
};

const frameSets = new Map<string, Promise<HTMLImageElement[]>>();
const loadFrames = (name: string, clip: Clip) => {
  let set = frameSets.get(name);
  if (!set) {
    set = Promise.all(
      clip.frames.map(
        (src) =>
          new Promise<HTMLImageElement>((resolve, reject) => {
            const img = new Image();
            img.decoding = "async";
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error(`Frame failed: ${src}`));
            img.src = src;
          }),
      ),
    );
    frameSets.set(name, set);
    set.catch(() => frameSets.delete(name));
  }
  return set;
};

/**
 * Tezy Pocket Lab Lottie. Every file is an image sequence, so it is drawn onto
 * one small canvas instead of an SVG holding every frame: a frame swap never
 * shows a gap, and phones are not asked to keep dozens of large images decoded.
 * Frames download lazily; a static poster covers the gap so layout never jumps.
 */
export function Lottie({ name, poster = "idle", mode = "hover", alt = "", className, style, ref, load = mode === "hover" ? "interaction" : "view" }: LottieProps) {
  const box = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const player = useRef<Player | null>(null);
  const pending = useRef<((p: Player) => void) | null>(null);
  const start = useRef<() => void>(() => {});
  const [ready, setReady] = useState(false);

  const act = (fn: (p: Player) => void, request = true) => {
    if (player.current) fn(player.current);
    else {
      pending.current = fn;
      // Scrubbing fires on every ScrollTrigger refresh, so it must not force a download.
      if (request) start.current();
    }
  };

  useImperativeHandle(ref, () => ({
    play: () => act((p) => p.act()),
    segment: (from, to) => act((p) => p.run(from, to)),
    scrub: (progress) => act((p) => p.scrub(progress), false),
  }));

  useEffect(() => {
    const el = box.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    let disposed = false;
    let visible = false;
    let started = false;
    let clip: Clip | null = null;
    let frames: HTMLImageElement[] = [];
    let tick = 0;
    let from = 0;
    let to = 0;
    let playing = false;
    let looping = false;
    let raf = 0;
    let last = 0;
    let drawn = -1;

    const paint = () => {
      if (!clip) return;
      const i = clip.at[Math.min(clip.total - 1, Math.max(0, Math.floor(tick)))];
      if (i === drawn) return;
      const img = frames[i];
      if (!img?.complete || !img.naturalWidth) return;
      // Clear + draw happen in one task, so the previous frame stays up until the new one is ready.
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.drawImage(img, 0, 0, cv.width, cv.height);
      drawn = i;
    };

    const fit = () => {
      if (!clip) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.min(clip.w, Math.round(el.clientWidth * dpr)));
      const h = Math.max(1, Math.round((w * clip.h) / clip.w));
      if (cv.width === w && cv.height === h) return;
      cv.width = w;
      cv.height = h;
      drawn = -1;
      paint();
    };

    const rest = () => {
      playing = false;
      cancelAnimationFrame(raf);
      raf = 0;
      tick = 0;
      paint();
    };

    const frame = (now: number) => {
      raf = 0;
      if (!playing || !clip) return;
      tick += (Math.min(100, now - last) / 1000) * clip.rate;
      last = now;
      if (tick >= to) {
        if (!looping) return rest();
        tick = from + ((tick - from) % (to - from));
      }
      paint();
      raf = requestAnimationFrame(frame);
    };

    const resume = () => {
      if (!playing || raf || !visible) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const run = (a: number, b: number, loop = false) => {
      if (!clip) return;
      const lo = Math.min(clip.total - 1, Math.max(0, a));
      const hi = Math.min(clip.total, Math.max(0, b));
      // Off screen there is nothing to show: skip one-shot actions entirely.
      if (hi <= lo || (!loop && !visible)) return;
      from = lo;
      to = hi;
      tick = lo;
      looping = loop;
      playing = true;
      // Decode the frames this range needs ahead of the playhead.
      const warmed = new Set<number>();
      for (let t = Math.floor(lo); t < hi; t++) {
        const i = clip.at[t];
        if (warmed.has(i)) continue;
        warmed.add(i);
        frames[i]?.decode?.().catch(() => {});
      }
      paint();
      resume();
    };

    const api: Player = {
      act: () => {
        if (clip && (!playing || tick <= clip.idleEnd)) run(clip.idleEnd, clip.total);
      },
      run,
      scrub: (progress) => {
        if (!clip) return;
        playing = false;
        cancelAnimationFrame(raf);
        raf = 0;
        tick = clip.idleEnd + Math.min(1, Math.max(0, progress)) * (clip.total - 1 - clip.idleEnd);
        paint();
      },
    };

    const init = async () => {
      try {
        const c = await loadClip(name);
        const f = await loadFrames(name, c);
        if (disposed) return;
        clip = c;
        frames = f;
        fit();
        paint();
        player.current = api;
        setReady(true);
        if (mode === "loop") run(0, c.total, true);
        pending.current?.(api);
        pending.current = null;
      } catch {
        // Keep the poster; a later interaction may retry.
        started = false;
      }
    };

    start.current = () => {
      if (started) return;
      started = true;
      void init();
    };

    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (visible) {
          if (load === "view") start.current();
          resume();
        } else if (looping) {
          cancelAnimationFrame(raf);
          raf = 0;
        } else if (playing) {
          rest();
        }
      },
      { rootMargin: "300px" },
    );
    io.observe(el);
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    const cancelIdle = load === "idle" ? whenIdleAfterBoot(() => start.current()) : undefined;

    return () => {
      disposed = true;
      start.current = () => {};
      cancelIdle?.();
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(raf);
      player.current = null;
    };
  }, [name, mode, load]);

  return (
    <span
      ref={box}
      className={cn("relative inline-block aspect-square select-none", className)}
      style={style}
      onPointerEnter={mode === "hover" ? () => act((p) => p.act()) : undefined}
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
    >
      <img
        src={LAB(name, poster)}
        alt=""
        draggable={false}
        decoding="sync"
        className={cn("absolute inset-0 h-full w-full object-contain transition-opacity duration-300", ready && "opacity-0")}
      />
      <canvas ref={canvas} aria-hidden className={cn("absolute inset-0 h-full w-full object-contain", !ready && "opacity-0")} />
    </span>
  );
}
