import type { TeamMember } from "./types";

export const TEAM_SEED: TeamMember[] = [
  {
    id: "luis",
    name: "Luis Montes",
    title: "Founder",
    reportsTo: null,
    sortOrder: 1,
    photoUrl: "/images/team/luis.jpg",
    bio: "Founder of Rose Networks. Luis oversees every division, including Reno & Carson City 3D Prints, Junk Removal, and RoseReplay.",
  },
  {
    id: "nicolas",
    name: "Nicolas Montes",
    title: "Lead Removal Expert",
    reportsTo: "Luis Montes",
    sortOrder: 2,
    photoUrl: "/images/team/nicolas.jpg",
    bio: "Reports to Luis Montes, Founder. Nicolas leads Reno & Carson City Junk Removal operations.",
  },
  {
    id: "santi",
    name: "Santi Montes",
    title: "Lead Little Brother",
    reportsTo: "Luis Montes",
    sortOrder: 3,
    photoUrl: "/images/team/santi.jpg",
    bio: "Reports to Luis Montes, Founder. Santi works the field with the crew under that same clear line of accountability.",
  },
  {
    id: "kalyn",
    name: "Kalyn Schreter",
    title: "Administrative Scheduler",
    reportsTo: "Luis Montes",
    sortOrder: 4,
    photoUrl: "/images/team/kalyn.jpg",
    bio: "Reports to Luis Montes, Founder. Kalyn manages scheduling, client intake, and coordination.",
  },
];
