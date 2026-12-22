import type { Metadata } from "next";
import { PrintQuoteForm } from "@/components/PrintQuoteForm";
import { loadPublicSettings } from "@/lib/site";

export const metadata: Metadata = {
  title: "3D Prints",
  description: "Custom 3D prints, prototypes, and replacement parts from Rose Networks in Reno and Carson City.",
};

const SERVICES = [
  {
    title: "Functional & Replacement Parts",
    copy: "Clips, covers, knobs, and the hard-to-find pieces that keep a machine, vehicle, or household item working.",
  },
  {
    title: "Rapid Prototyping",
    copy: "Hold the idea in your hand, check the fit, and revise before you commit to a larger run.",
  },
  {
    title: "Custom Brackets & Fixtures",
    copy: "Mounts, jigs, and shop fixtures sized to the job instead of forced to fit a catalog part.",
  },
  {
    title: "Collectibles & Custom Gifts",
    copy: "One-off prints, desk pieces, and gifts made for a person instead of pulled from a shelf.",
  },
  {
    title: "Small-Batch Runs",
    copy: "A short run of the same part when you need more than one and less than a factory order.",
  },
];

const MATERIALS = [
  {
    name: "PLA",
    use: "Best for indoor display pieces, fit checks, organizers, and gifts. Easy to print cleanly, less happy in a hot car or direct summer sun.",
  },
  {
    name: "PETG",
    use: "Best for everyday functional parts that need more toughness and a bit more heat resistance than PLA, including many household and shop uses.",
  },
  {
    name: "ABS/ASA",
    use: "Best for tougher parts and outdoor or warmer environments. ASA is the usual pick when the piece will live in sun and weather.",
  },
  {
    name: "TPU",
    use: "Best for flexible parts: bumpers, gaskets, grips, and anything that needs to bend, compress, or absorb impact.",
  },
];

export default function PrintsPage() {
  const settings = loadPublicSettings();

  return (
    <main>
      <section className="page-hero">
        <div className="shell">
          <p className="eyebrow">Reno & Carson City, NV</p>
          <h1>3D Prints</h1>
          <p className="lede">
            Custom parts, prototypes, and prints on demand. Send a description, a file link, or an STL and we will quote the job from here.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="shell">
          <p className="section-kicker">Services</p>
          <h2 className="section-title">What we print</h2>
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
          <p className="section-kicker">Materials</p>
          <h2 className="section-title">A clear material guide</h2>
          <p className="section-copy">
            Not sure which plastic fits the job? Pick Not Sure on the form and we will recommend one after we read the use case.
          </p>
          <div className="material-grid">
            {MATERIALS.map((material) => (
              <article className="material-card" key={material.name}>
                <h3>{material.name}</h3>
                <p>{material.use}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="quote">
        <div className="shell">
          <p className="section-kicker">Quote request</p>
          <h2 className="section-title">Request a 3D Print Quote</h2>
          <div className="panel form-panel">
            <PrintQuoteForm accepting={settings.printAccepting} />
          </div>
        </div>
      </section>
    </main>
  );
}
