"use client";

import { useRef, type ElementType, type ReactNode } from "react";

import { gsap, MQ_MOTION, SplitText, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/cn";

interface RevealTextProps {
  as?: ElementType;
  children: ReactNode;
  className?: string;
  id?: string;
  /** Reveal per character (default) or per word. */
  by?: "chars" | "words";
  delay?: number;
}

/** Big heading that flips in letter by letter (3D, masked by line) when scrolled into view. */
export function RevealText({ as: Tag = "h2", children, className, id, by = "chars", delay = 0 }: RevealTextProps) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ_MOTION, () => {
        const split = new SplitText(ref.current, {
          type: `lines,words,${by === "chars" ? "chars" : ""}`,
          linesClass: "reveal-line",
          mask: "lines",
        });
        const targets = by === "chars" ? split.chars : split.words;
        gsap.from(targets, {
          yPercent: 110,
          rotateX: -70,
          transformOrigin: "50% 100%",
          opacity: 0,
          duration: 1.1,
          delay,
          ease: "expo.out",
          stagger: { each: by === "chars" ? 0.018 : 0.05 },
          scrollTrigger: { trigger: ref.current, start: "top 88%", once: true },
        });
        return () => split.revert();
      });
    },
    { scope: ref },
  );

  return (
    <Tag ref={ref} id={id} className={cn("[perspective:900px]", className)}>
      {children}
    </Tag>
  );
}
