import QRCode from "qrcode";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TARGET = "https://rosenetworks.net";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const download = url.searchParams.get("download") === "1";
  const png = await QRCode.toBuffer(TARGET, {
    type: "png",
    width: 1024,
    margin: 2,
    color: { dark: "#1a1214", light: "#f7f1ea" },
    errorCorrectionLevel: "H",
  });

  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=86400",
      ...(download
        ? { "Content-Disposition": 'attachment; filename="rosenetworks-qr.png"' }
        : {}),
    },
  });
}
