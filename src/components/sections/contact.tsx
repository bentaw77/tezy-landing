"use client";

/* eslint-disable @next/next/no-img-element */
import { useId, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";

import { gsap, MQ_MOTION, useGSAP } from "@/lib/gsap";
import { CONTACT, LAB } from "@/lib/content";
import { cn } from "@/lib/cn";
import { Lottie, type LottieHandle } from "@/components/lottie";
import { RollText } from "@/components/roll-text";
import { PhysicsObjects } from "@/components/physics-objects";

type Status = "idle" | "sending" | "sent" | "mailto" | "error";
type Errors = Partial<Record<"name" | "email" | "message", string>>;

interface FieldProps {
  name: string;
  label: string;
  type?: string;
  textarea?: boolean;
  autoComplete?: string;
  required?: boolean;
  error?: string;
}

function Field({ name, label, type = "text", textarea, autoComplete, required, error }: FieldProps) {
  const id = useId();
  const cls =
    "peer w-full resize-none border-0 border-b bg-transparent pb-3 pt-1 text-[17px] text-ink outline-none transition-colors duration-300 placeholder:text-transparent focus:border-yellow focus-visible:outline-none";
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-[14px] font-medium text-ink/55">
        {label}
        {required && <span className="text-yellow"> *</span>}
      </label>
      {textarea ? (
        <textarea
          id={id}
          name={name}
          rows={3}
          required={required}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-err` : undefined}
          className={cn(cls, error ? "border-[#ff6b6b]" : "border-line")}
        />
      ) : (
        <input
          id={id}
          name={name}
          type={type}
          autoComplete={autoComplete}
          required={required}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-err` : undefined}
          className={cn(cls, error ? "border-[#ff6b6b]" : "border-line")}
        />
      )}
      {error && (
        <p id={`${id}-err`} className="text-[13px] text-[#ff8a8a]">
          {error}
        </p>
      )}
    </div>
  );
}

