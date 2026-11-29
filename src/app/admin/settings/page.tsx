import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import AdminSettings from "@/components/admin/AdminSettings";
import { isAdminAuthenticated } from "@/lib/auth";

async function AdminSettingsAccess() {
  await connection();
  if (!(await isAdminAuthenticated())) redirect("/admin/login?reason=inactive");

  return <AdminSettings />;
}

export default function AdminSettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="admin-dashboard-theme">
          <div className="admin-loading">Loading account settings…</div>
        </div>
      }
    >
      <AdminSettingsAccess />
    </Suspense>
  );
}
