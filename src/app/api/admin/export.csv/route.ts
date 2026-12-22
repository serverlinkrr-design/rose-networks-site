import { listAllQuotes } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { divisionLabel } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function csvCell(value: string | number | null | undefined): string {
  const text = value == null ? "" : String(value);
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export async function GET(request: Request) {
  const auth = requireAdmin(request);
  if (auth instanceof Response) return auth;

  const header = [
    "reference",
    "division",
    "status",
    "customer",
    "phone",
    "email",
    "address",
    "city",
    "details",
    "quoted_amount",
    "final_amount",
    "payment_status",
    "payment_method",
    "scheduled_at",
    "assigned_crew",
    "sample",
    "created_at",
    "updated_at",
  ];

  const rows = listAllQuotes().map((quote) =>
    [
      quote.reference,
      divisionLabel(quote.serviceType),
      quote.status,
      quote.name,
      quote.phone,
      quote.email,
      quote.address,
      quote.city,
      quote.details,
      quote.quotedAmount,
      quote.finalAmount,
      quote.paymentStatus,
      quote.paymentMethod,
      quote.scheduledAt,
      quote.assignedCrew,
      quote.isSample ? "yes" : "no",
      quote.createdAt,
      quote.updatedAt,
    ]
      .map(csvCell)
      .join(","),
  );

  const csv = [header.join(","), ...rows].join("\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="rose-networks-sales.csv"',
      "Cache-Control": "private, no-store",
    },
  });
}
