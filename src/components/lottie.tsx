"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type Ref } from "react";
import type { AnimationItem } from "lottie-web";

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

type LottiePlayer = typeof import("lottie-web").default;
let playerPromise: Promise<LottiePlayer> | null = null;
const loadPlayer = () => (playerPromise ??= import("lottie-web/build/player/lottie_light").then((m) => m.default as LottiePlayer));
const dataCache = new Map<string, Promise<unknown>>();
const loadData = (name: string) => {
  if (!dataCache.has(name)) dataCache.set(name, fetch(`/lottie/${name}/data.json`).then((r) => r.json()));
  return dataCache.get(name)!;
};

/**
 * Tezy Pocket Lab Lottie. Frames are external WebPs (see scripts/extract-lottie.mjs),
 * loaded only near the viewport. A static poster covers the gap, so layout never jumps.
 */
export function Lottie({ name, poster = "idle", mode = "hover", alt = "", className, style, ref, load = mode === "hover" ? "interaction" : "view" }: LottieProps) {
  const box = useRef<HTMLSpanElement>(null);
  const holder = useRef<HTMLSpanElement>(null);
  const anim = useRef<AnimationItem | null>(null);
  const idleEnd = useRef(0);
  const pending = useRef<((a: AnimationItem) => void) | null>(null);
  const start = useRef<() => void>(() => {});
  const [ready, setReady] = useState(false);

  const act = (fn: (a: AnimationItem) => void, request = true) => {
    if (anim.current && ready) fn(anim.current);
    else {
      pending.current = fn;
      // Scrubbing fires on every ScrollTrigger refresh, so it must not force a download.
      if (request) start.current();
    }
  };

  useImperativeHandle(ref, () => ({
    play: () =>
      act((a) => {
        if (a.isPaused || a.currentFrame <= idleEnd.current) a.playSegments([idleEnd.current, a.totalFrames + a.firstFrame], true);
      }),
    segment: (from, to) => act((a) => a.playSegments([from, to], true)),
    scrub: (p) =>
      act((a) => {
        const end = a.totalFrames + a.firstFrame - 1;
        a.goToAndStop(idleEnd.current + Math.min(1, Math.max(0, p)) * (end - idleEnd.current), true);
      }, false),
  }));

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    let disposed = false;
    let visible = false;
    let started = false;

    const init = async () => {
      const [player, data] = await Promise.all([loadPlayer(), loadData(name)]);
      if (disposed || !holder.current) return;
      const json = structuredClone(data) as { layers: { op: number }[] };
      idleEnd.current = json.layers[0]?.op ?? 0;
      const a = player.loadAnimation({
        container: holder.current,
        renderer: "svg",
        loop: false,
        autoplay: false,
        animationData: json,
        rendererSettings: { preserveAspectRatio: "xMidYMid meet", progressiveLoad: false },
      });
      anim.current = a;
      a.addEventListener("loaded_images", () => {
        if (disposed) return;
        setReady(true);
        if (mode === "loop") {
          a.loop = true;
          if (visible) a.play();
        }
        if (pending.current) {
          pending.current(a);
          pending.current = null;
        }
      });
      a.addEventListener("complete", () => {
        if (mode !== "loop") a.goToAndStop(0, true);
      });
    };

    start.current = () => {
      if (started) return;
      started = true;
      void init();
    };

    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (visible && load === "view") start.current();
        if (mode === "loop" && anim.current) {
          if (visible) anim.current.play();
          else anim.current.pause();
        }
      },
      { rootMargin: "300px" },
    );
    io.observe(el);
    const cancelIdle = load === "idle" ? whenIdleAfterBoot(() => start.current()) : undefined;

    return () => {
      disposed = true;
      start.current = () => {};
      cancelIdle?.();
      io.disconnect();
      anim.current?.destroy();
      anim.current = null;
    };
  }, [name, mode, load]);

  const onEnter =
    mode === "hover"
      ? () =>
          act((a) => {
            if (a.isPaused || a.currentFrame < idleEnd.current) a.playSegments([idleEnd.current, a.totalFrames + a.firstFrame], true);
          })
      : undefined;

  return (
    <span ref={box} className={cn("relative inline-block aspect-square select-none", className)} style={style} onPointerEnter={onEnter} role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true}>
      <img
        src={LAB(name, poster)}
        alt=""
        draggable={false}
        className={cn("absolute inset-0 h-full w-full object-contain transition-opacity duration-300", ready && "opacity-0")}
      />
      <span ref={holder} className={cn("absolute inset-0 block [&_svg]:!h-full [&_svg]:!w-full", !ready && "opacity-0")} />
    </span>
  );
}
