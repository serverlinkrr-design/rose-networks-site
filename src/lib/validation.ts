import { randomBytes } from "node:crypto";
import {
  CITIES,
  LOAD_SIZES,
  MATERIALS,
  CREW_MEMBERS,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  QUOTE_STATUSES,
  type City,
  type CrewMember,
  type LoadSize,
  type Material,
  type PaymentMethod,
  type PaymentStatus,
  type QuoteStatus,
  type ServiceType,
} from "./types";
import { referenceExists } from "./db";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+]?[\d\s().-]{7,20}$/;

export function cleanText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

export function cleanMultiline(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\r\n/g, "\n").trim().slice(0, max);
}

export function isContact(value: string): boolean {
  return EMAIL_RE.test(value) || PHONE_RE.test(value);
}

export function isCity(value: string): value is City {
  return (CITIES as readonly string[]).includes(value);
}

export function isLoadSize(value: string): value is LoadSize {
  return (LOAD_SIZES as readonly string[]).includes(value);
}

export function isMaterial(value: string): value is Material {
  return (MATERIALS as readonly string[]).includes(value);
}

export function normalizeStatus(value: string): QuoteStatus | null {
  const key = value.trim().toLowerCase().replace(/[_-]+/g, " ");
  const map: Record<string, QuoteStatus> = {
    new: "New",
    quoted: "Quoted",
    scheduled: "Scheduled",
    "in progress": "In Progress",
    completed: "Completed",
    lost: "Lost",
    archived: "Lost",
  };
  return map[key] ?? null;
}

export function isStatus(value: string): value is QuoteStatus {
  return normalizeStatus(value) !== null;
}

export function isPaymentStatus(value: string): value is PaymentStatus {
  return (PAYMENT_STATUSES as readonly string[]).includes(value);
}

export function isPaymentMethod(value: string): value is PaymentMethod {
  return (PAYMENT_METHODS as readonly string[]).includes(value);
}

export function isCrewMember(value: string): value is CrewMember {
  return (CREW_MEMBERS as readonly string[]).includes(value);
}

export function parseAmount(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const amount = typeof value === "number" ? value : Number(String(value).replace(/[$,\s]/g, ""));
  if (!Number.isFinite(amount) || amount < 0 || amount > 1_000_000) return null;
  return Math.round(amount * 100) / 100;
}

export function splitContact(contact: string): { phone: string; email: string } {
  if (EMAIL_RE.test(contact)) return { phone: "", email: contact };
  return { phone: contact, email: "" };
}

export function isServiceType(value: string): value is ServiceType {
  return value === "junk" || value === "print";
}

export function makeReference(serviceType: ServiceType): string {
  const prefix = serviceType === "junk" ? "RN-JR" : "RN-3D";
  for (let i = 0; i < 8; i += 1) {
    const token = randomBytes(3).toString("hex").toUpperCase();
    const reference = `${prefix}-${token}`;
    if (!referenceExists(reference)) return reference;
  }
  return `${prefix}-${Date.now().toString(36).toUpperCase()}`;
}

export function safeUploadName(original: string): string | null {
  const base = original.split(/[/\\]/).pop() ?? "";
  const lower = base.toLowerCase();
  if (!/\.(stl|3mf|obj)$/.test(lower)) return null;
  return base.slice(0, 120);
}

export function isSafeHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}
