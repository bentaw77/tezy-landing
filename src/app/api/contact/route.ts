interface Brief {
  name: string;
  email: string;
  company?: string;
  message: string;
}

function parse(body: unknown): Brief | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const brief = {
    name: str(b.name, 120),
    email: str(b.email, 200),
    company: str(b.company, 160),
    message: str(b.message, 5000),
  };
  if (!brief.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(brief.email) || brief.message.length < 10) return null;
  return brief;
}

/**
 * Receives a project brief from the landing page form.
 * TODO: forward to the team inbox (e.g. Resend / SMTP). Until then it answers 503 so the
 * form hands the brief to the visitor's email app instead of pretending it was delivered.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }
  const brief = parse(body);
  if (!brief) return Response.json({ ok: false, error: "Invalid brief" }, { status: 422 });

  return Response.json({ ok: false, error: "Email delivery is not configured" }, { status: 503 });
}
