"use client";

import { useSyncExternalStore } from "react";

/**
 * Tiny store that flips to `true` when the preloader finishes, so
 * sections can start their intro choreography at the right moment.
 */
let booted = false;
const listeners = new Set<() => void>();

export function markBooted() {
  if (booted) return;
  booted = true;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useBooted() {
  return useSyncExternalStore(
    subscribe,
    () => booted,
    () => false,
  );
}

/** Runs `fn` once the intro is over and the main thread is idle. Returns a canceller. */
export function whenIdleAfterBoot(fn: () => void) {
  let cancelled = false;
  let handle = 0;
  const run = () => {
    if (cancelled) return;
    const go = () => !cancelled && fn();
    if ("requestIdleCallback" in window) handle = window.requestIdleCallback(go, { timeout: 2500 });
    else handle = globalThis.setTimeout(go, 600) as unknown as number;
  };
  let unsubscribe = () => {};
  if (booted) run();
  else unsubscribe = subscribe(() => run());
  return () => {
    cancelled = true;
    unsubscribe();
    if ("cancelIdleCallback" in window) window.cancelIdleCallback(handle);
    else globalThis.clearTimeout(handle);
  };
}
