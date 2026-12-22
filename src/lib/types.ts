export const CITIES = [
  "Reno",
  "Carson City",
  "Sparks",
  "Dayton",
  "Washoe Valley",
  "Other",
] as const;

export const LOAD_SIZES = [
  "Single Item",
  "Quarter Truck",
  "Half Truck",
  "Full Truck",
  "Not Sure",
] as const;

export const MATERIALS = ["PLA", "PETG", "ABS/ASA", "TPU", "Not Sure"] as const;

export const QUOTE_STATUSES = [
  "New",
  "Quoted",
  "Scheduled",
  "In Progress",
  "Completed",
  "Lost",
] as const;

export const PAYMENT_STATUSES = ["unpaid", "deposit", "paid"] as const;

export const PAYMENT_METHODS = ["cash", "card", "zelle", "venmo", "invoice", "other"] as const;

export const CREW_MEMBERS = [
  "Luis Montes",
  "Nicolas Montes",
  "Santi Montes",
  "Kalyn Schreter",
] as const;

export type City = (typeof CITIES)[number];
export type LoadSize = (typeof LOAD_SIZES)[number];
export type Material = (typeof MATERIALS)[number];
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export type CrewMember = (typeof CREW_MEMBERS)[number];
export type ServiceType = "junk" | "print";

export type SiteSettings = {
  phone: string;
  email: string;
  banner: string;
  serviceArea: string;
  junkAccepting: boolean;
  printAccepting: boolean;
};

export type TeamMember = {
  id: string;
  name: string;
  title: string;
  reportsTo: string | null;
  sortOrder: number;
  photoUrl: string;
  bio: string;
};

export type QuoteRecord = {
  id: number;
  reference: string;
  serviceType: ServiceType;
  status: QuoteStatus;
  name: string;
  contact: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  details: string;
  payload: Record<string, string>;
  fileName: string | null;
  fileStored: string | null;
  notes: string;
  quotedAmount: number | null;
  finalAmount: number | null;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod | "";
  scheduledAt: string;
  assignedCrew: string;
  source: string;
  isSample: boolean;
  createdAt: string;
  updatedAt: string;
};

export type DivisionMetrics = {
  revenue: number;
  jobs: number;
};

export type DashboardMetrics = {
  collectedRevenue: number;
  pendingBalance: number;
  openQuotes: number;
  openQuoteValue: number;
  scheduledJobs: number;
  winRate: number | null;
  junk: DivisionMetrics;
  print: DivisionMetrics;
};

export const DEFAULT_SETTINGS: SiteSettings = {
  phone: "",
  email: "",
  banner: "Booking Same-Week Pickups & Custom Prints",
  serviceArea: "Reno, Carson City, Sparks, Dayton, Mound House, Washoe Valley",
  junkAccepting: true,
  printAccepting: true,
};

export function jobAmount(quote: Pick<QuoteRecord, "finalAmount" | "quotedAmount">): number {
  if (quote.finalAmount != null && quote.finalAmount > 0) return quote.finalAmount;
  if (quote.quotedAmount != null && quote.quotedAmount > 0) return quote.quotedAmount;
  return 0;
}

export function formatMoney(value: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);
}

export function divisionLabel(serviceType: ServiceType): string {
  return serviceType === "junk" ? "Junk Removal" : "3D Prints";
}
