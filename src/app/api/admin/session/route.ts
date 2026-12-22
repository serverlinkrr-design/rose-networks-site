import {
  adminPasswordConfigured,
  clearSessionCookie,
  createSessionToken,
  getAdminSession,
  isDemoAdminMode,
  passwordsMatch,
  sessionCookie,
} from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  return Response.json({
    authenticated: Boolean(session),
    demoMode: isDemoAdminMode(),
    passwordConfigured: adminPasswordConfigured(),
  });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { password?: string; demo?: boolean };

  if (isDemoAdminMode()) {
    if (!body.demo) {
      return Response.json({ error: "Use one-click demo access while ADMIN_PASSWORD is unset." }, { status: 400 });
    }
    const token = createSessionToken(true);
    return new Response(JSON.stringify({ ok: true, demoMode: true }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Set-Cookie": sessionCookie(token),
      },
    });
  }

  const password = typeof body.password === "string" ? body.password : "";
  if (!passwordsMatch(password)) {
    return Response.json({ error: "That password did not match." }, { status: 401 });
  }

  const token = createSessionToken(false);
  return new Response(JSON.stringify({ ok: true, demoMode: false }), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Set-Cookie": sessionCookie(token),
    },
  });
}

export async function DELETE() {
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Set-Cookie": clearSessionCookie(),
    },
  });
}
