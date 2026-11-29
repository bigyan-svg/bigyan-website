import type { Metadata } from "next";
import { Suspense } from "react";
import { getCmsContent } from "@/lib/cms-content";
import ContactClient from "./ContactClient";

export const metadata: Metadata = {
  title: "Contact & Collaboration | Bigyan Sanjyal",
  description:
    "Contact Bigyan Sanjyal about Computer Engineering internship opportunities, web development, or academic project collaboration.",
  alternates: {
    canonical: "/contact",
  },
  openGraph: {
    title: "Contact & Collaboration | Bigyan Sanjyal",
    description:
      "Contact Bigyan Sanjyal about Computer Engineering internship opportunities, web development, or academic project collaboration.",
    type: "website",
  },
};

async function ContactPageContent() {
  const content = await getCmsContent();
  return (
    <ContactClient
      profile={{
        email: content.profile.email,
        phone: content.profile.phone,
        github: content.profile.github,
        linkedin: content.profile.linkedin,
        address: content.profile.address,
        availability: content.hero.availability,
        responseTime: content.contactStudio.responseTime,
        officeHours: content.contactStudio.officeHours,
        timeZone: content.contactStudio.timeZone,
        showLocalTime: content.contactStudio.showLocalTime,
        calendar: content.contactStudio.calendar,
        bookingSlots: content.contactStudio.bookingSlots,
        workflow: content.contactStudio.workflow,
        links: content.contactStudio.links,
        assets: content.contactStudio.assets,
      }}
    />
  );
}

export default function ContactPage() {
  return (
    <Suspense fallback={<div className="min-h-96 animate-pulse rounded-3xl bg-slate-100" />}>
      <ContactPageContent />
    </Suspense>
  );
}