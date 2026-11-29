import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import AdminDashboard from "@/components/admin/AdminDashboard";
import { isAdminAuthenticated } from "@/lib/auth";
import { CMS_SECTION_KEYS } from "@/lib/cms-content";

type AdminSearchParams = Promise<{ tab?: string; section?: string }>;

async function AdminAccess({ searchParams }: { searchParams: AdminSearchParams }) {
  await connection();
  if (!(await isAdminAuthenticated())) redirect("/admin/login?reason=inactive");

  const params = await searchParams;
  const initialTab = params.tab === "content" || params.tab === "media" ? params.tab : "overview";
  const initialSection = CMS_SECTION_KEYS.find((section) => section === params.section) ?? "profile";
  return <AdminDashboard key={`${initialTab}-${initialSection}`} initialTab={initialTab} initialSection={initialSection} />;
}

export default function AdminPage({ searchParams }: { searchParams: AdminSearchParams }) {
  return (
    <Suspense
      fallback={
        <div className="admin-dashboard-theme">
          <div className="admin-loading">Loading secure workspace…</div>
        </div>
      }
    >
      <AdminAccess searchParams={searchParams} />
    </Suspense>
  );
}
