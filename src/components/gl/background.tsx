"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

import { whenIdleAfterBoot } from "@/lib/boot";

const NightField = dynamic(() => import("./night-field"), {
  ssr: false,
  loading: () => null,
});

/** WebGL background, loaded once the page is idle. A CSS gradient sits underneath until then. */
export function Background() {
  const [ready, setReady] = useState(false);
  useEffect(() => whenIdleAfterBoot(() => setReady(true)), []);

  return (
    <>
      <div
        aria-hidden
        className="fixed inset-0 -z-20"
        style={{ background: "radial-gradient(60% 50% at 50% 70%, rgba(37,49,255,0.35), transparent 70%), #0b0b0f" }}
      />
      {ready && <NightField />}
    </>
  );
}
