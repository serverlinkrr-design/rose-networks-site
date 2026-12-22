import type { Metadata } from "next";
import { JunkQuoteForm } from "@/components/JunkQuoteForm";
import { loadPublicSettings } from "@/lib/site";

export const metadata: Metadata = {
  title: "Junk Removal",
  description: "Reno and Carson City junk removal from the Rose Networks family crew.",
};

const SERVICES = [
  {
    title: "Garage & Home Cleanouts",
    copy: "Clear a garage, spare room, or whole-house pile without renting a truck or spending the weekend on it.",
  },
  {
    title: "Furniture & Appliance Removal",
    copy: "Sofas, mattresses, dressers, washers, and the awkward pieces that never fit in a regular bin.",
  },
  {
    title: "Yard & Construction Debris",
    copy: "Yard waste, remodel leftovers, and job-site clutter hauled off so the space is usable again.",
  },
  {
    title: "Storage Unit & Estate Cleanouts",
    copy: "Storage units, move-outs, and estate jobs handled with a clear plan and a swept-up finish.",
  },
  {
    title: "Curbside & Fast Hauls",
    copy: "Single items and quick loads when you need it gone this week, not after a long waitlist.",
  },
];

export default function JunkRemovalPage() {
  const settings = loadPublicSettings();

  return (
    <main>
      <section className="page-hero">
        <div className="shell">
          <p className="eyebrow">Reno & Carson City, NV</p>
          <h1>Junk Removal</h1>
          <p className="lede">
            Fast haul-away and cleanouts from a local crew. Request a quote online, Kalyn confirms the window, and Luis, Nicolas, and Santi haul it away.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="shell">
          <p className="section-kicker">Services</p>
          <h2 className="section-title">What we haul</h2>
          <div className="service-grid">
            {SERVICES.map((service) => (
              <article className="service-card" key={service.title}>
                <h3>{service.title}</h3>
                <p>{service.copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="shell">
          <p className="section-kicker">How it works</p>
          <h2 className="section-title">Three steps, then it is gone.</h2>
          <div className="step-grid">
            <article className="step-card">
              <div className="step-num">01</div>
              <h3>Request a quote online</h3>
              <p>Tell us the city, load size, and what needs to go. You get a reference number right away.</p>
            </article>
            <article className="step-card">
              <div className="step-num">02</div>
              <h3>Kalyn confirms the window</h3>
              <p>Kalyn Schreter, our Administrative Scheduler, confirms your pickup window and any access notes.</p>
            </article>
            <article className="step-card">
              <div className="step-num">03</div>
              <h3>The brothers haul and sweep</h3>
              <p>Luis, Nicolas, and Santi haul it away and sweep up so the space is ready to use again.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="section" id="quote">
        <div className="shell">
          <p className="section-kicker">Quote request</p>
          <h2 className="section-title">Request a Junk Removal Quote</h2>
          <p className="section-copy">
            Share the job details and a phone number or email. This form saves straight to the Rose Networks inbox.
          </p>
          <div className="panel form-panel">
            <JunkQuoteForm accepting={settings.junkAccepting} />
          </div>
        </div>
      </section>
    </main>
  );
}
