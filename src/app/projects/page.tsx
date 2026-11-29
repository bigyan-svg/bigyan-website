import type { Metadata } from "next";
import { Suspense } from "react";
import ProjectsCatalog from "@/components/projects/ProjectsCatalog";
import { getCmsContent } from "@/lib/cms-content";
import "./projects.css";

export const metadata: Metadata = {
  title: "Projects | Bigyan Sanjyal",
  description:
    "Personal web development and collaborative academic projects by Bigyan Sanjyal.",
  alternates: { canonical: "/projects" },
  openGraph: {
    title: "Projects | Bigyan Sanjyal",
    description:
      "Personal web development and collaborative academic projects by Bigyan Sanjyal.",
    url: "/projects",
    type: "website",
  },
};

async function ProjectsPageContent() {
  const content = await getCmsContent();
  const projects = content.projects
    .filter((project) => project.published)
    .sort((left, right) => left.sortOrder - right.sortOrder);

  return <ProjectsCatalog projects={projects} />;
}

export default function ProjectsPage() {
  return (
    <Suspense fallback={<div className="min-h-96 animate-pulse rounded-3xl bg-slate-100" />}>
      <ProjectsPageContent />
    </Suspense>
  );
}
