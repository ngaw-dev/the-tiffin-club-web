"use client";

import { useEffect, useRef, useState } from "react";
import { loadGoogleMaps } from "@/lib/google-maps";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * Delivery address input using the Places API (New)
 * `PlaceAutocompleteElement` web component.
 * Falls back to a plain input when no API key is configured
 * or the script fails to load.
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
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadGoogleMaps().then((google) => {
      if (cancelled || !google?.maps?.places?.PlaceAutocompleteElement) return;
      const el = new google.maps.places.PlaceAutocompleteElement({
        includedRegionCodes: ["nz"],
        // Wellington region (approx. bounds).
        locationRestriction: {
          north: -40.9,
          south: -41.5,
          east: 175.5,
          west: 174.6,
        },
      });
      let placeSelected = false;
      el.addEventListener("gmp-place-change", () => {
        placeSelected = true;
        const place = el.value as {
          formatted_address?: string;
          address_components?: google.maps.places.AddressComponent[];
        } | null;
        if (place?.formatted_address) {
          onChange(place.formatted_address);
          // Match the locality against delivery suburbs (postal_town fallback).
          const locality = place.address_components?.find((c) =>
            c.types.includes("locality"),
          )?.longText;
          const suburb =
            locality ??
            place.address_components?.find((c) =>
              c.types.includes("postal_town"),
            )?.longText ??
            null;
          // Suburb is derived, not chosen: null when outside the delivery area.
          onSuburb(suburb ?? null);
        }
      });
      // Forward widget's internal input to our controlled form input.
      // The widget fires `input` when a prediction is picked too — don't
      // let that handler clear the suburb just set above.
      el.addEventListener("input", (e) => {
        if (placeSelected) {
          placeSelected = false;
          return;
        }
        onChange((e.target as HTMLInputElement).value);
      });
      containerRef.current?.appendChild(el);
      // The widget renders its own <input>; mirror our props onto it.
      const inner = el.querySelector?.("input");
      if (inner && inputRef.current) {
        inner.name = inputRef.current.name;
        inner.required = true;
        inner.autocomplete = "street-address";
      }
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="mt-1.5">
      {/* Hidden input keeps the form valid/accessible when the widget is absent. */}
      {!ready && (
        <Input
          ref={inputRef}
          id={id}
          name="address"
          required
          autoComplete="street-address"
          placeholder="Start typing your address…"
          className={cn("min-h-11 rounded-lg px-3.5", error && "border-destructive")}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      <div
        ref={containerRef}
        id={id}
        className={cn(ready && "min-h-11")}
      >
        <style>{`
          gmp-place-autocomplete {
            display: block;
          }
          gmp-place-autocomplete input {
            width: 100%;
            min-height: 2.75rem;
            border: 1px solid ${error ? "var(--destructive)" : "var(--input)"};
            border-radius: 0.5rem;
            padding: 0 0.875rem;
            background: transparent;
            font-size: 1rem;
            box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05);
            outline: none;
          }
          gmp-place-autocomplete input:focus {
            border-color: ${error ? "var(--destructive)" : "var(--ring)"};
            box-shadow: 0 0 0 1px var(--ring);
          }
        `}</style>
      </div>
    </div>
  );
}
