import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import ContactManager from "@/components/admin/ContactManager";
import { isAdminAuthenticated } from "@/lib/auth";

async function ContactAccess() {
  await connection();
  if (!(await isAdminAuthenticated())) redirect("/admin/login?reason=inactive");
  return <ContactManager />;
}

export default function AdminContactPage() {
  return (
    <Suspense fallback={<div className="contact-admin-theme"><div className="ca-loading">Loading contact workspace…</div></div>}>
      <ContactAccess />
    </Suspense>
  );
}
