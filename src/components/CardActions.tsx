"use client";

export function CardActions() {
  return (
    <div className="button-row no-print">
      <a className="btn btn-primary" href="/api/qr?download=1">
        Download QR code
      </a>
      <button className="btn btn-secondary" type="button" onClick={() => window.print()}>
        Print card preview
      </button>
    </div>
  );
}
