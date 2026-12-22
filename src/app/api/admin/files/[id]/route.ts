import { readFile } from "node:fs/promises";
import path from "node:path";
import { getQuoteById, uploadDir } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = requireAdmin(request);
  if (auth instanceof Response) return auth;

  const { id } = await context.params;
  const quote = getQuoteById(Number(id));
  if (!quote?.fileStored || !quote.fileName) {
    return Response.json({ error: "No file on this quote." }, { status: 404 });
  }

  const stored = path.basename(quote.fileStored);
  const filePath = path.join(uploadDir(), stored);
  try {
    const bytes = await readFile(filePath);
    return new Response(bytes, {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${quote.fileName.replace(/"/g, "")}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return Response.json({ error: "The uploaded file is no longer on disk." }, { status: 404 });
  }
}
