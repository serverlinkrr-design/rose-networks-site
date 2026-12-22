import type { Metadata } from "next";
import { CardActions } from "@/components/CardActions";
import { RoseMark } from "@/components/RoseMark";

export const metadata: Metadata = {
  title: "Business Card & QR",
  description: "Printable Rose Networks business card preview and QR code for rosenetworks.net.",
};

export default function CardPage() {
  return (
    <main>
      <section className="page-hero no-print">
        <div className="shell">
          <p className="eyebrow">Print kit</p>
          <h1>Business Card & QR</h1>
          <p className="lede">
            Front and back at a standard 3.5″ × 2″ ratio. The QR code opens https://rosenetworks.net.
          </p>
          <div style={{ marginTop: "1.2rem" }}>
            <CardActions />
          </div>
        </div>
      </section>

      <section className="section">
        <div className="shell">
          <div className="card-stage">
            <article className="biz-card" aria-label="Business card front">
              <div className="biz-front">
                <div style={{ display: "flex", alignItems: "center", gap: "0.7rem" }}>
                  <RoseMark />
                  <div>
                    <div style={{ letterSpacing: "0.16em", fontSize: "0.68rem", color: "#ebc98a" }}>
                      LOCALLY OWNED
                    </div>
                    <div style={{ color: "#d9d0c6", fontSize: "0.82rem" }}>Reno & Carson City, NV</div>
                  </div>
                </div>
                <h2>Rose Networks</h2>
                <div className="biz-domain">rosenetworks.net</div>
                <div className="biz-meta">
                  Junk Removal • 3D Prints • Rose Networks
                  <br />
                  Reno & Carson City, NV
                </div>
              </div>
            </article>

            <article className="biz-card" aria-label="Business card back">
              <div className="biz-back">
                <div className="qr-frame">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/api/qr" alt="QR code for https://rosenetworks.net" width={150} height={150} />
                </div>
                <strong style={{ marginTop: "0.55rem", fontSize: "0.95rem" }}>Scan for Rose Networks</strong>
                <span style={{ fontSize: "0.78rem", marginTop: "0.2rem" }}>
                  Junk Removal • 3D Prints
                  <br />
                  Reno & Carson City, NV
                </span>
              </div>
            </article>
          </div>
        </div>
      </section>
    </main>
  );
}
