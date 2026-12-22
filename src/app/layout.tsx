import type { Metadata } from "next";
import { Fraunces, Outfit } from "next/font/google";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { loadPublicSettings } from "@/lib/site";
import "./globals.css";

const display = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
});

const sans = Outfit({
  subsets: ["latin"],
  variable: "--font-sans",
});

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://rosenetworks.net"),
  title: {
    default: "Rose Networks | Reno & Carson City, NV",
    template: "%s | Rose Networks",
  },
  description:
    "Rose Networks is a locally owned Northern Nevada hub for junk removal and custom 3D prints in Reno and Carson City.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = loadPublicSettings();

  return (
    <html lang="en">
      <body className={`${display.variable} ${sans.variable}`}>
        <SiteHeader />
        {children}
        <SiteFooter settings={settings} />
      </body>
    </html>
  );
}
