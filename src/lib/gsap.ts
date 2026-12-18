"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);
  gsap.defaults({ ease: "expo.out", duration: 1 });
}

/** Media query shared by every scroll choreography: desktop + motion allowed. */
export const MQ_MOTION = "(prefers-reduced-motion: no-preference)";
export const MQ_DESKTOP_MOTION = "(min-width: 1024px) and (prefers-reduced-motion: no-preference)";
/** Phones and tablets: lighter, unpinned choreography. */
export const MQ_TOUCH_MOTION = "(max-width: 1023.98px) and (prefers-reduced-motion: no-preference)";

export { gsap, ScrollTrigger, SplitText, useGSAP };
