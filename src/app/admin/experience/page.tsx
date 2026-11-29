import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import ExperienceManager from "@/components/admin/ExperienceManager";
import { isAdminAuthenticated } from "@/lib/auth";

async function ExperienceAccess() {
  await connection();
  if (!(await isAdminAuthenticated())) redirect("/admin/login?reason=inactive");

  return <ExperienceManager />;
}

export default function AdminExperiencePage() {
  return (
    <Suspense
      fallback={
        <div className="skills-manager-theme experience-manager-theme">
          <div className="sm-loading">Loading experience workspace…</div>
        </div>
      }
    >
      <ExperienceAccess />
    </Suspense>
  );
}
