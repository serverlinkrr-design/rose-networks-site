"use client";

import { RoseMark } from "@/components/RoseMark";
import { divisionLabel, formatMoney, jobAmount, type QuoteRecord, type SiteSettings } from "@/lib/types";

export function InvoiceSheet({ quote, settings }: { quote: QuoteRecord; settings: SiteSettings }) {
  const amount = jobAmount(quote);
  const kind = quote.paymentStatus === "paid" || quote.status === "Completed" ? "Invoice" : "Quote";

  return (
    <main className="invoice-page">
      <div className="invoice-toolbar no-print">
        <a className="btn btn-secondary" href="/admin">
          Back to Command Center
        </a>
        <button className="btn btn-primary" type="button" onClick={() => window.print()}>
          Print / PDF Invoice
        </button>
      </div>

      <article className="invoice-sheet">
        <header className="invoice-head">
          <div className="invoice-brand">
            <RoseMark />
            <div>
              <strong>Rose Networks</strong>
              <span>Reno & Carson City, NV</span>
            </div>
          </div>
          <div className="invoice-meta">
            <p className="eyebrow">{kind}</p>
            <h1>{quote.reference}</h1>
            <p>{new Date(quote.createdAt).toLocaleDateString("en-US")}</p>
          </div>
        </header>

        <section className="invoice-grid">
          <div>
            <h2>Bill to</h2>
            <p>{quote.name}</p>
            {quote.phone ? <p>{quote.phone}</p> : null}
            {quote.email ? <p>{quote.email}</p> : null}
            {quote.address ? <p>{quote.address}</p> : null}
            <p>{quote.city}</p>
          </div>
          <div>
            <h2>From</h2>
            <p>Rose Networks</p>
            <p>{settings.phone || "Phone coming soon"}</p>
            <p>{settings.email || "Email coming soon"}</p>
            <p>{settings.serviceArea}</p>
            <p>rosenetworks.net</p>
          </div>
        </section>

        <section className="invoice-job">
          <h2>{divisionLabel(quote.serviceType)}</h2>
          <p>{quote.details}</p>
          {quote.notes ? <p className="invoice-notes">{quote.notes}</p> : null}
        </section>

        <table className="invoice-table">
          <tbody>
            <tr>
              <th>Quoted amount</th>
              <td>{quote.quotedAmount != null ? formatMoney(quote.quotedAmount) : "—"}</td>
            </tr>
            <tr>
              <th>Final sale amount</th>
              <td>{quote.finalAmount != null ? formatMoney(quote.finalAmount) : "—"}</td>
            </tr>
            <tr>
              <th>Amount due / recorded</th>
              <td>{formatMoney(amount)}</td>
            </tr>
            <tr>
              <th>Payment status</th>
              <td>{quote.paymentStatus === "deposit" ? "Deposit Paid" : quote.paymentStatus === "paid" ? "Paid" : "Unpaid"}</td>
            </tr>
            <tr>
              <th>Payment method</th>
              <td>{quote.paymentMethod ? quote.paymentMethod : "—"}</td>
            </tr>
            <tr>
              <th>Job status</th>
              <td>{quote.status}</td>
            </tr>
            <tr>
              <th>Scheduled</th>
              <td>{quote.scheduledAt ? new Date(quote.scheduledAt).toLocaleString("en-US") : "—"}</td>
            </tr>
            <tr>
              <th>Assigned crew</th>
              <td>{quote.assignedCrew || "Unassigned"}</td>
            </tr>
          </tbody>
        </table>

        {quote.isSample ? <p className="invoice-sample">Sample record for demonstration. Not a real customer job.</p> : null}
      </article>
    </main>
  );
}
