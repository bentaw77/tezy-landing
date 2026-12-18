import { cn } from "@/lib/cn";

/** Tezy mark (traced from the 2025 brand cover) + wordmark. */
export function TezyMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 440 370" className={cn("block", className)} aria-hidden fill="currentColor">
      <path d="M5 5H212L230 52L170 145L138 110H72Z" />
      <path d="M242 52H440L390 148H318L238 262L180 165Z" />
      <path d="M168 165L248 310L212 365L122 222Z" />
    </svg>
  );
}

export function TezyLogo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <TezyMark className="h-[22px] w-auto" />
      <span className="text-[22px] font-semibold tracking-[-0.04em]">Tezy</span>
    </span>
  );
}
