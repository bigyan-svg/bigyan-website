import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import EducationManager from "@/components/admin/EducationManager";
import { isAdminAuthenticated } from "@/lib/auth";

async function EducationAccess() {
  await connection();
  if (!(await isAdminAuthenticated())) redirect("/admin/login?reason=inactive");

  return <EducationManager />;
}

export default function AdminEducationPage() {
  return (
    <Suspense
      fallback={
        <div className="skills-manager-theme education-manager-theme">
          <div className="sm-loading">Loading education workspace…</div>
        </div>
      }
    >
      <EducationAccess />
    </Suspense>
  );
}
