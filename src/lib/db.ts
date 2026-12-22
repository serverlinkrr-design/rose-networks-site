import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import {
  DEFAULT_SETTINGS,
  jobAmount,
  type DashboardMetrics,
  type PaymentMethod,
  type PaymentStatus,
  type QuoteRecord,
  type QuoteStatus,
  type ServiceType,
  type SiteSettings,
  type TeamMember,
} from "./types";
import { TEAM_SEED } from "./team-seed";
import { normalizeStatus, splitContact } from "./validation";

type GlobalDb = {
  roseDb?: Database.Database;
};

const globalStore = globalThis as typeof globalThis & GlobalDb;

function resolvePath(value: string | undefined, fallback: string): string {
  const raw = value?.trim() || fallback;
  return path.isAbsolute(raw) ? raw : path.join(process.cwd(), raw);
}

export function databasePath(): string {
  return resolvePath(process.env.DATABASE_PATH, "./data/rosenetworks.sqlite");
}

export function uploadDir(): string {
  return resolvePath(process.env.UPLOAD_DIR, "./data/uploads");
}

function ensureDirs() {
  fs.mkdirSync(path.dirname(databasePath()), { recursive: true });
  fs.mkdirSync(uploadDir(), { recursive: true });
}

function columnNames(db: Database.Database, table: string): Set<string> {
  const rows = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  return new Set(rows.map((row) => row.name));
}

