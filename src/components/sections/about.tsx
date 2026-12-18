"use client";

import { useRef, type ReactNode } from "react";

import { gsap, MQ_MOTION, ScrollTrigger, SplitText, useGSAP } from "@/lib/gsap";
import { VALUES } from "@/lib/content";
import { Lottie, type LottieHandle } from "@/components/lottie";
import { Marquee } from "@/components/marquee";

function InlineObject({ name, poster, handle }: { name: string; poster: string; handle: (h: LottieHandle | null) => void }) {
  return (
    <span data-inline-obj className="mx-[0.08em] inline-grid size-[1.1em] place-items-center rounded-[0.26em] bg-surface-2 align-middle">
      <Lottie ref={handle} name={name} poster={poster} mode="hover" className="size-[0.9em]" />
    </span>
  );
}

function Band({ children, tone, reverse }: { children: ReactNode; tone: "blue" | "yellow"; reverse?: boolean }) {
  return (
    <div
      className={
        tone === "blue"
          ? "relative z-10 -mx-[6vw] -rotate-[4deg] bg-blue py-4 text-ink shadow-[0_30px_80px_-30px_rgba(37,49,255,0.9)]"
          : "relative -mx-[6vw] -mt-14 rotate-[3deg] bg-yellow py-4 text-on-accent md:-mt-20"
      }
    >
      <Marquee speed={reverse ? 44 : 36} reverse={reverse}>
        {children}
      </Marquee>
    </div>
  );
}

/** Crossing marquee bands + manifesto revealed word by word; Lottie chips act as the reading reaches them. */
export function About() {
  const root = useRef<HTMLElement>(null);
  const chips = useRef<(LottieHandle | null)[]>([]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ_MOTION, () => {
        const statement = root.current!.querySelector("[data-statement]") as HTMLElement;
        const split = new SplitText(statement, { type: "words", wordsClass: "inline-block" });
        gsap.fromTo(
          split.words,
          { opacity: 0.12, filter: "blur(6px)" },
          {
            opacity: 1,
            filter: "blur(0px)",
            ease: "none",
            stagger: 0.1,
            scrollTrigger: { trigger: statement, start: "top 80%", end: "bottom 50%", scrub: true },
          },
        );
        gsap.utils.toArray<HTMLElement>("[data-inline-obj]").forEach((el, i) => {
          gsap.from(el, {
            scale: 0,
            rotate: -120,
            ease: "back.out(2.4)",
            duration: 0.9,
            scrollTrigger: {
              trigger: el,
              start: "top 68%",
              toggleActions: "play none none reverse",
              onEnter: () => chips.current[i]?.play(),
            },
          });
        });
        gsap.from("[data-value]", {
          yPercent: 40,
          opacity: 0,
          stagger: 0.1,
          duration: 1.2,
          scrollTrigger: { trigger: "[data-values]", start: "top 85%" },
        });
        ScrollTrigger.refresh();
        return () => split.revert();
      });
    },
    { scope: root },
  );

  const bandItems = (words: string[], accent: string) =>
    Array.from({ length: 3 }).map((_, i) => (
      <span key={i} className="display-tight flex items-center gap-8 pr-8 text-[clamp(2.4rem,5.4vw,5.2rem)] leading-none">
        {words.map((w) => (
          <span key={w} className="flex items-center gap-8">
            {w}
            <span aria-hidden className={accent}>
              ✦
            </span>
          </span>
        ))}
      </span>
    ));

  return (
    <section ref={root} aria-labelledby="about-title" className="relative">
      <div className="py-16 md:py-24">
        <Band tone="blue">{bandItems(["Let's build your project", "Tech it eazy"], "text-yellow")}</Band>
        <Band tone="yellow" reverse>
          {bandItems(["Design", "Build", "Maintain", "Innovate"], "text-blue")}
        </Band>
      </div>

      <div className="px-[var(--pad)] pb-24 pt-16 md:pb-40 md:pt-24">
        <h2 id="about-title" className="sr-only">
          About Tezy
        </h2>
        <p data-statement className="display max-w-[20ch] text-[clamp(2.2rem,5.6vw,5.6rem)] leading-[1.02]">
          Tezy is a digital partner <InlineObject name="chat" poster="idle" handle={(h) => {
            chips.current[0] = h;
          }} /> that designs, builds and
          maintains <InlineObject name="maintenance" poster="idle" handle={(h) => {
            chips.current[1] = h;
          }} /> products for enterprises,
          government and fast-moving teams — from first sketch to <span className="serif-accent">launch day.</span>{" "}
          <InlineObject name="launch" poster="standby" handle={(h) => {
            chips.current[2] = h;
          }} />
        </p>

        <ul data-values className="mt-24 grid gap-px overflow-hidden rounded-[28px] bg-line md:mt-32 md:grid-cols-3">
          {VALUES.map(([, title, text]) => (
            <li key={title} data-value className="group flex min-h-[180px] flex-col justify-between gap-8 bg-bg p-7 md:min-h-[260px] md:gap-10 md:p-8 transition-colors duration-500 hover:bg-surface">
              <h3 className="display text-[clamp(1.8rem,2.6vw,2.6rem)] leading-[1]">{title}</h3>
              <p className="max-w-[32ch] text-[16px] leading-[1.55] text-ink/60 transition-colors duration-500 group-hover:text-ink/85">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
