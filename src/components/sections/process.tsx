"use client";

import { useRef, useState } from "react";

import { gsap, MQ_DESKTOP_MOTION, useGSAP } from "@/lib/gsap";
import { STEPS } from "@/lib/content";
import { cn } from "@/lib/cn";
import { useCenteredItem } from "@/lib/use-centered-item";
import { Lottie, type LottieHandle } from "@/components/lottie";
import { RevealText } from "@/components/reveal-text";

/** Idea → Conception → Launch. Pinned horizontal track; each object's Lottie is scrubbed by the scroll. */
export function Process() {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLOListElement>(null);
  const objects = useRef<(LottieHandle | null)[]>([]);
  const [step, setStep] = useState(-1);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ_DESKTOP_MOTION, () => {
        const el = track.current!;
        const distance = () => {
          const last = el.lastElementChild as HTMLElement;
          const pad = parseFloat(getComputedStyle(el).paddingLeft);
          return Math.max(0, last.offsetLeft + last.offsetWidth + pad - el.clientWidth);
        };
        const tween = gsap.to(el, {
          x: () => -distance(),
          ease: "none",
          scrollTrigger: {
            trigger: "[data-proc-pin]",
            start: "top top",
            end: () => `+=${distance() + window.innerHeight * 0.4}`,
            pin: true,
            scrub: 0.6,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              setStep(Math.min(STEPS.length - 1, Math.floor(self.progress * STEPS.length * 0.999)));
              gsap.set("[data-proc-fill]", { scaleX: self.progress });
            },
          },
        });
        gsap.utils.toArray<HTMLElement>("[data-step]").forEach((card, i) => {
          // Card drifts in with a tilt; its object animates frame by frame with the scroll.
          gsap.from(card, {
            rotate: 6,
            yPercent: 8,
            ease: "none",
            scrollTrigger: { trigger: card, containerAnimation: tween, start: "left right", end: "left 55%", scrub: true },
          });
          gsap.to(
            {},
            {
              scrollTrigger: {
                trigger: card,
                containerAnimation: tween,
                start: "left 80%",
                end: "right 30%",
                scrub: true,
                onUpdate: (self) => objects.current[i]?.scrub(self.progress),
              },
            },
          );
        });
        return () => setStep(-1);
      });
    },
    { scope: root },
  );

  // Phones: the step you swipe to lights up and its object plays.
  useCenteredItem(root, "[data-step]", (i) => {
    setStep(i);
    objects.current[i]?.play();
  });

  return (
    <section ref={root} id="process" tabIndex={-1} aria-labelledby="process-title" className="relative bg-surface outline-none">
      <div data-proc-pin className="flex min-h-screen flex-col justify-center gap-14 overflow-hidden py-24 lg:h-screen lg:py-0">
        <div className="flex flex-wrap items-end justify-between gap-6 px-[var(--pad)]">
          <RevealText id="process-title" className="display text-[clamp(2.8rem,7.4vw,7.6rem)] leading-[0.88]">
            Idea → <span className="serif-accent">conception</span> → launch
          </RevealText>
          <div aria-hidden className="hidden h-[3px] w-[220px] overflow-hidden rounded-full bg-line lg:block">
            <div data-proc-fill className="h-full origin-left scale-x-0 bg-yellow" />
          </div>
        </div>

        <ol ref={track} className="flex snap-x snap-mandatory gap-5 overflow-x-auto px-[var(--pad)] pb-4 [scrollbar-width:none] lg:snap-none lg:overflow-visible">
          {STEPS.map((s, i) => {
            const on = i === step;
            return (
              <li
                key={s.step}
                data-step
                onPointerEnter={() => objects.current[i]?.play()}
                className={cn(
                  "relative flex h-[min(60vh,540px)] min-h-[440px] w-[82vw] max-w-[460px] shrink-0 snap-center flex-col justify-between overflow-hidden rounded-[32px] p-7 transition-colors duration-500 lg:w-[31vw]",
                  on ? "bg-blue" : "bg-bg",
                )}
              >
                <span className={cn("display text-[clamp(4rem,6vw,6.5rem)] leading-[0.8] transition-colors duration-500", on ? "text-yellow" : "text-ink/10")}>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <Lottie
                  ref={(h) => {
                    objects.current[i] = h;
                  }}
                  name={s.object}
                  poster={s.idle}
                  mode="manual"
                  className="w-[min(50%,210px)] self-center"
                />
                <div>
                  <h3 className="display text-[clamp(1.8rem,2.6vw,2.6rem)] leading-[1]">{s.title}</h3>
                  <p className={cn("mt-3 max-w-[32ch] text-[16px] leading-[1.5]", on ? "text-ink/85" : "text-ink/55")}>{s.text}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
