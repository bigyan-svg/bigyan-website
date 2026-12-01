"use client";

import { useDeferredValue, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  FolderGit2,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { GitHubIcon } from "@/components/ui/BrandIcons";
import ScrollReveal from "@/components/ui/ScrollReveal";

const ALL_CATEGORY = "All";

export interface ProjectCardItem {
  id: string;
  slug: string;
  category: string;
  year: string | number;
  role: string;
  featured: boolean;
  title: string;
  summary: string;
  metric: string;
  tags: readonly string[];
  githubUrl: string | null;
  liveUrl: string | null;
}

export interface ProjectsCatalogProps {
  projects: readonly ProjectCardItem[];
}

export default function ProjectsCatalog({ projects }: ProjectsCatalogProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>(ALL_CATEGORY);
  const [searchQuery, setSearchQuery] = useState("");

  const deferredQuery = useDeferredValue(searchQuery);

  const { categories, categoryCounts } = useMemo(() => {
    const counts = new Map<string, number>();
    const canonicalNames = new Map<string, string>();

    for (const project of projects) {
      const trimmedCategory = project.category.trim();
      if (!trimmedCategory) continue;

      const key = trimmedCategory.toLowerCase();
      if (key === ALL_CATEGORY.toLowerCase()) continue;

      const canonical = canonicalNames.get(key) ?? trimmedCategory;
      canonicalNames.set(key, canonical);
      counts.set(canonical, (counts.get(canonical) ?? 0) + 1);
    }

    return {
      categories: [ALL_CATEGORY, ...Array.from(counts.keys())],
      categoryCounts: counts,
    };
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const query = deferredQuery.trim().toLowerCase();
    const activeCategoryKey = selectedCategory.toLowerCase();

    return projects.filter((project) => {
      const matchesCategory =
        selectedCategory === ALL_CATEGORY ||
        project.category.trim().toLowerCase() === activeCategoryKey;

      if (!matchesCategory) return false;
      if (query.length === 0) return true;

      return (
        project.title.toLowerCase().includes(query) ||
        project.summary.toLowerCase().includes(query) ||
        project.category.toLowerCase().includes(query) ||
        project.role.toLowerCase().includes(query) ||
        project.metric.toLowerCase().includes(query) ||
        String(project.year).toLowerCase().includes(query) ||
        project.tags.some((tag) => tag.toLowerCase().includes(query))
      );
    });
  }, [projects, selectedCategory, deferredQuery]);

  const trimmedQuery = searchQuery.trim();
  const hasActiveFilters =
    selectedCategory !== ALL_CATEGORY || trimmedQuery.length > 0;

  const resetFilters = () => {
    setSelectedCategory(ALL_CATEGORY);
    setSearchQuery("");
  };

  const handleCategorySelect = (category: string) => {
    const trimmed = category.trim();
    if (!trimmed) return;

    const matched = categories.find(
      (item) => item.toLowerCase() === trimmed.toLowerCase()
    );
    setSelectedCategory(matched ?? ALL_CATEGORY);
  };

  const handleTagClick = (tag: string) => {
    const isSameTag = trimmedQuery.toLowerCase() === tag.toLowerCase();
    setSearchQuery(isSameTag ? "" : tag);
  };

  return (
    <div className="projects-catalog-theme px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-12">
        {/* Top Breadcrumb */}
        <nav aria-label="Breadcrumb">
          <Link
            href="/"
            className="group inline-flex items-center gap-2 rounded-md text-xs font-semibold text-slate-600 transition hover:text-sky-600 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            <ArrowLeft
              aria-hidden="true"
              className="h-3.5 w-3.5 transition-transform motion-safe:group-hover:-translate-x-0.5"
            />
            <span>Back to Home</span>
          </Link>
        </nav>

        {/* Page Header */}
        <section className="tech-panel relative overflow-hidden rounded-3xl p-8 sm:p-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl"
          />

          <div className="relative max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-sky-50/90 px-3.5 py-1 text-xs font-semibold text-sky-800">
              <FolderGit2
                aria-hidden="true"
                className="h-3.5 w-3.5 text-sky-600"
              />
              <span>Project Portfolio</span>
            </div>

            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl lg:text-5xl">
              Selected{" "}
              <span className="text-gradient-premium">Projects.</span>
            </h1>

            <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
              Personal web development and collaborative academic work,
              including the technologies used and links to the live website
              or source repository where available.
            </p>
          </div>

          {/* Filter & Search Toolbar */}
          {projects.length > 0 && (
            <div className="relative mt-8 flex flex-col gap-4 border-t border-slate-200/80 pt-6 lg:flex-row lg:items-center lg:justify-between">
              <div
                role="group"
                aria-label="Filter projects by domain"
                className="flex flex-wrap items-center gap-2"
              >
                <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                  <SlidersHorizontal
                    aria-hidden="true"
                    className="h-3.5 w-3.5 text-sky-600"
                  />
                  <span>Domain:</span>
                </span>

                {categories.map((category) => {
                  const isActive = selectedCategory === category;
                  const count =
                    category === ALL_CATEGORY
                      ? projects.length
                      : (categoryCounts.get(category) ?? 0);

                  return (
                    <button
                      key={category}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setSelectedCategory(category)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:outline-none ${
                        isActive
                          ? "bg-[linear-gradient(135deg,#3867ff,#6366f1_55%,#8b5cf6)] text-white shadow-sm shadow-indigo-500/20"
                          : "border border-slate-200/90 bg-white text-slate-700 hover:border-indigo-300 hover:text-violet-700"
                      }`}
                    >
                      <span>{category}</span>
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                          isActive
                            ? "bg-white/20 text-white"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full lg:w-80">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter by title, domain, or stack..."
                  aria-label="Filter projects by title, domain, or tech stack"
                  className="w-full rounded-xl border border-slate-200/90 bg-white py-2.5 pr-9 pl-10 text-base font-medium text-slate-900 placeholder:text-slate-400 focus-visible:border-sky-500 focus-visible:ring-2 focus-visible:ring-sky-500/20 focus-visible:outline-none sm:text-sm"
                />
                {searchQuery.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search query"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none"
                  >
                    <X aria-hidden="true" className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Results Count */}
        {projects.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-500">
            <p aria-live="polite" className="max-w-full wrap-break-word">
              Showing{" "}
              <span className="font-bold tabular-nums text-slate-900">
                {filteredProjects.length}
              </span>
              {hasActiveFilters ? (
                <span className="tabular-nums"> of {projects.length}</span>
              ) : (
                ""
              )}{" "}
              {filteredProjects.length === 1 ? "project" : "projects"}
              {selectedCategory !== ALL_CATEGORY
                ? ` in ${selectedCategory}`
                : ""}
              {trimmedQuery ? ` matching "${trimmedQuery}"` : ""}
            </p>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="cursor-pointer rounded-md font-semibold text-sky-600 transition hover:text-sky-700 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:outline-none"
              >
                Reset filters
              </button>
            )}
          </div>
        )}

        {/* Projects Grid or Empty States */}
        {projects.length === 0 ? (
          <div className="tech-panel rounded-3xl p-12 text-center">
            <p className="text-base font-bold text-slate-900">
              No projects published yet
            </p>
            <p className="mt-2 text-sm text-slate-600">
              Engineering case studies and production architectures will appear
              here once published.
            </p>
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="tech-panel rounded-3xl p-12 text-center">
            <p className="text-base font-bold text-slate-900">
              No matching projects found
            </p>
            <p className="mt-2 text-sm text-slate-600">
              Try clearing your search term or switching back to all engineering
              domains.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-sky-700 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              Show All Projects
            </button>
          </div>
        ) : (
          <ScrollReveal
            as="div"
            direction="up"
            stagger={90}
            className="grid gap-6 md:grid-cols-2 lg:grid-cols-3"
          >
            {filteredProjects.map((project) => {
              const caseStudyHref = `/projects/${encodeURIComponent(
                project.slug
              )}`;
              const categoryLabel = project.category.trim();
              const yearLabel = String(project.year ?? "").trim();

              return (
                <article
                  key={project.id}
                  className="tech-panel tech-panel-hover flex flex-col justify-between rounded-3xl p-6 sm:p-7"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {categoryLabel && (
                          <button
                            type="button"
                            onClick={() => handleCategorySelect(categoryLabel)}
                            className="cursor-pointer rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700 transition hover:border-sky-300 hover:bg-sky-100 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none"
                          >
                            {categoryLabel}
                          </button>
                        )}
                        {project.featured && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-cyan-200 bg-cyan-50 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-800">
                            <Sparkles aria-hidden="true" className="h-3 w-3" />
                            <span>Featured</span>
                          </span>
                        )}
                        {yearLabel && (
                          <span className="text-xs font-medium tabular-nums text-slate-400">
                            {yearLabel}
                          </span>
                        )}
                      </div>

                      {(project.githubUrl || project.liveUrl) && (
                        <div className="flex shrink-0 items-center gap-1.5">
                          {project.githubUrl && (
                            <a
                              href={project.githubUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`${project.title} GitHub repository (opens in a new tab)`}
                              title="View Source Code"
                              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:border-sky-300 hover:text-sky-600 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none"
                            >
                              <GitHubIcon
                                aria-hidden="true"
                                className="h-3.5 w-3.5"
                              />
                            </a>
                          )}
                          {project.liveUrl && (
                            <a
                              href={project.liveUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`${project.title} live demo (opens in a new tab)`}
                              title="Open Live Deployment"
                              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:border-sky-300 hover:text-sky-600 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none"
                            >
                              <ArrowUpRight
                                aria-hidden="true"
                                className="h-3.5 w-3.5"
                              />
                            </a>
                          )}
                        </div>
                      )}
                    </div>

                    <h2 className="mt-5 text-xl leading-snug font-bold text-slate-950">
                      <Link
                        href={caseStudyHref}
                        className="rounded-md transition hover:text-sky-600 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:outline-none"
                      >
                        {project.title}
                      </Link>
                    </h2>

                    {project.role && (
                      <p className="mt-1 text-xs font-medium text-slate-500">
                        Role: {project.role}
                      </p>
                    )}

                    {project.summary && (
                      <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-600">
                        {project.summary}
                      </p>
                    )}

                    {project.metric && (
                      <div className="mt-4 rounded-xl border border-cyan-200/70 bg-cyan-50/50 px-3.5 py-2 text-xs font-semibold text-cyan-900">
                        Status: {project.metric}
                      </div>
                    )}
                  </div>

                  <div className="mt-6 border-t border-slate-200/80 pt-5">
                    {project.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {project.tags.map((tag) => {
                          const isTagActive =
                            trimmedQuery.toLowerCase() === tag.toLowerCase();

                          return (
                            <button
                              key={tag}
                              type="button"
                              aria-pressed={isTagActive}
                              onClick={() => handleTagClick(tag)}
                              className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-medium transition focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none ${
                                isTagActive
                                  ? "border-indigo-300 bg-[linear-gradient(135deg,rgba(56,103,255,0.12),rgba(139,92,246,0.10)] text-indigo-800"
                                  : "border-slate-200/80 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:text-violet-700"
                              }`}
                            >
                              {tag}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <Link
                      href={caseStudyHref}
                      className="group mt-5 inline-flex items-center gap-1.5 rounded-md text-xs font-bold text-sky-600 transition hover:text-sky-700 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:outline-none"
                    >
                      <span>Read Technical Case Study</span>
                      <ArrowRight
                        aria-hidden="true"
                        className="h-3.5 w-3.5 transition-transform motion-safe:group-hover:translate-x-0.5"
                      />
                    </Link>
                  </div>
                </article>
              );
            })}
          </ScrollReveal>
        )}
      </div>
    </div>
  );
}