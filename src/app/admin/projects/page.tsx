import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import ProjectsManager from "@/components/admin/ProjectsManager";
import { isAdminAuthenticated } from "@/lib/auth";

async function ProjectsAccess() {
  await connection();
  if (!(await isAdminAuthenticated())) redirect("/admin/login?reason=inactive");

  return <ProjectsManager />;
}

export default function AdminProjectsPage() {
  return (
    <Suspense
      fallback={
        <div className="projects-manager-theme">
          <div className="pm-loading">Loading project workspace…</div>
        </div>
      }
    >
      <ProjectsAccess />
    </Suspense>
  );
}
