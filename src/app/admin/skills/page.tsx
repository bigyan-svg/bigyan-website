import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import SkillsManager from "@/components/admin/SkillsManager";
import { isAdminAuthenticated } from "@/lib/auth";

async function SkillsAccess() {
  await connection();
  if (!(await isAdminAuthenticated())) redirect("/admin/login?reason=inactive");

  return <SkillsManager />;
}

export default function AdminSkillsPage() {
  return (
    <Suspense
      fallback={
        <div className="skills-manager-theme">
          <div className="sm-loading">Loading skills workspace…</div>
        </div>
      }
    >
      <SkillsAccess />
    </Suspense>
  );
}
