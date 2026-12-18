"use client";

import { useEffect, useRef } from "react";

import { gsap, MQ_MOTION, SplitText, useGSAP } from "@/lib/gsap";
import { CLOUD, CONTACT, MOOD_SEGMENTS, NAV_LINKS, type CloudItem } from "@/lib/content";
import { cn } from "@/lib/cn";
import { useScroll } from "@/components/smooth-scroll";
import { Lottie, type LottieHandle } from "@/components/lottie";
import { RollText } from "@/components/roll-text";

const WORD_STYLES: Record<Extract<CloudItem, { kind: "word" }>["style"], string> = {
  plain: "display text-ink",
  muted: "display text-ink/35",
  serif: "serif-accent",
  blue: "display rounded-full bg-blue px-[0.6em] py-[0.15em] text-ink",
  yellow: "display rounded-full bg-yellow px-[0.6em] py-[0.15em] text-on-accent",
  outline: "display rounded-full border border-ink/40 px-[0.6em] py-[0.15em] text-ink",
};

function CloudWord({ item }: { item: CloudItem }) {
  return (
    <span data-repel className="inline-block">
      <span data-repel-inner className="inline-block will-change-transform" style={{ rotate: `${item.rotate ?? 0}deg` }}>
        {item.kind === "word" ? (
          <span className={cn("inline-block whitespace-nowrap leading-none", WORD_STYLES[item.style])} style={{ fontSize: `clamp(${item.size * 0.42}px, ${item.size / 14.4}vw, ${item.size}px)` }}>
            {item.text}
          </span>
        ) : (
          <span className="inline-grid size-[clamp(48px,6.5vw,96px)] place-items-center rounded-[22px] bg-surface-2">
            <Lottie name={item.object} poster={item.state} mode="hover" className="size-[78%]" />
          </span>
        )}
      </span>
    </span>
  );
}

