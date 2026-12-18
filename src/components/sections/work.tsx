"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";

import { gsap, MQ_MOTION, useGSAP } from "@/lib/gsap";
import { PROJECTS, type Project } from "@/lib/content";
import { cn } from "@/lib/cn";
import { Lottie, type LottieHandle } from "@/components/lottie";
import { RevealText } from "@/components/reveal-text";
import { RollText } from "@/components/roll-text";

function Card({ p, index }: { p: Project; index: number }) {
  const media = useRef<HTMLDivElement>(null);
  const dark = p.ink === "dark";

  // Mockup tilts toward the cursor.
  useEffect(() => {
    const el = media.current;
    if (!el || !window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
    const rx = gsap.quickTo(el, "rotationX", { duration: 0.9, ease: "power3" });
    const ry = gsap.quickTo(el, "rotationY", { duration: 0.9, ease: "power3" });
    const card = el.closest<HTMLElement>("[data-card]")!;
    const move = (e: PointerEvent) => {
      const r = card.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 14);
      rx(-((e.clientY - r.top) / r.height - 0.5) * 10);
    };
    const leave = () => (rx(0), ry(0));
    card.addEventListener("pointermove", move);
    card.addEventListener("pointerleave", leave);
    return () => {
      card.removeEventListener("pointermove", move);
      card.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <li data-card-wrap className="sticky top-[max(5.5rem,7vh)] mb-[40vh] h-[min(86vh,820px)] last:mb-0" style={{ zIndex: index + 1 }}>
      <article
        data-card
        className={cn(
          "relative grid h-full grid-rows-[auto_1fr] overflow-hidden rounded-[clamp(24px,3vw,44px)] p-[clamp(1.25rem,3vw,3rem)] will-change-transform lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:grid-rows-1",
          dark ? "text-bg" : "text-ink",
        )}
        style={{ background: p.tint }}
      >
        <div className="relative z-10 flex flex-col justify-between gap-6">
          <span className={cn("display text-[clamp(4rem,9vw,9rem)] leading-[0.8]", dark ? "text-bg/15" : "text-ink/15")}>{p.number.slice(1)}</span>
          <div>
            <h3 className="display text-[clamp(2.6rem,6.2vw,6.6rem)] leading-[0.9]">{p.name}</h3>
            <div className="mt-6 flex flex-wrap gap-2">
              {[p.service, p.category].map((t) => (
                <span key={t} className={cn("rounded-full border px-4 py-2 text-[14px] font-medium", dark ? "border-bg/25" : "border-ink/25")}>
                  {t}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="relative min-h-0 [perspective:1200px]">
          <div ref={media} data-media className="relative h-full w-full will-change-transform">
            <Image
              src={p.image}
              alt={`${p.name} — ${p.category}`}
              fill
              sizes="(min-width: 1024px) 55vw, 90vw"
              className="object-contain drop-shadow-[0_40px_60px_rgba(0,0,0,0.35)]"
            />
          </div>
        </div>
        <div data-shade aria-hidden className="pointer-events-none absolute inset-0 z-20 bg-black opacity-0" />
      </article>
    </li>
  );
}

/** Selected work as stacked, sticky project cards; each one pushes the last one back. */
export function Work() {
  const root = useRef<HTMLElement>(null);
  const camera = useRef<LottieHandle>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ_MOTION, () => {
        const wraps = gsap.utils.toArray<HTMLElement>("[data-card-wrap]");
        wraps.forEach((wrap, i) => {
          const card = wrap.querySelector("[data-card]");
          const media = wrap.querySelector("[data-media]");
          // Arrival: image scales down into place, camera flashes.
          gsap.fromTo(
            media,
            { scale: 1.25, yPercent: 12 },
            { scale: 1, yPercent: 0, ease: "none", scrollTrigger: { trigger: wrap, start: "top bottom", end: "top top", scrub: true } },
          );
          gsap.from(wrap.querySelectorAll("h3, [data-card] .rounded-full"), {
            yPercent: 80,
            opacity: 0,
            stagger: 0.06,
            duration: 1,
            scrollTrigger: { trigger: wrap, start: "top 60%", onEnter: () => camera.current?.play() },
          });
          // Departure: pushed back as the next card slides over.
          const next = wraps[i + 1];
          if (!next) return;
          gsap
            .timeline({ scrollTrigger: { trigger: next, start: "top bottom", end: "top 15%", scrub: true } })
            .to(card, { scale: 0.9, rotate: i % 2 ? 1.5 : -1.5, ease: "none" }, 0)
            .to(wrap.querySelector("[data-shade]"), { opacity: 0.55, ease: "none" }, 0);
        });
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="work" tabIndex={-1} aria-labelledby="work-title" className="relative px-[var(--pad)] pb-24 pt-28 outline-none md:pt-40">
      <div className="mb-12 flex flex-wrap items-end justify-between gap-8 md:mb-16">
        <RevealText id="work-title" className="display text-[clamp(3.2rem,10vw,10.5rem)] leading-[0.85]">
          Selected <span className="serif-accent">work</span>
        </RevealText>
        <div className="flex items-center gap-5">
          <Lottie ref={camera} name="studio-camera" poster="ready" mode="hover" className="w-[clamp(84px,9vw,140px)] -rotate-6" alt="Studio camera" />
          <p className="max-w-[26ch] text-[17px] leading-[1.45] text-ink/65">Enterprise, government and consumer products we designed, built and still look after.</p>
        </div>
      </div>

      <ol className="relative">
        {PROJECTS.map((p, i) => (
          <Card key={p.number} p={p} index={i} />
        ))}
      </ol>

      <div className="mt-16 flex flex-wrap items-center justify-between gap-6">
        <p className="display text-[clamp(1.6rem,3vw,2.8rem)] leading-[1] text-ink/40">
          + EDL Pest Control, E-Office, Staycation, RNN Solution
        </p>
        <a href="#contact" className="roll-host inline-flex h-14 items-center gap-2 rounded-full border border-ink/20 px-7 text-[16px] font-medium transition-colors hover:border-ink">
          <RollText>Ask for the full case studies</RollText> <span aria-hidden className="text-yellow">↗</span>
        </a>
      </div>
    </section>
  );
}
