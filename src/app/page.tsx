import Link from "next/link";
import { StatusBanner } from "@/components/StatusBanner";
import { loadPublicSettings } from "@/lib/site";

export default function HomePage() {
  const settings = loadPublicSettings();

  return (
    <main>
      <section className="hero">
        <div className="hero-grid" />
        <div className="shell hero-layout">
          <div>
            <p className="eyebrow">Locally owned · Reno & Carson City, NV</p>
            <h1>Rose Networks</h1>
            <p className="lede">
              One Northern Nevada hub for the work Luis Montes, Founder, and the Rose Networks team actually do:
              fast junk removal, custom 3D prints, and a direct line to the people who show up.
            </p>
            <StatusBanner text={settings.banner} />
            <div className="hero-actions">
              <Link className="btn btn-primary" href="/junk-removal#quote">
                Request a junk haul
              </Link>
              <Link className="btn btn-secondary" href="/3d-prints#quote">
                Request a 3D print
              </Link>
            </div>
          </div>
          <aside className="hero-panel" aria-hidden="true">
            <svg className="hero-rose" viewBox="0 0 64 64">
              <g fill="#c4454f">
                <ellipse cx="32" cy="16" rx="9" ry="12" />
                <ellipse cx="44.5" cy="24.5" rx="9" ry="12" transform="rotate(72 44.5 24.5)" />
                <ellipse cx="39.8" cy="38.5" rx="9" ry="12" transform="rotate(144 39.8 38.5)" />
                <ellipse cx="24.2" cy="38.5" rx="9" ry="12" transform="rotate(216 24.2 38.5)" />
                <ellipse cx="19.5" cy="24.5" rx="9" ry="12" transform="rotate(288 19.5 24.5)" />
              </g>
              <circle cx="32" cy="28" r="7" fill="#ebc98a" />
              <circle cx="32" cy="28" r="3" fill="#8d2430" />
              <path d="M32 36v18" stroke="#f6f1ea" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M32 46c-6 .4-10 3.2-12 7" stroke="#d4a15a" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            </svg>
            <div className="hero-stack">
              <div>
                <strong>Junk Removal</strong>
                <span>Cleanouts, haul-away, and same-week windows</span>
              </div>
              <div>
                <strong>3D Prints</strong>
                <span>Parts, prototypes, and small-batch runs</span>
              </div>
              <div>
                <strong>Founder & team</strong>
                <span>Luis Montes, Founder · Nicolas, Santi, and Kalyn report to him</span>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <section className="section">
        <div className="shell">
          <p className="section-kicker">Divisions</p>
          <h2 className="section-title">Everything we run, in one place.</h2>
          <p className="section-copy">
            Pick a lane and you will land with the same local crew — no national call center, no mystery subcontractors.
          </p>
          <div className="card-grid">
            <Link className="action-card" href="/junk-removal">
              <span className="icon-badge">01</span>
              <h3>Reno & Carson City Junk Removal</h3>
              <p>Fast haul-away, cleanouts, and easy scheduling across Northern Nevada.</p>
              <span className="go">
                {settings.junkAccepting ? "See services and request a quote →" : "Bookings paused — view services →"}
              </span>
            </Link>
            <Link className="action-card" href="/3d-prints">
              <span className="icon-badge">02</span>
              <h3>Reno & Carson City 3D Prints</h3>
              <p>Custom parts, prototypes, and prints on demand from a local shop conversation.</p>
              <span className="go">
                {settings.printAccepting ? "Browse materials and request a quote →" : "Orders paused — view the shop →"}
              </span>
            </Link>
            <Link className="action-card" href="/team">
              <span className="icon-badge">03</span>
              <h3>Meet the Team</h3>
              <p>Luis Montes, Founder, with Nicolas, Santi, and Kalyn reporting to him.</p>
              <span className="go">Meet the people who do the work →</span>
            </Link>
            <article className="action-card">
              <span className="icon-badge">04</span>
              <h3>RoseReplay Media</h3>
              <p>Luis’s YouTube channel and the studio side of Rose Networks.</p>
              <div className="button-row" style={{ marginTop: "auto", paddingTop: "1.1rem" }}>
                <a className="btn btn-secondary" href="https://youtube.com/@rosereplay" target="_blank" rel="noreferrer">
                  youtube.com/@rosereplay
                </a>
                <a className="btn btn-amber" href="https://studio.rosenetworks.net">
                  studio.rosenetworks.net
                </a>
              </div>
            </article>
          </div>

          <div className="coverage">
            <p className="section-kicker">Coverage</p>
            <h2 className="section-title" style={{ fontSize: "2rem" }}>
              Serving Northern Nevada
            </h2>
            <p className="section-copy" style={{ marginBottom: 0 }}>
              Based around Reno and Carson City, with regular work across the nearby valley towns.
            </p>
            <div className="chip-row">
              {["Reno", "Carson City", "Sparks", "Dayton", "Mound House", "Washoe Valley"].map((city) => (
                <span className="chip" key={city}>
                  {city}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
