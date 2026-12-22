"use client";

import { FormEvent, useState } from "react";
import { CITIES, MATERIALS } from "@/lib/types";

export function PrintQuoteForm({ accepting }: { accepting: boolean }) {
  const [error, setError] = useState("");
  const [reference, setReference] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    const form = new FormData(event.currentTarget);
    form.set("serviceType", "print");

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
        3D print orders are paused right now. Check the banner on the home page, or send a request once ordering reopens.
      </div>
    );
  }

  if (reference) {
    return (
      <div className="alert alert-ok">
        <strong>Print quote request received.</strong>
        <p>
          Your reference number is <strong>{reference}</strong>. The crew will follow up with material and timing notes.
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
        <label htmlFor="print-name">Name</label>
        <input id="print-name" name="name" required maxLength={80} autoComplete="name" />
      </div>
      <div className="field">
        <label htmlFor="print-contact">Phone or Email</label>
        <input id="print-contact" name="contact" required maxLength={120} />
      </div>
      <div className="field">
        <label htmlFor="print-city">City</label>
        <select id="print-city" name="city" required defaultValue="">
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
        <label htmlFor="print-material">Material Preference</label>
        <select id="print-material" name="material" required defaultValue="">
          <option value="" disabled>
            Select a material
          </option>
          {MATERIALS.map((material) => (
            <option key={material} value={material}>
              {material}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="print-qty">Quantity</label>
        <input id="print-qty" name="quantity" type="number" min={1} max={99999} required defaultValue={1} />
      </div>
      <div className="field">
        <label htmlFor="print-link">Optional File Link</label>
        <input id="print-link" name="fileLink" type="url" maxLength={500} placeholder="https://" />
      </div>
      <div className="field full">
        <label htmlFor="print-file">Optional STL / 3MF / OBJ upload</label>
        <input id="print-file" name="file" type="file" accept=".stl,.3mf,.obj" />
      </div>
      <div className="field full">
        <label htmlFor="print-details">Project Description</label>
        <textarea
          id="print-details"
          name="details"
          required
          maxLength={4000}
          placeholder="What you need printed, size, fit, finish, and how it will be used."
        />
      </div>
      {error ? <div className="alert alert-error field full">{error}</div> : null}
      <div className="field full">
        <button className="btn btn-primary" type="submit" disabled={pending}>
          {pending ? "Sending…" : "Request a 3D Print Quote"}
        </button>
        <p className="form-note">Files stay with the shop. You will get a reference number as soon as the request is saved.</p>
      </div>
    </form>
  );
}
