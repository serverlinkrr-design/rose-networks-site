import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { getSettings, insertQuote, uploadDir } from "@/lib/db";
import {
  cleanMultiline,
  cleanText,
  isCity,
  isContact,
  isLoadSize,
  isMaterial,
  isSafeHttpUrl,
  isServiceType,
  makeReference,
  safeUploadName,
} from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_FILE_BYTES = 20 * 1024 * 1024;

export async function POST(request: Request) {
  const settings = getSettings();
  const contentType = request.headers.get("content-type") ?? "";

  let fields: Record<string, string> = {};
  let file: File | null = null;

  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData();
    for (const [key, value] of form.entries()) {
      if (typeof value === "string") fields[key] = value;
    }
    const uploaded = form.get("file");
    if (uploaded instanceof File && uploaded.size > 0) file = uploaded;
  } else {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) {
      return Response.json({ error: "Send the quote request as a form." }, { status: 400 });
    }
    for (const [key, value] of Object.entries(body)) {
      if (typeof value === "string") fields[key] = value;
    }
  }

  const serviceType = cleanText(fields.serviceType, 12);
  if (!isServiceType(serviceType)) {
    return Response.json({ error: "Choose junk removal or 3D prints." }, { status: 400 });
  }

  if (serviceType === "junk" && !settings.junkAccepting) {
    return Response.json(
      { error: "Junk removal bookings are paused right now. Please check back soon." },
      { status: 409 },
    );
  }
  if (serviceType === "print" && !settings.printAccepting) {
    return Response.json(
      { error: "3D print orders are paused right now. Please check back soon." },
      { status: 409 },
    );
  }

  const name = cleanText(fields.name, 80);
  const contact = cleanText(fields.contact, 120);
  const city = cleanText(fields.city, 40);
  const details = cleanMultiline(fields.details, 4000);

  if (name.length < 2) {
    return Response.json({ error: "Please enter your name." }, { status: 400 });
  }
  if (!isContact(contact)) {
    return Response.json({ error: "Enter a phone number or email so we can reach you." }, { status: 400 });
  }
  if (!isCity(city)) {
    return Response.json({ error: "Choose a city from the list." }, { status: 400 });
  }
  if (details.length < 8) {
    return Response.json({ error: "Tell us a little more about the project." }, { status: 400 });
  }

  const payload: Record<string, string> = {};
  let fileName: string | null = null;
  let fileStored: string | null = null;

  if (serviceType === "junk") {
    const loadSize = cleanText(fields.loadSize, 40);
    const preferredWindow = cleanText(fields.preferredWindow, 120);
    if (!isLoadSize(loadSize)) {
      return Response.json({ error: "Choose an estimated load size." }, { status: 400 });
    }
    if (preferredWindow.length < 2) {
      return Response.json({ error: "Share a preferred date or time window." }, { status: 400 });
    }
    payload.loadSize = loadSize;
    payload.preferredWindow = preferredWindow;
  } else {
    const material = cleanText(fields.material, 40);
    const quantity = cleanText(fields.quantity, 20);
    const fileLink = cleanText(fields.fileLink, 500);
    if (!isMaterial(material)) {
      return Response.json({ error: "Choose a material preference." }, { status: 400 });
    }
    if (!/^\d{1,5}$/.test(quantity) || Number(quantity) < 1) {
      return Response.json({ error: "Enter a quantity of at least 1." }, { status: 400 });
    }
    if (fileLink && !isSafeHttpUrl(fileLink)) {
      return Response.json({ error: "File links must start with http:// or https://." }, { status: 400 });
    }
    payload.material = material;
    payload.quantity = quantity;
    if (fileLink) payload.fileLink = fileLink;

    if (file) {
      if (file.size > MAX_FILE_BYTES) {
        return Response.json({ error: "Uploaded files must be 20 MB or smaller." }, { status: 400 });
      }
      const safeName = safeUploadName(file.name);
      if (!safeName) {
        return Response.json({ error: "Upload an STL, 3MF, or OBJ file." }, { status: 400 });
      }
      const stored = `${Date.now()}-${randomBytes(6).toString("hex")}${path.extname(safeName).toLowerCase()}`;
      await mkdir(uploadDir(), { recursive: true });
      const bytes = Buffer.from(await file.arrayBuffer());
      await writeFile(path.join(uploadDir(), stored), bytes);
      fileName = safeName;
      fileStored = stored;
    }
  }

  const quote = insertQuote({
    reference: makeReference(serviceType),
    serviceType,
    name,
    contact,
    city,
    details,
    payload,
    fileName,
    fileStored,
  });

  return Response.json({
    ok: true,
    reference: quote.reference,
    serviceType: quote.serviceType,
  });
}
