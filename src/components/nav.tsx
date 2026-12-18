"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";

import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { useBooted } from "@/lib/boot";
import { NAV_LINKS } from "@/lib/content";
import { cn } from "@/lib/cn";
import { TezyLogo } from "./logo";
import { RollText } from "./roll-text";

export function Nav() {
  const root = useRef<HTMLElement>(null);
  const booted = useBooted();
  const [active, setActive] = useState<string>("");
  const [open, setOpen] = useState(false);

  // Intro + hide-on-scroll-down / show-on-scroll-up.
  useGSAP(
    () => {
      if (!booted) return;
      const pills = gsap.utils.toArray<HTMLElement>("[data-pill]");
      gsap.from(pills, { yPercent: -160, opacity: 0, duration: 1.2, stagger: 0.08, delay: 0.35 });
      const st = ScrollTrigger.create({
        start: 200,
        end: "max",
        onUpdate: (self) => {
          gsap.to(root.current, { yPercent: self.direction === 1 ? -150 : 0, duration: 0.6, ease: "expo.out", overwrite: true });
        },
        onLeaveBack: () => gsap.to(root.current, { yPercent: 0, duration: 0.6, overwrite: true }),
      });
      return () => st.kill();
    },
    { dependencies: [booted], scope: root },
  );

  // Active section tracking.
  useEffect(() => {
    const ids = NAV_LINKS.map((l) => l.href.slice(1));
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" },
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <header ref={root} className="fixed inset-x-0 top-0 z-50 px-3 pt-3 md:px-6 md:pt-5">
        <nav aria-label="Main" className="flex items-center justify-between gap-3">
          <a
            href="#top"
            data-pill
            className="flex items-center gap-4 rounded-full bg-surface/80 px-5 py-3 backdrop-blur-xl"
            aria-label="Tezy — back to top"
          >
            <TezyLogo />
          </a>

          <ul data-pill className="hidden items-center gap-1 rounded-2xl bg-surface/80 p-1.5 backdrop-blur-xl md:flex">
            {NAV_LINKS.map((l) => {
              const isActive = active === l.href.slice(1);
              return (
                <li key={l.href}>
                  <a
                    href={l.href}
                    aria-current={isActive ? "true" : undefined}
                    className={cn(
                      "roll-host relative block rounded-full px-4 py-2.5 text-[14px] font-medium transition-colors duration-300",
                      isActive ? "text-on-accent" : "text-ink/60 hover:text-ink",
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="nav-pill"
                        className="absolute inset-0 -z-0 rounded-full bg-yellow"
                        transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      />
                    )}
                    <span className="relative">
                      <RollText>{l.label}</RollText>
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>

          <div data-pill className="flex items-center gap-1.5 rounded-full bg-surface/80 p-1.5 backdrop-blur-xl">
            <a
              href="#contact"
              className="roll-host group relative overflow-hidden rounded-full bg-ink px-4 py-2.5 text-[13px] font-semibold text-bg sm:px-5 sm:text-[14px]"
            >
              <span className="relative z-10 inline-flex items-center gap-1">
                <span className="sm:hidden">
                  <RollText>Let&apos;s talk</RollText>
                </span>
                <span className="hidden sm:inline">
                  <RollText>Start a project</RollText>
                </span>
                <span className="inline-block transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
                  ↗
                </span>
              </span>
            </a>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="mobile-menu"
              className="grid size-10 place-items-center rounded-full bg-surface-2 md:hidden"
            >
              <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
              <span aria-hidden className="relative block h-3 w-4">
                <span className={cn("absolute left-0 top-0 h-[1.5px] w-full bg-ink transition-transform", open && "translate-y-[5px] rotate-45")} />
                <span className={cn("absolute bottom-0 left-0 h-[1.5px] w-full bg-ink transition-transform", open && "-translate-y-[5px] -rotate-45")} />
              </span>
            </button>
          </div>
        </nav>
      </header>

      <div
        id="mobile-menu"
        hidden={!open}
        className="fixed inset-0 z-40 flex flex-col justify-end bg-bg/95 p-6 pb-10 backdrop-blur-xl md:hidden"
      >
        <ul className="flex flex-col gap-2">
          {NAV_LINKS.map((l, i) => (
            <li key={l.href} style={{ animation: open ? `menuIn .7s ${i * 0.06}s var(--ease-out-expo) both` : undefined }}>
              <a href={l.href} onClick={() => setOpen(false)} className="display block text-[15vw] leading-[1]">
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <style>{`@keyframes menuIn{from{transform:translateY(60%);opacity:0}to{transform:none;opacity:1}}`}</style>
      </div>
    </>
  );
}
