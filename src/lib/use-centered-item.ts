"use client";

import { useEffect, useRef, type RefObject } from "react";

/**
 * Swipe carousels on phones and tablets: reports the item crossing the centre
 * of the screen, so the card you swipe to becomes the active one.
 */
export function useCenteredItem(host: RefObject<HTMLElement | null>, selector: string, onCenter: (index: number) => void) {
  const callback = useRef(onCenter);
  useEffect(() => {
    callback.current = onCenter;
  });

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const mql = window.matchMedia("(max-width: 1023.98px)");
    let io: IntersectionObserver | null = null;
    const setup = () => {
      io?.disconnect();
      io = null;
      if (!mql.matches) return;
      const items = Array.from(el.querySelectorAll<HTMLElement>(selector));
      io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) if (e.isIntersecting) callback.current(items.indexOf(e.target as HTMLElement));
        },
        { rootMargin: "0px -49% 0px -49%" },
      );
      items.forEach((item) => io!.observe(item));
    };
    setup();
    mql.addEventListener("change", setup);
    return () => {
      mql.removeEventListener("change", setup);
      io?.disconnect();
    };
  }, [host, selector]);
}