/** "Say hi." — contact details, a word cloud that dodges the cursor, and the legal bar. */
export function Footer() {
  const root = useRef<HTMLElement>(null);
  const { scrollTo } = useScroll();
  const pet = useRef<LottieHandle>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ_MOTION, () => {
        const split = new SplitText("[data-say]", { type: "chars", charsClass: "inline-block" });
        gsap.from(split.chars, {
          yPercent: 110,
          rotate: 8,
          stagger: 0.04,
          duration: 1.1,
          scrollTrigger: { trigger: "[data-say-wrap]", start: "top 80%", onEnter: () => pet.current?.segment(...MOOD_SEGMENTS.wink) },
        });
        gsap.from("[data-underline]", {
          scaleX: 0,
          transformOrigin: "left",
          duration: 1.4,
          ease: "expo.inOut",
          scrollTrigger: { trigger: "[data-underline]", start: "top 92%" },
        });
        gsap.from("[data-repel]", {
          y: 80,
          opacity: 0,
          stagger: { each: 0.03, from: "random" },
          duration: 1,
          scrollTrigger: { trigger: "[data-cloud]", start: "top 85%" },
        });
        return () => split.revert();
      });
    },
    { scope: root },
  );

  // Words repel from the cursor (radius 140px).
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
    const cloud = root.current?.querySelector<HTMLElement>("[data-cloud]");
    if (!cloud) return;
    const items = Array.from(cloud.querySelectorAll<HTMLElement>("[data-repel]")).map((el) => {
      const inner = el.querySelector<HTMLElement>("[data-repel-inner]")!;
      return {
        el,
        x: gsap.quickTo(inner, "x", { duration: 0.7, ease: "power3" }),
        y: gsap.quickTo(inner, "y", { duration: 0.7, ease: "power3" }),
      };
    });
    const R = 140;
    const move = (e: PointerEvent) => {
      items.forEach((it) => {
        const r = it.el.getBoundingClientRect();
        const dx = r.left + r.width / 2 - e.clientX;
        const dy = r.top + r.height / 2 - e.clientY;
        const reach = R + Math.max(r.width, r.height) / 2;
        const d = Math.hypot(dx, dy);
        if (d < reach) {
          const f = (1 - d / reach) * 70;
          it.x((dx / (d || 1)) * f);
          it.y((dy / (d || 1)) * f);
        } else {
          it.x(0);
          it.y(0);
        }
      });
    };
    const leave = () => items.forEach((it) => (it.x(0), it.y(0)));
    cloud.addEventListener("pointermove", move);
    cloud.addEventListener("pointerleave", leave);
    return () => {
      cloud.removeEventListener("pointermove", move);
      cloud.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <footer ref={root} aria-labelledby="footer-title" className="relative overflow-hidden px-[var(--pad)] pt-24 md:pt-32">

      <div className="grid gap-12 lg:grid-cols-[1.2fr_1fr] lg:items-end">
        <div data-say-wrap className="flex items-end gap-4">
          <h2 id="footer-title" className="display whitespace-nowrap text-[clamp(4.5rem,13vw,13rem)] leading-[0.9]">
            <span className="mask">
              <span data-say className="inline-block">
                Say
              </span>
            </span>{" "}
            <span className="mask">
              <span data-say className="serif-accent inline-block">
                hi.
              </span>
            </span>
          </h2>
          <span
            className="mb-2 w-[clamp(90px,11vw,170px)] shrink-0 animate-[float_5s_ease-in-out_infinite]"
            onPointerEnter={() => pet.current?.segment(...MOOD_SEGMENTS.love)}
          >
            <Lottie ref={pet} name="hero" poster="smile" mode="manual" className="aspect-square w-full" />
          </span>
        </div>

        <div className="flex flex-col gap-6">
          <p className="max-w-[30ch] text-[20px] leading-[1.4] text-ink/85">Partner with Tezy and bring your vision to life.</p>
          <a href={`mailto:${CONTACT.email}`} className="display group relative inline-block w-fit text-[clamp(1.8rem,3.4vw,2.8rem)]">
            {CONTACT.email}
            <span data-underline aria-hidden className="absolute -bottom-1 left-0 h-[3px] w-full bg-yellow transition-transform duration-500 group-hover:scale-y-[2.5]" />
          </a>
          <div className="flex flex-wrap gap-x-8 gap-y-2 text-[16px] text-ink/60">
            {CONTACT.phones.map((p) => (
              <a key={p} href={`tel:${p.replace(/\s/g, "")}`} className="transition-colors hover:text-ink">
                {p}
              </a>
            ))}
          </div>
          <p className="text-[16px] text-ink/60">{CONTACT.address}</p>
          <div className="flex flex-wrap gap-2">
            <a href="#contact" className="roll-host inline-flex items-center gap-1 rounded-full bg-yellow px-5 py-3 text-[15px] font-semibold text-on-accent">
              <RollText>Start a project</RollText> ↗
            </a>
            {CONTACT.socials.map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noreferrer"
                className="roll-host inline-flex items-center gap-1 rounded-full border border-ink/20 px-5 py-3 text-[15px] font-medium transition-colors hover:border-ink"
              >
                <RollText>{s.label}</RollText> ↗
              </a>
            ))}
          </div>
        </div>
      </div>

      <div data-cloud aria-label="What working with Tezy feels like" role="img" className="mt-20 flex flex-col gap-[clamp(12px,1.6vw,24px)] py-10 md:mt-28">
        {CLOUD.map((row, i) => (
          <div key={i} className={cn("flex flex-wrap items-center gap-x-[clamp(14px,2.2vw,36px)] gap-y-3", i % 2 ? "justify-end" : "justify-start", i === 2 && "justify-center")}>
            {row.map((item, j) => (
              <CloudWord key={j} item={item} />
            ))}
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-4 border-t border-line py-6 text-[13px] text-muted md:flex-row md:items-center md:justify-between">
        <p>© 2025 Tezy — All rights reserved</p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
          {NAV_LINKS.map((l) => (
            <a key={l.href} href={l.href} className="transition-colors hover:text-ink">
              {l.label}
            </a>
          ))}
        </nav>
        <button type="button" onClick={() => scrollTo(0)} className="group inline-flex items-center gap-2 text-ink">
          Back to top
          <span aria-hidden className="inline-block transition-transform duration-500 group-hover:-translate-y-1">
            ↑
          </span>
        </button>
      </div>
    </footer>
  );
}
