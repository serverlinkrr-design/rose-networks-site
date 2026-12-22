import { getSettings } from "./db";
import type { SiteSettings } from "./types";

export function loadPublicSettings(): SiteSettings {
  return getSettings();
}

export function contactLabel(settings: SiteSettings): { phone: string; email: string } {
  return {
    phone: settings.phone || "Phone coming soon",
    email: settings.email || "Email coming soon",
  };
}
