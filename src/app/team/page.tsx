import type { Metadata } from "next";
import { TeamAvatar } from "@/components/TeamAvatar";
import { listTeamMembers } from "@/lib/db";

export const metadata: Metadata = {
  title: "Meet the Team",
  description:
    "Luis Montes, Founder of Rose Networks, with Nicolas Montes, Santi Montes, and Kalyn Schreter reporting to him.",
};

const FOCAL: Record<string, string> = {
  luis: "center 28%",
  nicolas: "62% 18%",
  santi: "58% 16%",
  kalyn: "center 22%",
};

function initialsFor(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default function TeamPage() {
  const members = listTeamMembers();
  const founder = members.find((member) => !member.reportsTo);
  const reports = members.filter((member) => member.reportsTo);

  return (
    <main>
      <section className="page-hero">
        <div className="shell">
          <p className="eyebrow">Family-run, with clear structure</p>
          <h1>Meet the Team</h1>
          <p className="lede">
            Rose Networks works like family, and it runs with a clear line of accountability. Luis Montes is the Founder. Nicolas, Santi, and Kalyn report to him.
          </p>
        </div>
      </section>

      {founder ? (
        <section className="section">
          <div className="shell">
            <article className="founder-card">
              <TeamAvatar
                className="founder-photo"
                initials={initialsFor(founder.name)}
                name={founder.name}
                photoSrc={founder.photoUrl}
                objectPosition={FOCAL[founder.id] ?? "center top"}
              />
              <div>
                <p className="section-kicker">Founder</p>
                <h2 className="section-title">{founder.name}</h2>
                <p className="role">{founder.title}</p>
                <p className="section-copy">{founder.bio}</p>
                <p className="muted">Rose Networks · Reno & Carson City, NV</p>
              </div>
            </article>
          </div>
        </section>
      ) : null}

      <section className="section">
        <div className="shell">
          <div className="org-bridge" aria-hidden="true">
            <span />
          </div>
          <p className="section-kicker">Reporting to Founder</p>
          <h2 className="section-title">Direct reports</h2>
          <p className="section-copy">
            Nicolas, Santi, and Kalyn report to Luis Montes. The crew stays close, and each person has a clear title and a clear reporting line.
          </p>
          <div className="report-grid">
            {reports.map((person) => (
              <article className="report-card" key={person.id}>
                <TeamAvatar
                  className="report-photo"
                  initials={initialsFor(person.name)}
                  name={person.name}
                  photoSrc={person.photoUrl}
                  objectPosition={FOCAL[person.id] ?? "center top"}
                />
                <h3>{person.name}</h3>
                <p className="role">{person.title}</p>
                <p className="report-line">Reports to {person.reportsTo} / Founder</p>
                <p>{person.bio}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="shell story">
          <div>
            <p className="section-kicker">Why local</p>
            <h2 className="section-title">Family-run in Northern Nevada</h2>
            <p className="section-copy">
              When you book through Rose Networks, you are not handed off to a national franchise script. Kalyn handles intake and scheduling, Nicolas leads junk removal, and Luis oversees the work across every division.
            </p>
            <p className="section-copy">
              The team operates like family, and they observe clear structure and accountability. Questions go to the people who will actually do the work, with Luis as Founder at the top of that line.
            </p>
          </div>
          <aside className="panel">
            <h3>How the crew is organized</h3>
            <p className="muted">Luis Montes — Founder</p>
            <p className="muted">Nicolas Montes — Lead Removal Expert, reports to Luis</p>
            <p className="muted">Santi Montes — Lead Little Brother, reports to Luis</p>
            <p className="muted">Kalyn Schreter — Administrative Scheduler, reports to Luis</p>
          </aside>
        </div>
      </section>
    </main>
  );
}
