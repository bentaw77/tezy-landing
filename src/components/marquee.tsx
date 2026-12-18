"use client";

import { useRef, type ReactNode } from "react";

import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/cn";

interface MarqueeProps {
  children: ReactNode;
  className?: string;
  /** Seconds per loop at rest. */
  speed?: number;
  /** Skew the track with scroll velocity. */
  skew?: boolean;
  /** Run right-to-left at rest. */
  reverse?: boolean;
}

/**
 * Infinite marquee whose speed & direction follow scroll velocity.
 * Content is duplicated once; the duplicate is hidden from assistive tech.
 */
export function Marquee({ children, className, speed = 40, skew = true, reverse = false }: MarqueeProps) {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const loop = gsap.fromTo(track.current, { xPercent: reverse ? -50 : 0 }, { xPercent: reverse ? 0 : -50, duration: speed, ease: "none", repeat: -1 });
        const skewTo = gsap.quickTo(track.current, "skewX", { duration: 0.6, ease: "power3" });
        let dir = 1;
        const st = ScrollTrigger.create({
          trigger: root.current,
          start: "top bottom",
          end: "bottom top",
          // Nothing runs while the band is off screen.
          onToggle: (self) => (self.isActive ? loop.resume() : loop.pause()),
          onUpdate: (self) => {
            const v = self.getVelocity();
            dir = self.direction;
            const boost = 1 + Math.min(3, Math.abs(v) / 900);
            gsap.to(loop, { timeScale: boost * dir, duration: 0.3, overwrite: true });
            if (skew) skewTo(gsap.utils.clamp(-6, 6, v / -260));
          },
        });
        if (!st.isActive) loop.pause();
        const settle = gsap.ticker.add(() => {
          if (!st.isActive) return;
          const ts = loop.timeScale();
          if (Math.abs(ts) > 1.01) loop.timeScale(ts * 0.97);
          if (skew) skewTo(0);
        });
        return () => {
          st.kill();
          gsap.ticker.remove(settle);
          loop.kill();
        };
      });
    },
    { scope: root },
  );

  return (
    <div ref={root} className={cn("overflow-hidden", className)}>
      <div ref={track} className="flex w-max will-change-transform">
        <div className="flex shrink-0 items-center">{children}</div>
        <div className="flex shrink-0 items-center" aria-hidden>
          {children}
        </div>
      </div>
    </div>
  );
}
