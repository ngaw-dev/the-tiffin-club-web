"use client";

/**
 * Lazily loads the Google Maps JS API (Places library) once per page.
 * Returns null when no API key is configured (or the script fails to
 * load), so the address field falls back to a plain textarea.
 */

const API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

declare global {
  interface Window {
    google?: typeof google;
  }
}

let loader: Promise<typeof google | null> | null = null;

export function loadGoogleMaps(): Promise<typeof google | null> {
  if (!API_KEY) return Promise.resolve(null);
  if (loader) return loader;

  loader = new Promise((resolve) => {
    if (window.google?.maps?.places) {
      resolve(window.google);
      return;
    }
    // Google requires a callback when loading=async: the script's `load`
    // event fires before the API (and its libraries) are initialized.
    const callback = "__googleMapsInitialized";
    (window as unknown as Record<string, unknown>)[callback] = () => {
      resolve(window.google?.maps?.places ? window.google : null);
    };
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(API_KEY)}&libraries=places&v=weekly&loading=async&callback=${callback}`;
    script.async = true;
    script.addEventListener("error", () => resolve(null));
    document.head.appendChild(script);
  });
  return loader;
}

/** True when an API key is configured, so autocomplete can be offered. */
export function googleMapsEnabled(): boolean {
  return Boolean(API_KEY);
}
