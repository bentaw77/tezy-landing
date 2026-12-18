"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

import { gsap, MQ_MOTION, useGSAP } from "@/lib/gsap";
import { SERVICES } from "@/lib/content";
import { useCenteredItem } from "@/lib/use-centered-item";
import { useMedia } from "@/lib/use-media";
import { cn } from "@/lib/cn";
import { Lottie, type LottieHandle } from "@/components/lottie";
import { RevealText } from "@/components/reveal-text";

const DEAL_ROTATE = [-14, 9, -7, 12];

/** "Pick a cartridge." Four service cartridges you insert by click, keyboard, dragging down, or swiping to it on touch. */
export function Services() {
  const root = useRef<HTMLElement>(null);
  const objects = useRef<(LottieHandle | null)[]>([]);
  const [active, setActive] = useState(1);
  const canDrag = useMedia("(hover: hover) and (pointer: fine) and (min-width: 1024px)");

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ_MOTION, () => {
        gsap.from("[data-cart-wrap]", {
          y: 260,
          rotate: (i) => DEAL_ROTATE[i % 4],
          opacity: 0,
          duration: 1.4,
          stagger: 0.09,
          ease: "expo.out",
          scrollTrigger: { trigger: "[data-shelf]", start: "top 85%" },
        });
      });
    },
    { scope: root },
  );

  const insert = (i: number) => {
    objects.current[i]?.play();
    if (i === active) return;
    setActive(i);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const card = root.current?.querySelector<HTMLElement>(`[data-cart="${i}"]`);
    const wipe = card?.querySelector("[data-wipe]");
    if (!card || !wipe) return;
    gsap
      .timeline()
      .fromTo(card, { y: 0 }, { y: 40, duration: 0.18, ease: "power2.in" })
      .to(card, { y: 0, duration: 1, ease: "elastic.out(1, 0.45)" })
      .fromTo(wipe, { scaleY: 0, transformOrigin: "bottom" }, { scaleY: 1, duration: 0.45, ease: "expo.out" }, 0.05)
      .set(wipe, { transformOrigin: "top" })
      .to(wipe, { scaleY: 0, duration: 0.5, ease: "expo.inOut" });
  };

  // Phones: swiping a cartridge to the centre plugs it in.
  useCenteredItem(root, "[data-cart-wrap]", insert);

  const svc = SERVICES[active];

  return (
    <section
      ref={root}
      id="services"
      tabIndex={-1}
      aria-labelledby="services-title"
      className="relative z-10 overflow-hidden rounded-t-[clamp(28px,4vw,64px)] bg-surface px-[var(--pad)] pb-24 pt-24 outline-none md:pb-36 md:pt-32"
    >
      <div className="mb-14 grid gap-8 md:mb-20 lg:grid-cols-[1fr_minmax(0,360px)] lg:items-end">
        <RevealText id="services-title" className="display text-[clamp(3.2rem,10vw,10.5rem)] leading-[0.85]">
          Pick a <span className="serif-accent">cartridge.</span>
        </RevealText>
        <p className="text-[18px] leading-[1.5] text-ink/65">Four modules, one studio. Plug in one — or run them all for the full product lifecycle.</p>
      </div>

      <div
        data-shelf
        role="group"
        aria-label="Services — pick one to see details"
        className="-mx-[var(--pad)] flex snap-x snap-mandatory gap-4 overflow-x-auto px-[var(--pad)] pb-10 pt-6 [scrollbar-width:none] lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0"
      >
        {SERVICES.map((s, i) => {
          const on = i === active;
          return (
            <div key={s.code} data-cart-wrap className="w-[78vw] max-w-[360px] shrink-0 snap-center lg:w-auto lg:max-w-none">
              <motion.div
                drag={canDrag && !on ? "y" : false}
                dragConstraints={{ top: 0, bottom: 120 }}
                dragElastic={0.25}
                dragSnapToOrigin
                onDragEnd={(_, info) => info.offset.y > 70 && insert(i)}
                className="h-full"
              >
                <button
                  type="button"
                  aria-pressed={on}
                  data-cart={i}
                  data-cursor={on ? undefined : "Plug in"}
                  onClick={() => insert(i)}
                  onPointerEnter={() => objects.current[i]?.play()}
                  className={cn(
                    "group relative flex h-full min-h-[520px] w-full flex-col overflow-hidden rounded-[30px] p-5 text-left transition-[background-color,transform,box-shadow] duration-500 ease-[var(--ease-out-expo)]",
                    on ? "-rotate-3 bg-blue shadow-[0_40px_90px_-30px_rgba(37,49,255,0.9)]" : "bg-bg hover:-translate-y-4 hover:-rotate-2",
                  )}
                >
                  <span data-wipe aria-hidden className="pointer-events-none absolute inset-0 z-20 scale-y-0 bg-[#5a64ff] mix-blend-screen" />
                  <span className={cn("relative grid aspect-square place-items-center overflow-hidden rounded-[22px]", on ? "bg-[#0d0f73]" : "bg-surface-2")}>
                    <span aria-hidden className="absolute inset-0" style={{ background: "radial-gradient(50% 50% at 50% 60%, rgba(37,49,255,0.7), transparent 75%)" }} />
                    <Lottie
                      ref={(h) => {
                        objects.current[i] = h;
                      }}
                      name={s.object}
                      poster={s.idle}
                      mode="manual"
                      className="relative w-[74%] transition-transform duration-700 ease-[var(--ease-spring)] group-hover:scale-110"
                    />
                  </span>
                  <span className="display mt-6 text-[clamp(1.7rem,2.3vw,2.2rem)] leading-[1]">{s.title}</span>
                  <span className="mb-6 mt-4 flex flex-col gap-1.5">
                    {s.items.map((it) => (
                      <span key={it} className={cn("text-[15px]", on ? "text-ink/85" : "text-ink/55")}>
                        {it}
                      </span>
                    ))}
                  </span>
                  <span
                    className={cn(
                      "mt-auto flex h-12 items-center justify-center rounded-full text-[15px] font-semibold transition-colors",
                      on ? "bg-yellow text-on-accent" : "border border-ink/15 text-ink/70 group-hover:border-ink group-hover:text-ink",
                    )}
                  >
                    {on ? "Plugged in ✓" : "Insert"}
                  </span>
                </button>
              </motion.div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 min-h-[4.5rem]" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={active}
            initial={{ y: 24, opacity: 0, filter: "blur(8px)" }}
            animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
            exit={{ y: -24, opacity: 0, filter: "blur(8px)" }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="display max-w-[34ch] text-[clamp(1.5rem,2.6vw,2.4rem)] leading-[1.1] text-ink/85"
          >
            <span className="serif-accent">{svc.title} —</span> {svc.summary}
          </motion.p>
        </AnimatePresence>
      </div>
    </section>
  );
}
