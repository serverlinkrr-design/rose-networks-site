"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  CREW_MEMBERS,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  QUOTE_STATUSES,
  divisionLabel,
  formatMoney,
  jobAmount,
  type DashboardMetrics,
  type PaymentMethod,
  type PaymentStatus,
  type QuoteRecord,
  type QuoteStatus,
  type ServiceType,
  type SiteSettings,
  type TeamMember,
} from "@/lib/types";

type SessionState = {
  authenticated: boolean;
  demoMode: boolean;
  passwordConfigured: boolean;
};

type Draft = {
  serviceType: ServiceType;
  status: QuoteStatus;
  name: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  details: string;
  notes: string;
  quotedAmount: string;
  finalAmount: string;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod | "";
  scheduledAt: string;
  assignedCrew: string;
};

const EMPTY_DRAFT: Draft = {
  serviceType: "junk",
  status: "New",
  name: "",
  phone: "",
  email: "",
  address: "",
  city: "Reno",
  details: "",
  notes: "",
  quotedAmount: "",
  finalAmount: "",
  paymentStatus: "unpaid",
  paymentMethod: "",
  scheduledAt: "",
  assignedCrew: "",
};

function toLocalInput(value: string): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.slice(0, 16);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function draftFromQuote(quote: QuoteRecord): Draft {
  return {
    serviceType: quote.serviceType,
    status: quote.status,
    name: quote.name,
    phone: quote.phone,
    email: quote.email,
    address: quote.address,
    city: quote.city,
    details: quote.details,
    notes: quote.notes,
    quotedAmount: quote.quotedAmount == null ? "" : String(quote.quotedAmount),
    finalAmount: quote.finalAmount == null ? "" : String(quote.finalAmount),
    paymentStatus: quote.paymentStatus,
    paymentMethod: quote.paymentMethod,
    scheduledAt: toLocalInput(quote.scheduledAt),
    assignedCrew: quote.assignedCrew,
  };
}

function paymentLabel(status: PaymentStatus): string {
  if (status === "deposit") return "Deposit Paid";
  if (status === "paid") return "Paid";
  return "Unpaid";
}

