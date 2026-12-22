import Link from "next/link";
import { contactLabel } from "@/lib/site";
import type { SiteSettings } from "@/lib/types";

export function SiteFooter({ settings }: { settings: SiteSettings }) {
  const contact = contactLabel(settings);

  return (
    <footer className="site-footer">
      <div className="shell footer-grid">
        <div>
          <h3>Rose Networks</h3>
          <p>Locally owned in Carson City & Reno, NV. Junk removal, custom 3D prints, and the family crew that runs both.</p>
        </div>
        <div>
          <h3>Explore</h3>
          <Link href="/junk-removal">Junk Removal</Link>
          <Link href="/3d-prints">3D Prints</Link>
          <Link href="/team">Meet the Team</Link>
          <Link href="/card">Business Card & QR</Link>
        </div>
        <div>
          <h3>Contact</h3>
          <p>{contact.phone}</p>
          <p>{contact.email}</p>
          <p>rosenetworks.net</p>
        </div>
      </div>
    </footer>
  );
}
