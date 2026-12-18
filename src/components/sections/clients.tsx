import { CLIENTS } from "@/lib/content";
import { Marquee } from "@/components/marquee";

/** Trusted-by band: oversized client names on a velocity marquee. */
export function Clients() {
  return (
    <section aria-labelledby="clients-title" className="py-20 md:py-28">
      <h2 id="clients-title" className="display mb-10 px-[var(--pad)] text-[clamp(1.6rem,2.6vw,2.4rem)] text-ink/60">
        Trusted by teams at
      </h2>
      <Marquee speed={50} className="border-y border-line py-6">
        {CLIENTS.map((c) => (
          <span
            key={c}
            className="display-tight flex items-center gap-10 pr-10 text-[clamp(2.8rem,6vw,6rem)] leading-none text-ink/20 transition-colors duration-300 hover:text-yellow"
          >
            {c}
            <span aria-hidden className="text-[0.45em] text-blue">
              ✦
            </span>
          </span>
        ))}
      </Marquee>
    </section>
  );
}
