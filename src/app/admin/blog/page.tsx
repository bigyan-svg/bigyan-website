import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import BlogManager from "@/components/admin/BlogManager";
import { isAdminAuthenticated } from "@/lib/auth";

async function BlogAccess() {
  await connection();
  if (!(await isAdminAuthenticated())) redirect("/admin/login?reason=inactive");

  return <BlogManager />;
}

export default function AdminBlogPage() {
  return (
    <Suspense
      fallback={
        <div className="skills-manager-theme blog-manager-theme">
          <div className="sm-loading">Loading writing workspace…</div>
        </div>
      }
    >
      <BlogAccess />
    </Suspense>
  );
}
