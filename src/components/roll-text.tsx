import type { CSSProperties } from "react";

/**
 * Letters roll up to a copy of themselves when the closest `.roll-host`
 * (link or button) is hovered or focused. Screen readers get the plain text.
 */
export function RollText({ children }: { children: string }) {
  return (
    <>
      <span className="sr-only">{children}</span>
      <span aria-hidden className="roll">
        {Array.from(children).map((ch, i) => (
          <span key={i} style={{ "--i": i } as CSSProperties}>
            {ch}
          </span>
        ))}
      </span>
    </>
  );
}
