import { getSettings, updateSettings } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { cleanText } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = requireAdmin(request);
  if (auth instanceof Response) return auth;
  return Response.json(getSettings());
}

export async function PUT(request: Request) {
  const auth = requireAdmin(request);
  if (auth instanceof Response) return auth;

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) {
    return Response.json({ error: "Send the site controls as JSON." }, { status: 400 });
  }

  const current = getSettings();
  const next = updateSettings({
    phone: typeof body.phone === "string" ? cleanText(body.phone, 40) : current.phone,
    email: typeof body.email === "string" ? cleanText(body.email, 120) : current.email,
    banner: typeof body.banner === "string" ? cleanText(body.banner, 180) : current.banner,
    serviceArea: typeof body.serviceArea === "string" ? cleanText(body.serviceArea, 180) : current.serviceArea,
    junkAccepting:
      typeof body.junkAccepting === "boolean" ? body.junkAccepting : current.junkAccepting,
    printAccepting:
      typeof body.printAccepting === "boolean" ? body.printAccepting : current.printAccepting,
  });

  return Response.json(next);
}
