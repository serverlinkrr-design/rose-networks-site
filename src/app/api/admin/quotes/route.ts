import { insertQuote, listQuotes } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import {
  cleanMultiline,
  cleanText,
  isCrewMember,
  isPaymentMethod,
  isPaymentStatus,
  isServiceType,
  makeReference,
  normalizeStatus,
  parseAmount,
} from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = requireAdmin(request);
  if (auth instanceof Response) return auth;

  const url = new URL(request.url);
  const service = url.searchParams.get("service") ?? "all";
  const status = url.searchParams.get("status") ?? "all";
  const payment = url.searchParams.get("payment") ?? "all";
  const query = url.searchParams.get("q") ?? "";

  const quotes = listQuotes({
    serviceType: service === "all" || isServiceType(service) ? service : "all",
    status: status === "all" ? "all" : normalizeStatus(status) ?? "all",
    paymentStatus: payment === "all" || isPaymentStatus(payment) ? payment : "all",
    query,
  });

  return Response.json({ quotes });
}

export async function POST(request: Request) {
  const auth = requireAdmin(request);
  if (auth instanceof Response) return auth;

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return Response.json({ error: "Send the new quote as JSON." }, { status: 400 });

  const serviceType = typeof body.serviceType === "string" ? body.serviceType : "";
  if (!isServiceType(serviceType)) {
    return Response.json({ error: "Choose Junk Removal or 3D Prints." }, { status: 400 });
  }

  const name = cleanText(body.name, 80);
  const phone = cleanText(body.phone, 40);
  const email = cleanText(body.email, 120);
  const address = cleanText(body.address, 180);
  const city = cleanText(body.city, 40) || "Other";
  const details = cleanMultiline(body.details, 4000);
  const notes = cleanMultiline(body.notes, 4000);
  const contact = phone || email;

  if (name.length < 2) return Response.json({ error: "Enter the customer name." }, { status: 400 });
  if (!contact) return Response.json({ error: "Enter a phone number or email." }, { status: 400 });
  if (details.length < 3) return Response.json({ error: "Add a short job summary." }, { status: 400 });

  const status = typeof body.status === "string" ? normalizeStatus(body.status) ?? "New" : "New";
  const paymentStatus =
    typeof body.paymentStatus === "string" && isPaymentStatus(body.paymentStatus)
      ? body.paymentStatus
      : "unpaid";
  const paymentMethod =
    typeof body.paymentMethod === "string" && isPaymentMethod(body.paymentMethod)
      ? body.paymentMethod
      : "";
  const assignedCrew =
    typeof body.assignedCrew === "string" && (body.assignedCrew === "" || isCrewMember(body.assignedCrew))
      ? body.assignedCrew
      : "";

  const quote = insertQuote({
    reference: makeReference(serviceType),
    serviceType,
    status,
    name,
    contact,
    phone,
    email,
    address,
    city,
    details,
    notes,
    quotedAmount: parseAmount(body.quotedAmount),
    finalAmount: parseAmount(body.finalAmount),
    paymentStatus,
    paymentMethod,
    scheduledAt: cleanText(body.scheduledAt, 40),
    assignedCrew,
    source: "manual",
  });

  return Response.json({ quote });
}
