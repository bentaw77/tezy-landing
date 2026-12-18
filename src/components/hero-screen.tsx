"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

import { PROJECTS } from "@/lib/content";
import { Lottie } from "@/components/lottie";

/** What you see once the camera is inside Tezy Pet's CRT: a channel-surfing showreel. */
export function HeroScreen({ active, warm }: { active: boolean; warm: boolean }) {
  const [ch, setCh] = useState(0);

  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => setCh((c) => (c + 1) % PROJECTS.length), 1400);
    return () => window.clearInterval(id);
  }, [active]);

  const p = PROJECTS[ch];

  return (
    <div className="relative grid h-full w-full items-center gap-10 px-[var(--pad)] pt-20 lg:grid-cols-[1fr_1fr]">
      <p data-screen-copy className="display dot-glow text-[clamp(3rem,7.4vw,8rem)] leading-[0.9] text-yellow">
        Products
        <br />
        people <span className="font-serif font-normal italic tracking-[-0.02em]">actually</span>
        <br />
        enjoy.
      </p>

      <div data-screen-copy className="relative">
        <div className="relative aspect-[4/3] overflow-hidden rounded-[28px]" style={{ background: p.tint }}>
          {warm &&
            PROJECTS.map((item, i) => (
              <div
                key={item.name}
                className="absolute inset-0 transition-[opacity,transform,filter] duration-300"
                style={{
                  opacity: i === ch ? 1 : 0,
                  transform: i === ch ? "scale(1)" : "scale(1.08)",
                  filter: i === ch ? "none" : "blur(8px) saturate(2)",
                }}
              >
                <Image src={item.image} alt="" fill loading="eager" sizes="(min-width: 1024px) 45vw, 100vw" className="object-contain p-6" />
              </div>
            ))}
          <div className="scanlines pointer-events-none absolute inset-0 mix-blend-overlay" />
        </div>
        <p className="display mt-5 text-[clamp(1.4rem,2vw,2rem)] text-yellow/90">{p.name}</p>
        {warm && <Lottie name="showreel" poster="playing" mode="loop" className="absolute -bottom-10 -right-6 w-[clamp(120px,13vw,220px)] rotate-6" />}
      </div>
    </div>
  );
}
