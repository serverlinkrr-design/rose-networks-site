import { deleteQuote, getQuoteById, updateQuote } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import {
  cleanMultiline,
  cleanText,
  isCrewMember,
  isPaymentMethod,
  isPaymentStatus,
  isServiceType,
  normalizeStatus,
  parseAmount,
} from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function quoteId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = requireAdmin(request);
  if (auth instanceof Response) return auth;

  const { id } = await context.params;
  const parsedId = quoteId(id);
  if (!parsedId || !getQuoteById(parsedId)) {
    return Response.json({ error: "Unknown quote." }, { status: 404 });
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return Response.json({ error: "Send the job update as JSON." }, { status: 400 });

  if (body.status !== undefined && (typeof body.status !== "string" || !normalizeStatus(body.status))) {
    return Response.json({ error: "Choose a valid status." }, { status: 400 });
  }
  if (body.paymentStatus !== undefined && (typeof body.paymentStatus !== "string" || !isPaymentStatus(body.paymentStatus))) {
    return Response.json({ error: "Choose a valid payment status." }, { status: 400 });
  }
  if (
    body.paymentMethod !== undefined &&
    body.paymentMethod !== "" &&
    (typeof body.paymentMethod !== "string" || !isPaymentMethod(body.paymentMethod))
  ) {
    return Response.json({ error: "Choose a valid payment method." }, { status: 400 });
  }
  if (
    body.assignedCrew !== undefined &&
    body.assignedCrew !== "" &&
    (typeof body.assignedCrew !== "string" || !isCrewMember(body.assignedCrew))
  ) {
    return Response.json({ error: "Choose a crew member from the roster." }, { status: 400 });
  }
  if (body.serviceType !== undefined && (typeof body.serviceType !== "string" || !isServiceType(body.serviceType))) {
    return Response.json({ error: "Choose Junk Removal or 3D Prints." }, { status: 400 });
  }

  const updated = updateQuote(parsedId, {
    serviceType: typeof body.serviceType === "string" && isServiceType(body.serviceType) ? body.serviceType : undefined,
    status: typeof body.status === "string" ? normalizeStatus(body.status) ?? undefined : undefined,
    name: typeof body.name === "string" ? cleanText(body.name, 80) : undefined,
    contact: typeof body.contact === "string" ? cleanText(body.contact, 120) : undefined,
    phone: typeof body.phone === "string" ? cleanText(body.phone, 40) : undefined,
    email: typeof body.email === "string" ? cleanText(body.email, 120) : undefined,
    address: typeof body.address === "string" ? cleanText(body.address, 180) : undefined,
    city: typeof body.city === "string" ? cleanText(body.city, 40) : undefined,
    details: typeof body.details === "string" ? cleanMultiline(body.details, 4000) : undefined,
    notes: typeof body.notes === "string" ? cleanMultiline(body.notes, 4000) : undefined,
    quotedAmount: body.quotedAmount !== undefined ? parseAmount(body.quotedAmount) : undefined,
    finalAmount: body.finalAmount !== undefined ? parseAmount(body.finalAmount) : undefined,
    paymentStatus:
      typeof body.paymentStatus === "string" && isPaymentStatus(body.paymentStatus)
        ? body.paymentStatus
        : undefined,
    paymentMethod:
      body.paymentMethod === ""
        ? ""
        : typeof body.paymentMethod === "string" && isPaymentMethod(body.paymentMethod)
          ? body.paymentMethod
          : undefined,
    scheduledAt: typeof body.scheduledAt === "string" ? cleanText(body.scheduledAt, 40) : undefined,
    assignedCrew:
      body.assignedCrew === ""
        ? ""
        : typeof body.assignedCrew === "string" && isCrewMember(body.assignedCrew)
          ? body.assignedCrew
          : undefined,
  });

  return Response.json({ quote: updated });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = requireAdmin(request);
  if (auth instanceof Response) return auth;

  const { id } = await context.params;
  const parsedId = quoteId(id);
  if (!parsedId || !deleteQuote(parsedId)) {
    return Response.json({ error: "Unknown quote." }, { status: 404 });
  }
  return Response.json({ ok: true });
}