function addColumn(db: Database.Database, table: string, column: string, definition: string) {
  if (!columnNames(db, table).has(column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

function migrate(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS quotes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference TEXT NOT NULL UNIQUE,
      service_type TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'New',
      name TEXT NOT NULL,
      contact TEXT NOT NULL,
      city TEXT NOT NULL,
      details TEXT NOT NULL,
      payload TEXT NOT NULL,
      file_name TEXT,
      file_stored TEXT,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_quotes_service ON quotes(service_type);
    CREATE INDEX IF NOT EXISTS idx_quotes_status ON quotes(status);
    CREATE INDEX IF NOT EXISTS idx_quotes_created ON quotes(created_at);

    CREATE TABLE IF NOT EXISTS team_members (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      title TEXT NOT NULL,
      reports_to TEXT,
      sort_order INTEGER NOT NULL,
      photo_url TEXT NOT NULL,
      bio TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  addColumn(db, "quotes", "phone", "TEXT NOT NULL DEFAULT ''");
  addColumn(db, "quotes", "email", "TEXT NOT NULL DEFAULT ''");
  addColumn(db, "quotes", "address", "TEXT NOT NULL DEFAULT ''");
  addColumn(db, "quotes", "quoted_amount", "REAL");
  addColumn(db, "quotes", "final_amount", "REAL");
  addColumn(db, "quotes", "payment_status", "TEXT NOT NULL DEFAULT 'unpaid'");
  addColumn(db, "quotes", "payment_method", "TEXT NOT NULL DEFAULT ''");
  addColumn(db, "quotes", "scheduled_at", "TEXT NOT NULL DEFAULT ''");
  addColumn(db, "quotes", "assigned_crew", "TEXT NOT NULL DEFAULT ''");
  addColumn(db, "quotes", "source", "TEXT NOT NULL DEFAULT 'web'");
  addColumn(db, "quotes", "is_sample", "INTEGER NOT NULL DEFAULT 0");

  const insert = db.prepare(
    "INSERT OR IGNORE INTO settings (key, value) VALUES (@key, @value)",
  );
  const seed = db.transaction(() => {
    insert.run({ key: "phone", value: DEFAULT_SETTINGS.phone });
    insert.run({ key: "email", value: DEFAULT_SETTINGS.email });
    insert.run({ key: "banner", value: DEFAULT_SETTINGS.banner });
    insert.run({ key: "serviceArea", value: DEFAULT_SETTINGS.serviceArea });
    insert.run({ key: "junkAccepting", value: DEFAULT_SETTINGS.junkAccepting ? "1" : "0" });
    insert.run({ key: "printAccepting", value: DEFAULT_SETTINGS.printAccepting ? "1" : "0" });
  });
  seed();

  const upsertMember = db.prepare(`
    INSERT INTO team_members (id, name, title, reports_to, sort_order, photo_url, bio, updated_at)
    VALUES (@id, @name, @title, @reportsTo, @sortOrder, @photoUrl, @bio, @updatedAt)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      title = excluded.title,
      reports_to = excluded.reports_to,
      sort_order = excluded.sort_order,
      photo_url = excluded.photo_url,
      bio = excluded.bio,
      updated_at = excluded.updated_at
  `);
  const now = new Date().toISOString();
  const seedTeam = db.transaction(() => {
    for (const member of TEAM_SEED) {
      upsertMember.run({ ...member, updatedAt: now });
    }
  });
  seedTeam();

  const legacy = db.prepare("SELECT id, status, contact, phone, email FROM quotes").all() as {
    id: number;
    status: string;
    contact: string;
    phone: string;
    email: string;
  }[];
  const normalize = db.prepare(
    "UPDATE quotes SET status = ?, phone = ?, email = ?, payment_status = COALESCE(NULLIF(payment_status, ''), 'unpaid') WHERE id = ?",
  );
  const normalizeRows = db.transaction(() => {
    for (const row of legacy) {
      const status = normalizeStatus(row.status) ?? "New";
      const split = splitContact(row.contact || "");
      normalize.run(status, row.phone || split.phone, row.email || split.email, row.id);
    }
  });
  normalizeRows();

  seedSampleJobs(db);
}

function seedSampleJobs(db: Database.Database) {
  const seeded = db.prepare("SELECT value FROM settings WHERE key = 'samplesSeeded'").get() as
    | { value: string }
    | undefined;
  const count = db.prepare("SELECT COUNT(*) AS count FROM quotes").get() as { count: number };
  if (seeded?.value === "1" || count.count > 0) return;

  const now = new Date();
  const stamp = now.toISOString();
  const tomorrow = new Date(now.getTime() + 26 * 60 * 60 * 1000);
  tomorrow.setMinutes(0, 0, 0);
  const later = new Date(now.getTime() + 50 * 60 * 60 * 1000);
  later.setMinutes(30, 0, 0);

  const insert = db.prepare(`
    INSERT INTO quotes (
      reference, service_type, status, name, contact, phone, email, address, city, details, payload,
      notes, quoted_amount, final_amount, payment_status, payment_method, scheduled_at, assigned_crew,
      source, is_sample, created_at, updated_at
    ) VALUES (
      @reference, @serviceType, @status, @name, @contact, @phone, @email, @address, @city, @details, @payload,
      @notes, @quotedAmount, @finalAmount, @paymentStatus, @paymentMethod, @scheduledAt, @assignedCrew,
      'sample', 1, @stamp, @stamp
    )
  `);

  const samples = [
    {
      reference: "RN-SAMPLE-01",
      serviceType: "junk",
      status: "Quoted",
      name: "Sample — Avery Quinn",
      contact: "sample.avery@example.com",
      phone: "",
      email: "sample.avery@example.com",
      address: "Sample job, Reno",
      city: "Reno",
      details: "Sample garage cleanout: sofa, boxes, and a broken dresser.",
      payload: JSON.stringify({ loadSize: "Half Truck", preferredWindow: "This week" }),
      notes: "SAMPLE DATA — delete when you start using real jobs.",
      quotedAmount: 285,
      finalAmount: null,
      paymentStatus: "unpaid",
      paymentMethod: "",
      scheduledAt: "",
      assignedCrew: "Kalyn Schreter",
    },
    {
      reference: "RN-SAMPLE-02",
      serviceType: "junk",
      status: "Scheduled",
      name: "Sample — Morgan Ellis",
      contact: "7755550142",
      phone: "7755550142",
      email: "",
      address: "Sample job, Carson City",
      city: "Carson City",
      details: "Sample storage-unit cleanout with a mattress and shelving.",
      payload: JSON.stringify({ loadSize: "Full Truck", preferredWindow: "Tomorrow morning" }),
      notes: "SAMPLE DATA — delete when you start using real jobs.",
      quotedAmount: 460,
      finalAmount: null,
      paymentStatus: "deposit",
      paymentMethod: "zelle",
      scheduledAt: tomorrow.toISOString(),
      assignedCrew: "Nicolas Montes",
    },
    {
      reference: "RN-SAMPLE-03",
      serviceType: "print",
      status: "Completed",
      name: "Sample — Riley Chen",
      contact: "sample.riley@example.com",
      phone: "",
      email: "sample.riley@example.com",
      address: "Sample job, Sparks",
      city: "Sparks",
      details: "Sample PETG replacement clips, quantity 4.",
      payload: JSON.stringify({ material: "PETG", quantity: "4" }),
      notes: "SAMPLE DATA — delete when you start using real jobs.",
      quotedAmount: 64,
      finalAmount: 64,
      paymentStatus: "paid",
      paymentMethod: "card",
      scheduledAt: "",
      assignedCrew: "Luis Montes",
    },
    {
      reference: "RN-SAMPLE-04",
      serviceType: "print",
      status: "Scheduled",
      name: "Sample — Jordan Hale",
      contact: "sample.jordan@example.com",
      phone: "",
      email: "sample.jordan@example.com",
      address: "Sample job, Dayton",
      city: "Dayton",
      details: "Sample desk organizer prototype in PLA.",
      payload: JSON.stringify({ material: "PLA", quantity: "1" }),
      notes: "SAMPLE DATA — delete when you start using real jobs.",
      quotedAmount: 48,
      finalAmount: null,
      paymentStatus: "unpaid",
      paymentMethod: "invoice",
      scheduledAt: later.toISOString(),
      assignedCrew: "Luis Montes",
    },
  ];

  const write = db.transaction(() => {
    for (const sample of samples) insert.run({ ...sample, stamp });
    db.prepare(
      "INSERT INTO settings (key, value) VALUES ('samplesSeeded', '1') ON CONFLICT(key) DO UPDATE SET value = '1'",
    ).run();
  });
  write();
}

export function getDb(): Database.Database {
  if (!globalStore.roseDb) {
    ensureDirs();
    const db = new Database(databasePath());
    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");
    migrate(db);
    globalStore.roseDb = db;
  }
  return globalStore.roseDb;
}

function readSetting(key: string): string {
  const row = getDb().prepare("SELECT value FROM settings WHERE key = ?").get(key) as
    | { value: string }
    | undefined;
  return row?.value ?? "";
}

export function getSettings(): SiteSettings {
  return {
    phone: readSetting("phone"),
    email: readSetting("email"),
    banner: readSetting("banner") || DEFAULT_SETTINGS.banner,
    serviceArea: readSetting("serviceArea") || DEFAULT_SETTINGS.serviceArea,
    junkAccepting: readSetting("junkAccepting") !== "0",
    printAccepting: readSetting("printAccepting") !== "0",
  };
}

export function updateSettings(next: SiteSettings): SiteSettings {
  const db = getDb();
  const upsert = db.prepare(
    "INSERT INTO settings (key, value) VALUES (@key, @value) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
  );
  const write = db.transaction(() => {
    upsert.run({ key: "phone", value: next.phone.trim() });
    upsert.run({ key: "email", value: next.email.trim() });
    upsert.run({ key: "banner", value: next.banner.trim() || DEFAULT_SETTINGS.banner });
    upsert.run({ key: "serviceArea", value: next.serviceArea.trim() || DEFAULT_SETTINGS.serviceArea });
    upsert.run({ key: "junkAccepting", value: next.junkAccepting ? "1" : "0" });
    upsert.run({ key: "printAccepting", value: next.printAccepting ? "1" : "0" });
  });
  write();
  return getSettings();
}

type QuoteRow = {
  id: number;
  reference: string;
  service_type: ServiceType;
  status: string;
  name: string;
  contact: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string;
  details: string;
  payload: string;
  file_name: string | null;
  file_stored: string | null;
  notes: string;
  quoted_amount: number | null;
  final_amount: number | null;
  payment_status: string | null;
  payment_method: string | null;
  scheduled_at: string | null;
  assigned_crew: string | null;
  source: string | null;
  is_sample: number | null;
  created_at: string;
  updated_at: string;
};

function mapQuote(row: QuoteRow): QuoteRecord {
  let payload: Record<string, string> = {};
  try {
    payload = JSON.parse(row.payload) as Record<string, string>;
  } catch {
    payload = {};
  }
  const paymentStatus: PaymentStatus =
    row.payment_status === "deposit" || row.payment_status === "paid" ? row.payment_status : "unpaid";
  const paymentMethod = (row.payment_method || "") as PaymentMethod | "";
  return {
    id: row.id,
    reference: row.reference,
    serviceType: row.service_type,
    status: normalizeStatus(row.status) ?? "New",
    name: row.name,
    contact: row.contact,
    phone: row.phone || "",
    email: row.email || "",
    address: row.address || "",
    city: row.city,
    details: row.details,
    payload,
    fileName: row.file_name,
    fileStored: row.file_stored,
    notes: row.notes,
    quotedAmount: row.quoted_amount,
    finalAmount: row.final_amount,
    paymentStatus,
    paymentMethod,
    scheduledAt: row.scheduled_at || "",
    assignedCrew: row.assigned_crew || "",
    source: row.source || "web",
    isSample: Boolean(row.is_sample),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export type QuoteInput = {
  reference: string;
  serviceType: ServiceType;
  status?: QuoteStatus;
  name: string;
  contact: string;
  phone?: string;
  email?: string;
  address?: string;
  city: string;
  details: string;
  payload?: Record<string, string>;
  fileName?: string | null;
  fileStored?: string | null;
  notes?: string;
  quotedAmount?: number | null;
  finalAmount?: number | null;
  paymentStatus?: PaymentStatus;
  paymentMethod?: PaymentMethod | "";
  scheduledAt?: string;
  assignedCrew?: string;
  source?: string;
  isSample?: boolean;
};

export function insertQuote(input: QuoteInput): QuoteRecord {
  const now = new Date().toISOString();
  const split = splitContact(input.contact);
  const result = getDb()
    .prepare(
      `INSERT INTO quotes (
        reference, service_type, status, name, contact, phone, email, address, city, details, payload,
        file_name, file_stored, notes, quoted_amount, final_amount, payment_status, payment_method,
        scheduled_at, assigned_crew, source, is_sample, created_at, updated_at
      ) VALUES (
        @reference, @serviceType, @status, @name, @contact, @phone, @email, @address, @city, @details, @payload,
        @fileName, @fileStored, @notes, @quotedAmount, @finalAmount, @paymentStatus, @paymentMethod,
        @scheduledAt, @assignedCrew, @source, @isSample, @now, @now
      )`,
    )
    .run({
      reference: input.reference,
      serviceType: input.serviceType,
      status: input.status ?? "New",
      name: input.name,
      contact: input.contact,
      phone: input.phone ?? split.phone,
      email: input.email ?? split.email,
      address: input.address ?? "",
      city: input.city,
      details: input.details,
      payload: JSON.stringify(input.payload ?? {}),
      fileName: input.fileName ?? null,
      fileStored: input.fileStored ?? null,
      notes: input.notes ?? "",
      quotedAmount: input.quotedAmount ?? null,
      finalAmount: input.finalAmount ?? null,
      paymentStatus: input.paymentStatus ?? "unpaid",
      paymentMethod: input.paymentMethod ?? "",
      scheduledAt: input.scheduledAt ?? "",
      assignedCrew: input.assignedCrew ?? "",
      source: input.source ?? "web",
      isSample: input.isSample ? 1 : 0,
      now,
    });

  return getQuoteById(Number(result.lastInsertRowid))!;
}

export function getQuoteById(id: number): QuoteRecord | null {
  const row = getDb().prepare("SELECT * FROM quotes WHERE id = ?").get(id) as QuoteRow | undefined;
  return row ? mapQuote(row) : null;
}

export function listQuotes(filters: {
  serviceType?: ServiceType | "all";
  status?: QuoteStatus | "all";
  paymentStatus?: PaymentStatus | "all";
  query?: string;
}): QuoteRecord[] {
  const clauses: string[] = [];
  const params: string[] = [];

  if (filters.serviceType && filters.serviceType !== "all") {
    clauses.push("service_type = ?");
    params.push(filters.serviceType);
  }
  if (filters.status && filters.status !== "all") {
    clauses.push("status = ?");
    params.push(filters.status);
  }
  if (filters.paymentStatus && filters.paymentStatus !== "all") {
    clauses.push("payment_status = ?");
    params.push(filters.paymentStatus);
  }
  if (filters.query?.trim()) {
    clauses.push(
      "(name LIKE ? OR reference LIKE ? OR contact LIKE ? OR phone LIKE ? OR email LIKE ? OR city LIKE ? OR details LIKE ? OR assigned_crew LIKE ?)",
    );
    const like = `%${filters.query.trim()}%`;
    params.push(like, like, like, like, like, like, like, like);
  }

  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const rows = getDb()
    .prepare(`SELECT * FROM quotes ${where} ORDER BY created_at DESC`)
    .all(...params) as QuoteRow[];
  return rows.map(mapQuote);
}

export function listAllQuotes(): QuoteRecord[] {
  return listQuotes({});
}

export type QuotePatch = {
  serviceType?: ServiceType;
  status?: QuoteStatus;
  name?: string;
  contact?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  details?: string;
  notes?: string;
  quotedAmount?: number | null;
  finalAmount?: number | null;
  paymentStatus?: PaymentStatus;
  paymentMethod?: PaymentMethod | "";
  scheduledAt?: string;
  assignedCrew?: string;
};

export function updateQuote(id: number, patch: QuotePatch): QuoteRecord | null {
  const current = getQuoteById(id);
  if (!current) return null;

  const next = {
    serviceType: patch.serviceType ?? current.serviceType,
    status: patch.status ?? current.status,
    name: patch.name ?? current.name,
    phone: patch.phone ?? current.phone,
    email: patch.email ?? current.email,
    address: patch.address ?? current.address,
    city: patch.city ?? current.city,
    details: patch.details ?? current.details,
    notes: patch.notes ?? current.notes,
    quotedAmount: patch.quotedAmount !== undefined ? patch.quotedAmount : current.quotedAmount,
    finalAmount: patch.finalAmount !== undefined ? patch.finalAmount : current.finalAmount,
    paymentStatus: patch.paymentStatus ?? current.paymentStatus,
    paymentMethod: patch.paymentMethod !== undefined ? patch.paymentMethod : current.paymentMethod,
    scheduledAt: patch.scheduledAt ?? current.scheduledAt,
    assignedCrew: patch.assignedCrew ?? current.assignedCrew,
  };
  const contact = patch.contact ?? (next.phone || next.email || current.contact);
  const now = new Date().toISOString();

  getDb()
    .prepare(
      `UPDATE quotes SET
        service_type = ?, status = ?, name = ?, contact = ?, phone = ?, email = ?, address = ?,
        city = ?, details = ?, notes = ?, quoted_amount = ?, final_amount = ?, payment_status = ?,
        payment_method = ?, scheduled_at = ?, assigned_crew = ?, updated_at = ?
      WHERE id = ?`,
    )
    .run(
      next.serviceType,
      next.status,
      next.name,
      contact,
      next.phone,
      next.email,
      next.address,
      next.city,
      next.details,
      next.notes,
      next.quotedAmount,
      next.finalAmount,
      next.paymentStatus,
      next.paymentMethod,
      next.scheduledAt,
      next.assignedCrew,
      now,
      id,
    );

  return getQuoteById(id);
}

export function deleteQuote(id: number): boolean {
  const result = getDb().prepare("DELETE FROM quotes WHERE id = ?").run(id);
  return result.changes > 0;
}

export function referenceExists(reference: string): boolean {
  const row = getDb().prepare("SELECT 1 FROM quotes WHERE reference = ?").get(reference);
  return Boolean(row);
}

export function getDashboardMetrics(): DashboardMetrics {
  const quotes = listAllQuotes();
  const metrics: DashboardMetrics = {
    collectedRevenue: 0,
    pendingBalance: 0,
    openQuotes: 0,
    openQuoteValue: 0,
    scheduledJobs: 0,
    winRate: null,
    junk: { revenue: 0, jobs: 0 },
    print: { revenue: 0, jobs: 0 },
  };

  let won = 0;
  let lost = 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (const quote of quotes) {
    const amount = jobAmount(quote);
    const bucket = quote.serviceType === "junk" ? metrics.junk : metrics.print;
    bucket.jobs += 1;
    if (quote.paymentStatus === "paid") {
      metrics.collectedRevenue += amount;
      bucket.revenue += amount;
    }
    if (
      quote.paymentStatus !== "paid" &&
      quote.status !== "New" &&
      quote.status !== "Lost"
    ) {
      metrics.pendingBalance += amount;
    }
    if (quote.status === "New" || quote.status === "Quoted") {
      metrics.openQuotes += 1;
      metrics.openQuoteValue += quote.quotedAmount ?? 0;
    }
    if (quote.status === "Scheduled") {
      const when = quote.scheduledAt ? new Date(quote.scheduledAt) : null;
      if (!when || Number.isNaN(when.getTime()) || when >= today) metrics.scheduledJobs += 1;
    }
    if (quote.status === "Lost") lost += 1;
    if (quote.status === "Completed" || quote.paymentStatus === "paid") won += 1;
  }

  if (won + lost > 0) metrics.winRate = won / (won + lost);
  return metrics;
}

export function listUpcomingJobs(): QuoteRecord[] {
  return listAllQuotes()
    .filter((quote) => quote.status === "Scheduled" || quote.status === "In Progress")
    .sort((a, b) => {
      const aTime = a.scheduledAt ? new Date(a.scheduledAt).getTime() : Number.MAX_SAFE_INTEGER;
      const bTime = b.scheduledAt ? new Date(b.scheduledAt).getTime() : Number.MAX_SAFE_INTEGER;
      return aTime - bTime;
    });
}

type TeamRow = {
  id: string;
  name: string;
  title: string;
  reports_to: string | null;
  sort_order: number;
  photo_url: string;
  bio: string;
};

export function listTeamMembers(): TeamMember[] {
  const rows = getDb()
    .prepare("SELECT id, name, title, reports_to, sort_order, photo_url, bio FROM team_members ORDER BY sort_order ASC")
    .all() as TeamRow[];
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    title: row.title,
    reportsTo: row.reports_to,
    sortOrder: row.sort_order,
    photoUrl: row.photo_url,
    bio: row.bio,
  }));
}
