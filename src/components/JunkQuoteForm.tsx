"use client";

import { FormEvent, useState } from "react";
import { CITIES, LOAD_SIZES } from "@/lib/types";

export function JunkQuoteForm({ accepting }: { accepting: boolean }) {
  const [error, setError] = useState("");
  const [reference, setReference] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    const form = new FormData(event.currentTarget);
    form.set("serviceType", "junk");

    try {
      const response = await fetch("/api/quotes", { method: "POST", body: form });
      const data = (await response.json()) as { error?: string; reference?: string };
      if (!response.ok || !data.reference) {
        setError(data.error || "We could not save that request. Please try again.");
        return;
      }
      setReference(data.reference);
      event.currentTarget.reset();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setPending(false);
    }
  }

  if (!accepting) {
    return (
      <div className="paused">
        Junk removal bookings are paused right now. Check the banner on the home page, or reach out once booking reopens.
      </div>
    );
  }

  if (reference) {
    return (
      <div className="alert alert-ok">
        <strong>Quote request received.</strong>
        <p>
          Your reference number is <strong>{reference}</strong>. Kalyn will confirm your pickup window from this request.
        </p>
        <button className="btn btn-secondary" type="button" onClick={() => setReference("")}>
          Send another request
        </button>
      </div>
    );
  }

  return (
    <form className="form-grid" onSubmit={onSubmit}>
      <div className="field">
        <label htmlFor="junk-name">Name</label>
        <input id="junk-name" name="name" required maxLength={80} autoComplete="name" />
      </div>
      <div className="field">
        <label htmlFor="junk-contact">Phone or Email</label>
        <input id="junk-contact" name="contact" required maxLength={120} />
      </div>
      <div className="field">
        <label htmlFor="junk-city">City</label>
        <select id="junk-city" name="city" required defaultValue="">
          <option value="" disabled>
            Select a city
          </option>
          {CITIES.map((city) => (
            <option key={city} value={city}>
              {city}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="junk-load">Estimated Load Size</label>
        <select id="junk-load" name="loadSize" required defaultValue="">
          <option value="" disabled>
            Select a load size
          </option>
          {LOAD_SIZES.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>
      </div>
      <div className="field full">
        <label htmlFor="junk-window">Preferred Date/Time Window</label>
        <input
          id="junk-window"
          name="preferredWindow"
          required
          maxLength={120}
          placeholder="Example: Thursday morning, or this weekend"
        />
      </div>
      <div className="field full">
        <label htmlFor="junk-details">Project Details</label>
        <textarea
          id="junk-details"
          name="details"
          required
          maxLength={4000}
          placeholder="What needs to go, access notes, stairs, and anything else we should know."
        />
      </div>
      {error ? <div className="alert alert-error field full">{error}</div> : null}
      <div className="field full">
        <button className="btn btn-primary" type="submit" disabled={pending}>
          {pending ? "Sending…" : "Request a Junk Removal Quote"}
        </button>
        <p className="form-note">Your request is saved for the Rose Networks crew. You will get a reference number on the next screen.</p>
      </div>
    </form>
  );
}