export function AdminApp() {
  const [session, setSession] = useState<SessionState | null>(null);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [quotes, setQuotes] = useState<QuoteRecord[]>([]);
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [upcoming, setUpcoming] = useState<QuoteRecord[]>([]);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [creating, setCreating] = useState(false);
  const [drawer, setDrawer] = useState<"settings" | "team" | null>(null);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [service, setService] = useState("all");
  const [status, setStatus] = useState("all");
  const [payment, setPayment] = useState("all");
  const [query, setQuery] = useState("");
  const [saved, setSaved] = useState("");
  const [notice, setNotice] = useState("");

  const selected = quotes.find((quote) => quote.id === selectedId) ?? null;

  async function refreshSession() {
    const response = await fetch("/api/admin/session");
    const data = (await response.json()) as SessionState;
    setSession(data);
    return data;
  }

  async function loadWorkspace(next?: { service?: string; status?: string; payment?: string; query?: string }) {
    const params = new URLSearchParams({
      service: next?.service ?? service,
      status: next?.status ?? status,
      payment: next?.payment ?? payment,
      q: next?.query ?? query,
    });
    const [quoteRes, metricRes] = await Promise.all([
      fetch(`/api/admin/quotes?${params.toString()}`),
      fetch("/api/admin/metrics"),
    ]);
    if (quoteRes.ok) {
      const data = (await quoteRes.json()) as { quotes: QuoteRecord[] };
      setQuotes(data.quotes);
      setSelectedId((current) => {
        if (current && data.quotes.some((quote) => quote.id === current)) return current;
        return data.quotes[0]?.id ?? null;
      });
    }
    if (metricRes.ok) {
      const data = (await metricRes.json()) as { metrics: DashboardMetrics; upcoming: QuoteRecord[] };
      setMetrics(data.metrics);
      setUpcoming(data.upcoming);
    }
  }

  async function loadSettings() {
    const response = await fetch("/api/admin/settings");
    if (!response.ok) return;
    setSettings((await response.json()) as SiteSettings);
  }

  async function loadTeam() {
    const response = await fetch("/api/admin/team");
    if (!response.ok) return;
    const data = (await response.json()) as { members: TeamMember[] };
    setTeam(data.members);
  }

  useEffect(() => {
    void refreshSession().then((data) => {
      if (data.authenticated) {
        void loadWorkspace();
        void loadSettings();
        void loadTeam();
      }
    });
    // Initial load only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selected || creating) return;
    setDraft(draftFromQuote(selected));
  }, [selected, creating]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setDrawer(null);
        setInspectorOpen(false);
        setCreating(false);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const sampleCount = useMemo(() => quotes.filter((quote) => quote.isSample).length, [quotes]);

  async function enterDemo() {
    setError("");
    const response = await fetch("/api/admin/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ demo: true }),
    });
    if (!response.ok) {
      setError("Could not enter demo admin mode.");
      return;
    }
    await refreshSession();
    await loadWorkspace();
    await loadSettings();
    await loadTeam();
  }

  async function login(event: FormEvent) {
    event.preventDefault();
    setError("");
    const response = await fetch("/api/admin/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      setError(data.error || "Sign-in failed.");
      return;
    }
    setPassword("");
    await refreshSession();
    await loadWorkspace();
    await loadSettings();
    await loadTeam();
  }

  async function logout() {
    await fetch("/api/admin/session", { method: "DELETE" });
    setQuotes([]);
    setSettings(null);
    setSelectedId(null);
    setDraft(null);
    await refreshSession();
  }

  async function saveDraft(event?: FormEvent) {
    event?.preventDefault();
    if (!draft) return;
    setError("");
    setNotice("");

    if (creating) {
      const response = await fetch("/api/admin/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = (await response.json()) as { error?: string; quote?: QuoteRecord };
      if (!response.ok || !data.quote) {
        setError(data.error || "Could not create that quote.");
        return;
      }
      setCreating(false);
      await loadWorkspace();
      setSelectedId(data.quote.id);
      setNotice(`Saved ${data.quote.reference}.`);
      return;
    }

    if (!selected) return;
    const response = await fetch(`/api/admin/quotes/${selected.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    });
    const data = (await response.json()) as { error?: string; quote?: QuoteRecord };
    if (!response.ok || !data.quote) {
      setError(data.error || "Could not save that job.");
      return;
    }
    await loadWorkspace();
    setNotice(`Updated ${data.quote.reference}.`);
  }

  async function quickUpdate(patch: Partial<Draft> & { status?: QuoteStatus; paymentStatus?: PaymentStatus }) {
    if (!selected || !draft) return;
    const next = { ...draft, ...patch };
    setDraft(next);
    const response = await fetch(`/api/admin/quotes/${selected.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(next),
    });
    if (!response.ok) {
      setError("Could not apply that quick action.");
      return;
    }
    await loadWorkspace();
  }

  async function removeQuote(id: number) {
    const response = await fetch(`/api/admin/quotes/${id}`, { method: "DELETE" });
    if (!response.ok) {
      setError("Could not delete that record.");
      return;
    }
    setSelectedId(null);
    await loadWorkspace();
  }

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!settings) return;
    setSaved("");
    const response = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    if (!response.ok) {
      setError("Could not save site controls.");
      return;
    }
    setSettings((await response.json()) as SiteSettings);
    setSaved("Site settings saved.");
  }

  if (!session) return <p className="muted">Loading Command Center…</p>;

  if (!session.authenticated) {
    return (
      <div className="panel" style={{ maxWidth: 520 }}>
        {session.demoMode ? (
          <>
            <div className="admin-banner">Demo Admin Mode — set ADMIN_PASSWORD before going live</div>
            <p className="muted">One-click access is open for local setup and review.</p>
            <button className="btn btn-primary" type="button" onClick={() => void enterDemo()}>
              Enter Command Center
            </button>
          </>
        ) : (
          <form onSubmit={(event) => void login(event)}>
            <h2>Admin sign-in</h2>
            <div className="field">
              <label htmlFor="admin-password">ADMIN_PASSWORD</label>
              <input
                id="admin-password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
              />
            </div>
            <div style={{ marginTop: "1rem" }}>
              <button className="btn btn-primary" type="submit">
                Sign in
              </button>
            </div>
          </form>
        )}
        {error ? <div className="alert alert-error">{error}</div> : null}
      </div>
    );
  }

  return (
    <div className="command-center">
      {session.demoMode ? (
        <div className="admin-banner">Demo Admin Mode — set ADMIN_PASSWORD before going live</div>
      ) : null}

      <div className="command-toolbar">
        <div>
          <p className="eyebrow">Rose Networks</p>
          <h1 className="section-title">Business Command Center</h1>
        </div>
        <div className="button-row">
          <button
            className="btn btn-primary"
            type="button"
            onClick={() => {
              setCreating(true);
              setInspectorOpen(true);
              setSelectedId(null);
              setDraft({ ...EMPTY_DRAFT });
            }}
          >
            + New Quote / Sale
          </button>
          <a className="btn btn-secondary" href="/api/admin/export.csv">
            Export CSV
          </a>
          <button className="btn btn-secondary" type="button" onClick={() => setDrawer("settings")}>
            Site Settings
          </button>
          <button className="btn btn-secondary" type="button" onClick={() => setDrawer("team")}>
            Team Roster
          </button>
          <button className="btn btn-secondary" type="button" onClick={() => void logout()}>
            Sign Out
          </button>
        </div>
      </div>

      <section className="kpi-strip" aria-label="Business metrics">
        <article className="kpi-card">
          <span>Total Collected Revenue</span>
          <strong>{formatMoney(metrics?.collectedRevenue ?? 0)}</strong>
        </article>
        <article className="kpi-card">
          <span>Pending / Unpaid Balance</span>
          <strong>{formatMoney(metrics?.pendingBalance ?? 0)}</strong>
        </article>
        <article className="kpi-card">
          <span>Open Quotes</span>
          <strong>{metrics?.openQuotes ?? 0}</strong>
          <em>{formatMoney(metrics?.openQuoteValue ?? 0)} pipeline</em>
        </article>
        <article className="kpi-card">
          <span>Scheduled Jobs</span>
          <strong>{metrics?.scheduledJobs ?? 0}</strong>
        </article>
        <article className="kpi-card">
          <span>Win / Conversion Rate</span>
          <strong>{metrics?.winRate == null ? "—" : `${Math.round(metrics.winRate * 100)}%`}</strong>
        </article>
      </section>

      <div className="division-pills">
        <span className="chip">
          Junk Removal · {formatMoney(metrics?.junk.revenue ?? 0)} · {metrics?.junk.jobs ?? 0} jobs
        </span>
        <span className="chip">
          3D Prints · {formatMoney(metrics?.print.revenue ?? 0)} · {metrics?.print.jobs ?? 0} jobs
        </span>
        {sampleCount > 0 ? <span className="chip sample-chip">{sampleCount} sample records in this view</span> : null}
      </div>

      <section className="schedule-strip" aria-label="Upcoming schedule and crew dispatch">
        <div className="schedule-head">
          <h2>Upcoming schedule & crew dispatch</h2>
          <span className="muted">{upcoming.length} scheduled or in progress</span>
        </div>
        <div className="schedule-row">
          {upcoming.length === 0 ? <p className="muted">No upcoming jobs yet.</p> : null}
          {upcoming.map((job) => (
            <button
              key={job.id}
              type="button"
              className="schedule-card"
              onClick={() => {
                setCreating(false);
                setInspectorOpen(true);
                setSelectedId(job.id);
              }}
            >
              <span className="pill">{divisionLabel(job.serviceType)}</span>
              <strong>{job.name}</strong>
              <span>{job.scheduledAt ? new Date(job.scheduledAt).toLocaleString("en-US") : "Time not set"}</span>
              <span>{job.assignedCrew || "Unassigned"}</span>
              <span>{job.city}</span>
            </button>
          ))}
        </div>
      </section>

      <div className="command-filters">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") void loadWorkspace({ query: event.currentTarget.value });
          }}
          placeholder="Search name, phone, reference, city"
          aria-label="Search quotes and sales"
        />
        <select
          value={service}
          onChange={(event) => {
            setService(event.target.value);
            void loadWorkspace({ service: event.target.value });
          }}
        >
          <option value="all">All</option>
          <option value="junk">Junk Removal</option>
          <option value="print">3D Prints</option>
        </select>
        <select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            void loadWorkspace({ status: event.target.value });
          }}
        >
          <option value="all">All statuses</option>
          {QUOTE_STATUSES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <select
          value={payment}
          onChange={(event) => {
            setPayment(event.target.value);
            void loadWorkspace({ payment: event.target.value });
          }}
        >
          <option value="all">All payments</option>
          <option value="unpaid">Unpaid</option>
          <option value="deposit">Deposit Paid</option>
          <option value="paid">Paid</option>
        </select>
        <button className="btn btn-secondary" type="button" onClick={() => void loadWorkspace()}>
          Search
        </button>
      </div>

      {error ? <div className="alert alert-error">{error}</div> : null}
      {notice ? <div className="alert alert-ok">{notice}</div> : null}

      <div className="master-detail">
        <div className="job-list" role="list">
          {quotes.length === 0 ? <p className="muted">No quotes or sales match this filter.</p> : null}
          {quotes.map((quote) => (
            <button
              key={quote.id}
              type="button"
              className={`job-row ${selectedId === quote.id && !creating ? "active" : ""}`}
              onClick={() => {
                setCreating(false);
                setInspectorOpen(true);
                setSelectedId(quote.id);
              }}
            >
              <div>
                <strong>{quote.reference}</strong>
                <span>
                  {quote.name} · {quote.city}
                </span>
              </div>
              <div className="job-row-meta">
                <span className="pill">{divisionLabel(quote.serviceType)}</span>
                <span className="pill">{quote.status}</span>
                <span className="pill">{paymentLabel(quote.paymentStatus)}</span>
                <span>{formatMoney(jobAmount(quote))}</span>
                {quote.isSample ? <span className="pill sample-pill">Sample</span> : null}
              </div>
            </button>
          ))}
        </div>

        {inspectorOpen || creating ? (
          <button
            className="inspector-backdrop"
            type="button"
            aria-label="Close job inspector"
            onClick={() => {
              setInspectorOpen(false);
              setCreating(false);
            }}
          />
        ) : null}

        <aside className={`inspector ${inspectorOpen || creating ? "open" : ""}`}>
          {draft ? (
            <form onSubmit={(event) => void saveDraft(event)}>
              <div className="inspector-head">
                <div>
                  <p className="eyebrow">{creating ? "New quote / sale" : selected?.reference}</p>
                  <h2>{creating ? "Log a phone, text, or walk-in job" : draft.name || "Job inspector"}</h2>
                </div>
                <button
                  className="btn btn-secondary inspector-close"
                  type="button"
                  onClick={() => {
                    setInspectorOpen(false);
                    setCreating(false);
                  }}
                >
                  Close
                </button>
                {!creating && selected ? (
                  <a className="btn btn-secondary" href={`/admin/invoice/${selected.id}`} target="_blank" rel="noreferrer">
                    Print / PDF Invoice
                  </a>
                ) : null}
              </div>

              {!creating && selected ? (
                <div className="button-row quick-actions">
                  <button className="btn btn-secondary" type="button" onClick={() => void quickUpdate({ status: "Quoted" })}>
                    Mark Quoted
                  </button>
                  <button
                    className="btn btn-secondary"
                    type="button"
                    onClick={() =>
                      void quickUpdate({
                        status: "Scheduled",
                        scheduledAt: draft.scheduledAt || toLocalInput(new Date(Date.now() + 86400000).toISOString()),
                      })
                    }
                  >
                    Schedule Job
                  </button>
                  <button
                    className="btn btn-amber"
                    type="button"
                    onClick={() =>
                      void quickUpdate({
                        paymentStatus: "paid",
                        finalAmount: draft.finalAmount || draft.quotedAmount,
                      })
                    }
                  >
                    Mark Paid
                  </button>
                </div>
              ) : null}

              <div className="form-grid">
                <div className="field">
                  <label htmlFor="job-name">Customer name</label>
                  <input id="job-name" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
                </div>
                <div className="field">
                  <label htmlFor="job-phone">Phone</label>
                  <input id="job-phone" value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} />
                </div>
                <div className="field">
                  <label htmlFor="job-email">Email</label>
                  <input id="job-email" value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} />
                </div>
                <div className="field">
                  <label htmlFor="job-city">City</label>
                  <input id="job-city" value={draft.city} onChange={(event) => setDraft({ ...draft, city: event.target.value })} />
                </div>
                <div className="field full">
                  <label htmlFor="job-address">Address</label>
                  <input id="job-address" value={draft.address} onChange={(event) => setDraft({ ...draft, address: event.target.value })} />
                </div>
                <div className="field">
                  <label htmlFor="job-division">Division</label>
                  <select
                    id="job-division"
                    value={draft.serviceType}
                    onChange={(event) => setDraft({ ...draft, serviceType: event.target.value as ServiceType })}
                  >
                    <option value="junk">Junk Removal</option>
                    <option value="print">3D Prints</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="job-status">Pipeline status</label>
                  <select
                    id="job-status"
                    value={draft.status}
                    onChange={(event) => setDraft({ ...draft, status: event.target.value as QuoteStatus })}
                  >
                    {QUOTE_STATUSES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="job-quoted">Quoted amount ($)</label>
                  <input
                    id="job-quoted"
                    inputMode="decimal"
                    value={draft.quotedAmount}
                    onChange={(event) => setDraft({ ...draft, quotedAmount: event.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="job-final">Final sale amount ($)</label>
                  <input
                    id="job-final"
                    inputMode="decimal"
                    value={draft.finalAmount}
                    onChange={(event) => setDraft({ ...draft, finalAmount: event.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="job-pay">Payment status</label>
                  <select
                    id="job-pay"
                    value={draft.paymentStatus}
                    onChange={(event) => setDraft({ ...draft, paymentStatus: event.target.value as PaymentStatus })}
                  >
                    {PAYMENT_STATUSES.map((item) => (
                      <option key={item} value={item}>
                        {paymentLabel(item)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="job-method">Payment method</label>
                  <select
                    id="job-method"
                    value={draft.paymentMethod}
                    onChange={(event) => setDraft({ ...draft, paymentMethod: event.target.value as PaymentMethod | "" })}
                  >
                    <option value="">Not set</option>
                    {PAYMENT_METHODS.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="job-when">Scheduled date & time</label>
                  <input
                    id="job-when"
                    type="datetime-local"
                    value={draft.scheduledAt}
                    onChange={(event) => setDraft({ ...draft, scheduledAt: event.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="job-crew">Assigned crew</label>
                  <select
                    id="job-crew"
                    value={draft.assignedCrew}
                    onChange={(event) => setDraft({ ...draft, assignedCrew: event.target.value })}
                  >
                    <option value="">Unassigned</option>
                    {CREW_MEMBERS.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field full">
                  <label htmlFor="job-details">Job summary</label>
                  <textarea
                    id="job-details"
                    value={draft.details}
                    onChange={(event) => setDraft({ ...draft, details: event.target.value })}
                  />
                </div>
                <div className="field full">
                  <label htmlFor="job-notes">Internal notes</label>
                  <textarea
                    id="job-notes"
                    value={draft.notes}
                    onChange={(event) => setDraft({ ...draft, notes: event.target.value })}
                  />
                </div>
              </div>

              {selected?.fileName ? (
                <p>
                  <a href={`/api/admin/files/${selected.id}`}>Download {selected.fileName}</a>
                </p>
              ) : null}

              <div className="button-row" style={{ marginTop: "1rem" }}>
                <button className="btn btn-primary" type="submit">
                  {creating ? "Save new quote" : "Save job"}
                </button>
                {creating ? (
                  <button
                    className="btn btn-secondary"
                    type="button"
                    onClick={() => {
                      setCreating(false);
                      setInspectorOpen(false);
                    }}
                  >
                    Cancel
                  </button>
                ) : null}
                {!creating && selected ? (
                  <button className="btn btn-secondary" type="button" onClick={() => void removeQuote(selected.id)}>
                    {selected.isSample ? "Delete sample" : "Delete record"}
                  </button>
                ) : null}
              </div>
            </form>
          ) : (
            <p className="muted">Select a quote or sale to inspect it.</p>
          )}
        </aside>
      </div>

      {drawer ? (
        <div className="drawer-backdrop" onClick={() => setDrawer(null)}>
          <aside className="drawer" onClick={(event) => event.stopPropagation()}>
            <div className="inspector-head">
              <h2>{drawer === "settings" ? "Site Settings" : "Team Roster"}</h2>
              <button className="btn btn-secondary" type="button" onClick={() => setDrawer(null)}>
                Close
              </button>
            </div>
            {drawer === "settings" ? (
              <form onSubmit={(event) => void saveSettings(event)}>
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="site-phone">Public business phone</label>
                    <input
                      id="site-phone"
                      value={settings?.phone ?? ""}
                      placeholder="Phone coming soon"
                      onChange={(event) =>
                        setSettings((current) => (current ? { ...current, phone: event.target.value } : current))
                      }
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="site-email">Contact email</label>
                    <input
                      id="site-email"
                      value={settings?.email ?? ""}
                      placeholder="Email coming soon"
                      onChange={(event) =>
                        setSettings((current) => (current ? { ...current, email: event.target.value } : current))
                      }
                    />
                  </div>
                  <div className="field full">
                    <label htmlFor="site-area">Service area</label>
                    <input
                      id="site-area"
                      value={settings?.serviceArea ?? ""}
                      onChange={(event) =>
                        setSettings((current) => (current ? { ...current, serviceArea: event.target.value } : current))
                      }
                    />
                  </div>
                  <div className="field full">
                    <label htmlFor="site-banner">Announcement banner</label>
                    <input
                      id="site-banner"
                      value={settings?.banner ?? ""}
                      onChange={(event) =>
                        setSettings((current) => (current ? { ...current, banner: event.target.value } : current))
                      }
                    />
                  </div>
                </div>
                <div className="switch-row">
                  <div>
                    <strong>Accepting Junk Removal Bookings</strong>
                  </div>
                  <button
                    className={`toggle ${settings?.junkAccepting ? "on" : ""}`}
                    type="button"
                    onClick={() =>
                      setSettings((current) =>
                        current ? { ...current, junkAccepting: !current.junkAccepting } : current,
                      )
                    }
                  >
                    <span />
                  </button>
                </div>
                <div className="switch-row">
                  <div>
                    <strong>Accepting 3D Print Orders</strong>
                  </div>
                  <button
                    className={`toggle ${settings?.printAccepting ? "on" : ""}`}
                    type="button"
                    onClick={() =>
                      setSettings((current) =>
                        current ? { ...current, printAccepting: !current.printAccepting } : current,
                      )
                    }
                  >
                    <span />
                  </button>
                </div>
                <button className="btn btn-primary" type="submit">
                  Save site settings
                </button>
                {saved ? <div className="alert alert-ok">{saved}</div> : null}
              </form>
            ) : (
              <div className="quote-list">
                <p className="muted">Luis Montes is Founder. Nicolas, Santi, and Kalyn report to him.</p>
                {team.map((member) => (
                  <article className="panel quote-item admin-team-card" key={member.id}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={member.photoUrl} alt={`${member.name} portrait`} />
                    <div>
                      <strong>{member.name}</strong>
                      <div className="role">{member.title}</div>
                      <p className="muted">
                        {member.reportsTo ? `Reports to ${member.reportsTo} / Founder` : "Founder · all divisions report here"}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </aside>
        </div>
      ) : null}
    </div>
  );
}
