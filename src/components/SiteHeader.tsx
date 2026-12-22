"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { RoseMark } from "./RoseMark";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/junk-removal", label: "Junk Removal" },
  { href: "/3d-prints", label: "3D Prints" },
  { href: "/team", label: "Team" },
  { href: "/card", label: "Card & QR" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="site-header">
      <div className="shell header-inner">
        <Link href="/" className="brand" onClick={() => setOpen(false)}>
          <RoseMark />
          <span className="brand-name">
            <strong>Rose Networks</strong>
            <span>Reno & Carson City</span>
          </span>
        </Link>
        <button
          className="menu-toggle"
          type="button"
          aria-expanded={open}
          aria-label="Open menu"
          onClick={() => setOpen((value) => !value)}
        >
          Menu
        </button>
        <nav className={`nav-links ${open ? "open" : ""}`}>
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={pathname === link.href ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {link.label}
            </Link>
          ))}
          <Link href="/junk-removal#quote" className="nav-cta" onClick={() => setOpen(false)}>
            Request a quote
          </Link>
        </nav>
      </div>
    </header>
  );
}
