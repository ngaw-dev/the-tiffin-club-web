"use client";

import { useEffect, useRef, useState } from "react";
import { loadGoogleMaps } from "@/lib/google-maps";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * Delivery address input using the Places API (New)
 * `AutocompleteSuggestion` data source with a shadcn-styled input
 * and dropdown. Falls back to a plain input when no API key is
 * configured or the script fails to load.
 */
export function AddressAutocomplete({
  id,
  value,
  onChange,
  onSuburb,
  error,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  onSuburb: (suburb: string | null) => void;
  error?: string;
}) {
  const [suggestions, setSuggestions] = useState<
    { text: string; placeId: string }[]
  >([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [ready, setReady] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const sessionRef = useRef<google.maps.places.AutocompleteSessionToken | null>(
    null,
  );
  const fetchSeq = useRef(0);

  useEffect(() => {
    loadGoogleMaps().then((google) => {
      if (google?.maps?.places?.AutocompleteSuggestion) setReady(true);
    });
  }, []);

  // Fetch predictions as the user types (skipped until 3 chars).
  async function fetchSuggestions(input: string) {
    if (!ready || input.trim().length < 3) {
      setSuggestions([]);
      setOpen(false);
      return;
    }
    const seq = ++fetchSeq.current;
    const { AutocompleteSuggestion, AutocompleteSessionToken } =
      window.google!.maps.places;
    sessionRef.current ??= new AutocompleteSessionToken();
    try {
      const { suggestions: preds } =
        await AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input,
          includedRegionCodes: ["nz"],
          // Wellington region (approx. bounds).
          locationRestriction: {
            north: -40.9,
            south: -41.5,
            east: 175.5,
            west: 174.6,
          },
          sessionToken: sessionRef.current,
        });
      if (seq !== fetchSeq.current) return; // stale response
      const items = preds
        .map((p) => p.placePrediction)
        .filter((p): p is google.maps.places.PlacePrediction => Boolean(p))
        .map((p) => ({
          text: p.text.text,
          placeId: p.placeId,
        }));
      setSuggestions(items);
      setActive(-1);
      setOpen(items.length > 0);
    } catch {
      // Network/API failure: degrade to a plain input silently.
    }
  }

  // Resolve a selected prediction to a full place (address + suburb).
  async function select(placeId: string, fallbackText: string) {
    setOpen(false);
    setSuggestions([]);
    const { Place, AutocompleteSessionToken } = window.google!.maps.places;
    try {
      const place = new Place({ id: placeId });
      await place.fetchFields({
        fields: ["formatted_address", "address_components"],
      });
      if (place.formattedAddress) {
        onChange(place.formattedAddress);
        const components = place.addressComponents ?? [];
        const suburb =
          components.find((c) => c.types.includes("sublocality"))?.longText ??
          components.find((c) => c.types.includes("locality"))?.longText ??
          components.find((c) => c.types.includes("postal_town"))?.longText ??
          null;
        onSuburb(suburb ?? null);
        // Session concluded; a fresh token groups the next search.
        sessionRef.current = new AutocompleteSessionToken();
        return;
      }
    } catch {
      // fall through to raw text
    }
    onChange(fallbackText);
    onSuburb(null);
  }

  // Close the dropdown on outside click.
  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, suggestions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, -1));
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      const s = suggestions[active];
      if (s) select(s.placeId, s.text);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <Input
        id={id}
        required
        autoComplete="street-address"
        placeholder="Start typing your address…"
        className={cn("mt-1.5 min-h-11 rounded-lg px-3.5", error && "border-destructive")}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          onSuburb(null); // reset; re-derived on suggestion selection
          fetchSuggestions(e.target.value);
        }}
        onKeyDown={onKeyDown}
      />
      {open && (
        <ul
          role="listbox"
          aria-label="Address suggestions"
          className="absolute z-50 mt-1 max-h-72 w-full overflow-auto rounded-lg border border-border bg-background p-1 shadow-md"
        >
          {suggestions.map((s, i) => (
            <li key={s.placeId}>
              <button
                type="button"
                role="option"
                aria-selected={i === active}
                className={cn(
                  "w-full rounded-md px-3 py-2 text-left text-sm",
                  i === active && "bg-accent text-accent-foreground",
                )}
                onMouseEnter={() => setActive(i)}
                onClick={() => select(s.placeId, s.text)}
              >
                {s.text}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
