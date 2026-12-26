"use client";

import { useQuery } from "@tanstack/react-query";
import { getSettings } from "@/lib/api";
import { contactFromSettings } from "@/lib/brand";
import Link from "next/link";

/** Footer contact columns driven by the settings query. */
export function FooterContact() {
  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: getSettings,
  });
  const contact = contactFromSettings(settings ?? null);

  return (
    <>
      <div className="text-sm">
        <p className="font-medium">Hours</p>
        <ul className="mt-2 space-y-1 text-muted-foreground">
          <li>Pickup: {contact.pickupWindow}</li>
          <li>Last order: {contact.orderCutoffTime}</li>
          <li>
            <a
              href={contact.pickupMapUrl ?? undefined}
              className="mt-2 inline-block rounded-lg underline-offset-4 hover:underline"
              target="_blank"
            >
              {contact.pickupAddress}
            </a>{" "}
          </li>
        </ul>
      </div>
      <div className="text-sm">
        <p className="font-medium">Pickup location</p>
        {contact.pickupMapUrl ? (
          <iframe
            src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d11987.183425109146!2d174.78377079999999!3d-41.313304450000004!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x6d38afe29f613fcd%3A0xa66efcd4a3554a90!2sRugby%20League%20Park!5e0!3m2!1sen!2snz!4v1798328727662!5m2!1sen!2snz"
            width="100%"
            height="200"
            loading="lazy"
          ></iframe>
        ) : (
          "Unable to load map"
        )}
      </div>
      <div className="text-sm">
        <p className="font-medium">Questions?</p>
        {contact.phoneHref && (
          <a
            href={contact.phoneHref}
            className="mt-2 inline-block rounded-lg text-primary underline-offset-4 hover:underline"
          >
            {contact.phone}
          </a>
        )}
        {contact.altPhoneHref && (
          <>
            <br />
            <a
              href={contact.altPhoneHref}
              className="mt-1 inline-block rounded-lg text-primary underline-offset-4 hover:underline"
            >
              {contact.altPhone}
            </a>
          </>
        )}
        <p className="mt-2 text-muted-foreground">
          Have an order?{" "}
          <Link href="/orders" className="underline underline-offset-4 hover:text-foreground">
            Find my order
          </Link>
        </p>
      </div>
    </>
  );
}
