"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import { gsap, MQ_DESKTOP_MOTION, MQ_MOTION, MQ_TOUCH_MOTION, useGSAP } from "@/lib/gsap";
import { useBooted } from "@/lib/boot";
import { MOOD_SEGMENTS, type MoodKey } from "@/lib/content";
import { HeroScreen } from "@/components/hero-screen";
import { HeroToys, type HeroToysHandle } from "@/components/hero-toys";
import { Lottie, type LottieHandle } from "@/components/lottie";
import { Magnetic } from "@/components/magnetic";
import { RollText } from "@/components/roll-text";

const WORD = "TEZY";
const REACT_MOODS: MoodKey[] = ["wink", "love", "laugh", "wow"];

function Chip({ name, poster, label }: { name: string; poster: string; label: string }) {
  return (
    <span
      data-chip
      className="relative mx-[0.08em] inline-grid size-[0.95em] -translate-y-[0.06em] place-items-center rounded-[0.24em] bg-surface-2 align-middle shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_24px_50px_-18px_rgba(37,49,255,0.8)]"
    >
      <Lottie name={name} poster={poster} mode="hover" alt={label} className="size-[0.8em]" />
    </span>
  );
}

/**
 * Hero: headline with live Lottie chips, Tezy Pet sitting on a giant TEZY
 * wordmark, and Pocket Lab toys that rain onto the letters (grab & throw them).
 * Scrolling flips gravity, knocks the letters down and dives into the CRT.
 */
