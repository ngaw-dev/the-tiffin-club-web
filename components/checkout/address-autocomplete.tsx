"use client";

import { useEffect, useRef, useState } from "react";
import { loadGoogleMaps } from "@/lib/google-maps";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * Delivery address input with Google Places autocomplete.
 * Falls back to a plain input when no API key is configured
 * or the script fails to load.
 */
export function AddressAutocomplete({
  id,
  value,
  onChange,
  onSuburb,
  deliverySuburbs,
  error,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  onSuburb: (suburb: string | null) => void;
  deliverySuburbs: string[];
  error?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadGoogleMaps().then((google) => {
      if (cancelled || !google || !inputRef.current) return;
      const autocomplete = new google.maps.places.Autocomplete(
        inputRef.current,
        {
          // NZ delivery; bias to results, don't hard-restrict.
          componentRestrictions: { country: "nz" },
          fields: ["formatted_address", "address_components"],
          types: ["address"],
        },
      );
      autocomplete.addListener("place_changed", () => {
        const place = autocomplete.getPlace();
        if (place.formatted_address) {
          onChange(place.formatted_address);
          // Match the locality against our delivery suburbs.
          const locality = place.address_components?.find((c) =>
            c.types.includes("locality"),
          )?.long_name;
          const suburb =
            locality ??
            place.address_components?.find((c) =>
              c.types.includes("postal_town"),
            )?.long_name ??
            null;
          const match = suburb
            ? deliverySuburbs.find(
                (s) => s.toLowerCase() === suburb.toLowerCase(),
              )
            : undefined;
          onSuburb(match ?? null);
        }
      });
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Input
      ref={inputRef}
      id={id}
      required
      autoComplete="street-address"
      placeholder={ready ? "Start typing your address…" : undefined}
      className={cn("mt-1.5 min-h-11 rounded-lg px-3.5", error && "border-destructive")}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