function validate(data: FormData): Errors {
  const errors: Errors = {};
  if (!String(data.get("name") ?? "").trim()) errors.name = "Tell us your name.";
  const email = String(data.get("email") ?? "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Enter a valid email address.";
  if (String(data.get("message") ?? "").trim().length < 10) errors.message = "A sentence or two about the project, please.";
  return errors;
}

/** Blue "Let's collaborate" panel: physics playground + project brief form. */
export function Contact() {
  const root = useRef<HTMLElement>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [errors, setErrors] = useState<Errors>({});
  const mail = useRef<LottieHandle>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ_MOTION, () => {
        gsap.fromTo(
          "[data-contact-panel]",
          { clipPath: "inset(40px 6% 0px 6% round 48px)" },
          {
            clipPath: "inset(0px 0% 0px 0% round 32px)",
            ease: "none",
            scrollTrigger: { trigger: "[data-contact-panel]", start: "top bottom", end: "top 30%", scrub: true },
          },
        );
        gsap.from("[data-contact-title] > span > span", {
          yPercent: 110,
          stagger: 0.08,
          duration: 1.2,
          scrollTrigger: { trigger: "[data-contact-title]", start: "top 85%" },
        });
      });
    },
    { scope: root },
  );

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const errs = validate(data);
    setErrors(errs);
    const firstError = Object.keys(errs)[0];
    if (firstError) {
      (form.elements.namedItem(firstError) as HTMLElement | null)?.focus();
      return;
    }
    setStatus("sending");
    mail.current?.play();
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(data)),
      });
      if (res.status === 503) {
        // No mail service yet: open the visitor's email app with the brief filled in.
        const text = (k: string) => String(data.get(k) ?? "").trim();
        const subject = `Project brief from ${text("name")}`;
        const body = [text("message"), "", text("name"), text("company"), text("email")].filter((l, i) => l || i === 1).join("\n");
        window.location.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        setStatus("mailto");
        return;
      }
      if (!res.ok) throw new Error(`Request failed: ${res.status}`);
      setStatus("sent");
      form.reset();
      window.setTimeout(() => setStatus("idle"), 6000);
    } catch {
      setStatus("error");
    }
  };

  const mailState = status === "sending" ? "send" : status === "sent" ? "sent" : "idle";

  return (
    <section ref={root} id="contact" tabIndex={-1} aria-labelledby="contact-title" className="px-3 py-16 outline-none md:px-[var(--pad)] md:py-24">
      <div data-contact-panel className="relative overflow-hidden rounded-[32px] bg-blue">
        <div
          aria-hidden
          className="absolute inset-0 opacity-60"
          style={{ background: "radial-gradient(60% 60% at 15% 0%, rgba(255,255,255,0.18), transparent 60%)" }}
        />
        <div className="relative grid lg:grid-cols-[1.1fr_1fr]">
          {/* Left: title + physics */}
          <div className="relative flex min-h-[420px] flex-col p-6 md:min-h-[520px] md:p-10 lg:min-h-[760px]">
            <PhysicsObjects />
            <h2
              id="contact-title"
              data-contact-title
              className="display pointer-events-none relative z-10 text-[clamp(3rem,7vw,7rem)] leading-[0.9]"
            >
              <span className="mask">
                <span className="inline-block">Got an idea?</span>
              </span>
              <br />
              <span className="mask">
                <span className="inline-block">
                  Let&apos;s make it{" "}
                  <span className="serif-accent">eazy.</span>
                </span>
              </span>
            </h2>
            <p className="pointer-events-none relative z-10 mt-6 hidden text-[17px] text-ink/75 md:block">Go on, throw things around.</p>
          </div>

          {/* Right: form */}
          <div className="relative z-10 p-3 md:p-6">
            <form noValidate onSubmit={onSubmit} className="flex h-full flex-col gap-7 rounded-[24px] bg-bg p-6 md:p-10" aria-describedby="form-intro">
              <div>
                <h3 className="display text-[clamp(2rem,3vw,2.8rem)] leading-[1]">Start a project</h3>
                <p id="form-intro" className="mt-2 text-[15px] text-muted">
                  Tell us what you want to build. We reply within 1–2 working days.
                </p>
              </div>
              <Field name="name" label="Name" autoComplete="name" required error={errors.name} />
              <Field name="email" label="Email address" type="email" autoComplete="email" required error={errors.email} />
              <Field name="company" label="Company name" autoComplete="organization" />
              <Field name="message" label="Project description" textarea required error={errors.message} />

              <div className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-2">
                <button
                  type="submit"
                  disabled={status === "sending"}
                  className="roll-host group inline-flex h-14 items-center gap-3 rounded-full bg-yellow pl-3 pr-7 text-[16px] font-semibold text-on-accent transition-transform duration-300 hover:-translate-y-0.5 disabled:opacity-70"
                >
                  <Lottie ref={mail} name="mail" poster={mailState} mode="hover" className="size-10 transition-transform duration-500 group-hover:-rotate-12" />
                  {status === "sending" ? "Sending…" : <RollText>Send project brief</RollText>}
                </button>
                <p className="text-[14px] text-muted">
                  or write to{" "}
                  <a href={`mailto:${CONTACT.email}`} className="text-ink underline decoration-yellow underline-offset-4">
                    {CONTACT.email}
                  </a>
                </p>
              </div>
              <p role="status" aria-live="polite" className="sr-only">
                {status === "sent" ? "Brief received. We will reply within 1 to 2 working days." : status === "mailto" ? "Your email app should open with the brief. Press send there." : status === "error" ? "Sending failed. Please email us instead." : ""}
              </p>
              {status === "mailto" && (
                <p className="text-[14px] text-yellow">
                  Your email app should open with the brief filled in — press send there. If nothing opens, write to {CONTACT.email}.
                </p>
              )}
              {status === "error" && (
                <p className="text-[14px] text-[#ff8a8a]">
                  Something went wrong. Please try again or email {CONTACT.email}.
                </p>
              )}
            </form>
          </div>
        </div>
      </div>

      {/* Success toast */}
      <AnimatePresence>
        {status === "sent" && (
          <motion.div
            initial={{ y: 120, opacity: 0, rotate: 6 }}
            animate={{ y: 0, opacity: 1, rotate: -2 }}
            exit={{ y: 120, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 20 }}
            className="fixed inset-x-0 bottom-5 z-[60] mx-auto flex w-[min(92vw,420px)] items-center gap-4 rounded-[20px] bg-yellow p-3 pr-6 text-on-accent shadow-2xl"
            aria-hidden
          >
            <img src={LAB("hero", "love")} alt="" className="size-16" />
            <div>
              <p className="font-semibold">Brief received!</p>
              <p className="text-[14px] opacity-75">We&apos;ll reply within 1–2 working days.</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