export function Hero() {
  const root = useRef<HTMLElement>(null);
  const mascotBox = useRef<HTMLDivElement>(null);
  const mascot = useRef<LottieHandle>(null);
  const wordmark = useRef<HTMLParagraphElement>(null);
  const colliders = useRef<HTMLElement[]>([]);
  const toys = useRef<HeroToysHandle>(null);
  const busyUntil = useRef(0);
  const booted = useBooted();
  const [inside, setInside] = useState(false);
  // Showreel art is fetched once the visitor starts scrolling, not on first load.
  const [warm, setWarm] = useState(false);
  const [fontSize, setFontSize] = useState<number | null>(null);

  const mood = useCallback((m: MoodKey, force = false) => {
    const now = performance.now();
    if (!force && now < busyUntil.current) return;
    const [a, b] = MOOD_SEGMENTS[m];
    busyUntil.current = now + (b - a) * 10;
    mascot.current?.segment(a, b);
  }, []);

  // Fit the wordmark to the full width.
  useLayoutEffect(() => {
    const el = wordmark.current;
    if (!el) return;
    const fit = () => {
      el.style.fontSize = "100px";
      const fitWidth = (100 * el.parentElement!.clientWidth) / el.scrollWidth;
      const section = el.closest("section");
      const size = Math.min(fitWidth, (section?.clientHeight ?? window.innerHeight) * 0.52);
      el.style.fontSize = `${size}px`;
      setFontSize(size);
    };
    fit();
    document.fonts.ready.then(fit);
    // Observe the boxes rather than window resize: the pinned section keeps its
    // old size until ScrollTrigger refreshes, which happens after the resize event.
    const ro = new ResizeObserver(fit);
    ro.observe(el.parentElement!);
    const section = el.closest("section");
    if (section) ro.observe(section);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const letters = Array.from(wordmark.current?.querySelectorAll<HTMLElement>("[data-fall]") ?? []);
    colliders.current = mascotBox.current ? [...letters, mascotBox.current] : letters;
  }, [fontSize]);

  // Idle blink.
  useEffect(() => {
    if (!booted) return;
    const id = window.setInterval(() => mood("blink"), 4200);
    return () => window.clearInterval(id);
  }, [booted, mood]);

  // Intro.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ_MOTION, () => {
        const lines = gsap.utils.toArray<HTMLElement>("[data-line]");
        const letters = gsap.utils.toArray<HTMLElement>("[data-letter]");
        gsap.set(lines, { yPercent: 120, rotate: 3 });
        gsap.set("[data-chip]", { scale: 0, rotate: -45 });
        gsap.set("[data-fade]", { y: 30, opacity: 0 });
        gsap.set(letters, { yPercent: 105 });
        gsap.set(mascotBox.current, { yPercent: -140, rotate: -12 });
        if (!booted) return;
        gsap
          .timeline({ delay: 0.1 })
          .to(letters, { yPercent: 0, duration: 1.4, stagger: 0.07, ease: "expo.out" })
          .to(lines, { yPercent: 0, rotate: 0, duration: 1.3, stagger: 0.08, ease: "expo.out" }, 0.15)
          .to("[data-chip]", { scale: 1, rotate: 0, duration: 1.1, stagger: 0.1, ease: "elastic.out(1, 0.5)" }, 0.6)
          .to("[data-fade]", { y: 0, opacity: 1, duration: 1, stagger: 0.08 }, 0.7)
          .to(mascotBox.current, { yPercent: 0, rotate: 0, duration: 1.3, ease: "bounce.out" }, 0.45)
          .add(() => mood("wink", true), 1.6);
      });
    },
    { scope: root, dependencies: [booted] },
  );

  // Scroll: gravity flips, letters fall, camera dives into the CRT.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ_DESKTOP_MOTION, () => {
        const q = gsap.utils.selector(root);
        const box = mascotBox.current!;
        const host = root.current!;
        const cx = () => box.offsetLeft + box.offsetWidth * 0.35;
        const cy = () => box.offsetTop + box.offsetHeight * 0.49;
        const scale = () => (Math.max(window.innerWidth, host.offsetHeight * 1.2) / (box.offsetWidth * 0.42)) * 1.25;

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: host,
            start: "top top",
            end: "+=200%",
            pin: true,
            scrub: 0.8,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              toys.current?.setGravity(self.progress > 0.015 ? -2.2 : 1);
              setInside(self.progress > 0.62);
              if (self.progress > 0.015) setWarm(true);
            },
          },
        });
        tl.to(q("[data-out]"), { yPercent: -60, opacity: 0, stagger: 0.02, duration: 0.18 }, 0)
          .to(
            q("[data-fall]"),
            { yPercent: 120, rotate: (i) => [-18, 12, -10, 20][i % 4], stagger: { each: 0.03, from: "center" }, duration: 0.22, ease: "power2.in" },
            0,
          )
          .to(box, { x: () => window.innerWidth / 2 - cx(), y: () => host.offsetHeight / 2 - cy(), scale, duration: 0.72, ease: "power3.in" }, 0.06)
          .fromTo(q("[data-screen]"), { clipPath: "circle(0% at 50% 50%)" }, { clipPath: "circle(78% at 50% 50%)", duration: 0.2, ease: "power2.out" }, 0.6)
          .to(box, { opacity: 0, duration: 0.04 }, 0.8)
          .from(q("[data-screen-copy]"), { y: 80, opacity: 0, stagger: 0.04, duration: 0.15, ease: "power3.out" }, 0.7)
          .to({}, { duration: 0.15 });
        return () => {
          setInside(false);
          toys.current?.setGravity(1);
        };
      });

      // Phones and tablets: no pin. As the hero leaves, the copy lifts away, the
      // letters drop, Tezy Pet lags behind and the toys float off; all of it reverses.
      mm.add(MQ_TOUCH_MOTION, () => {
        const q = gsap.utils.selector(root);
        const host = root.current!;
        let floating = false;
        gsap
          .timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: host,
              start: "top top",
              end: "bottom top",
              scrub: 0.4,
              onUpdate: (self) => {
                // Hysteresis, so a resting thumb near the top does not toggle gravity.
                const next = self.progress > (floating ? 0.04 : 0.14);
                if (next === floating) return;
                floating = next;
                toys.current?.setGravity(next ? -1.8 : 1);
              },
            },
          })
          .to(q("[data-out]"), { yPercent: -35, opacity: 0, stagger: 0.03, duration: 0.4 }, 0.04)
          .to(
            q("[data-fall]"),
            { yPercent: 115, rotate: (i) => [-16, 10, -8, 18][i % 4], stagger: { each: 0.05, from: "edges" }, duration: 0.45, ease: "power2.in" },
            0.1,
          )
          .to(mascotBox.current, { y: () => host.offsetHeight * 0.22, scale: 1.08, duration: 1 }, 0);
        return () => toys.current?.setGravity(1);
      });
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      id="top"
      tabIndex={-1}
      aria-labelledby="hero-title"
      className="relative h-[100svh] min-h-[600px] overflow-hidden outline-none [--floor:1.25rem] md:min-h-[680px] md:[--floor:0px]"
      style={{ ["--wm" as string]: `${fontSize ?? 0}px` }}
    >
      {/* Copy */}
      <div className="pointer-events-none relative z-[4] flex flex-col gap-5 px-[var(--pad)] pt-24 md:gap-8 md:pt-32 lg:flex-row lg:items-start lg:justify-between">
        <h1 id="hero-title" className="display max-w-[16ch] text-[min(10.6vw,3.4rem)] leading-[0.95] md:text-[clamp(2.5rem,5.3vw,5.8rem)] [&_a]:pointer-events-auto">
          <span data-out className="mask">
            <span data-line className="inline-block">
              We design <Chip name="ui-ux-design" poster="idle" label="UI/UX design" /> &amp;
            </span>
          </span>{" "}
          <span data-out className="mask">
            <span data-line className="inline-block">
              build <Chip name="development" poster="code" label="Development" /> products
            </span>
          </span>{" "}
          <span data-out className="mask">
            <span data-line className="inline-block">
              that feel <span className="serif-accent text-[1.12em]">tech it eazy.</span>
            </span>
          </span>
        </h1>

        <div data-out className="flex max-w-[360px] flex-col gap-5 md:gap-6 lg:pt-3">
          <p data-fade className="text-[16px] leading-[1.5] text-ink/70 md:text-[17px]">
            A Bandung studio designing, building and maintaining digital products for enterprises, government and
            startups.
          </p>
          <div data-fade className="pointer-events-auto flex flex-wrap gap-2">
            <Magnetic>
              <a href="#contact" className="roll-host inline-flex h-12 items-center gap-2 rounded-full bg-yellow px-6 text-[15px] font-semibold text-on-accent">
                <RollText>Start a project</RollText> <span aria-hidden>↗</span>
              </a>
            </Magnetic>
            <Magnetic>
              <a href="#work" className="roll-host inline-flex h-12 items-center rounded-full border border-ink/20 px-6 text-[15px] font-medium transition-colors hover:border-ink">
                <RollText>See the work</RollText>
              </a>
            </Magnetic>
          </div>
        </div>
      </div>

      {/* Mascot (offset-positioned so the zoom maths stay exact) */}
      <div
        ref={mascotBox}
        data-cursor="Poke me"
        onPointerEnter={() => mood(REACT_MOODS[Math.floor(Math.random() * REACT_MOODS.length)])}
        onClick={() => mood("laugh", true)}
        className="absolute z-[2] cursor-pointer will-change-transform [--m:clamp(150px,min(52vw,100svh_-_500px),240px)] [--sit:calc(var(--floor)_+_var(--wm)*0.76_-_var(--m)*0.12)] md:[--m:clamp(220px,min(34vw,50vh),560px)] md:[--sit:calc(var(--wm)*0.42)]"
        style={{
          width: "var(--m)",
          height: "var(--m)",
          left: "calc(62% - var(--m) / 2)",
          bottom: "var(--sit)",
          transformOrigin: "35% 49%",
        }}
      >
        <Lottie ref={mascot} name="hero" poster="smile" mode="manual" load="idle" alt="Tezy Pet, a blue CRT mascot" className="h-full w-full" />
      </div>

      {/* Giant wordmark: whole on phones, sunk into the floor from tablet up */}
      <div aria-hidden className="absolute inset-x-[var(--pad)] bottom-[var(--floor)] z-[1] flex justify-center">
        <p
          ref={wordmark}
          className="display-tight flex w-max whitespace-nowrap leading-[0.78] text-ink md:translate-y-[20%]"
          style={{ fontSize: fontSize ? `${fontSize}px` : "20vw", fontVariationSettings: '"opsz" 96, "wdth" 100', letterSpacing: "-0.02em" }}
        >
          {WORD.split("").map((ch, i) => (
            <span key={i} data-fall className="mask !pb-0">
              <span data-letter className="inline-block">
                <span className="inline-block origin-bottom transition-transform duration-500 ease-[var(--ease-spring)] hover:scale-x-[1.06] hover:scale-y-[0.84]">
                  {ch}
                </span>
              </span>
            </span>
          ))}
        </p>
      </div>

      <HeroToys ref={toys} world={root} colliders={colliders} mascot={mascotBox} start={booted && fontSize !== null} onMascotHit={() => mood("wow", true)} />

      {/* Inside the screen */}
      <div data-screen aria-hidden={!inside} className="absolute inset-0 z-[6] hidden bg-[#050507] lg:block" style={{ clipPath: "circle(0% at 50% 50%)" }}>
        <div aria-hidden className="absolute inset-0" style={{ background: "radial-gradient(70% 70% at 50% 50%, rgba(226,255,59,0.08), transparent 70%)" }} />
        <HeroScreen active={inside} warm={warm} />
        <div aria-hidden className="scanlines pointer-events-none absolute inset-0" />
        <div aria-hidden className="pointer-events-none absolute inset-0 shadow-[inset_0_0_180px_60px_rgba(0,0,0,0.9)]" />
      </div>
    </section>
  );
}
