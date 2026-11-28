"use client";

import { useDeferredValue, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  FileText,
  Layers,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";

const ALL_CATEGORY = "All";

export interface BlogPostCardItem {
  id: string;
  slug: string;
  category: string;
  publishedAt: string;
  /** Optional ISO date string (e.g. "2026-05-14") for the HTML <time> element */
  publishedAtIso?: string;
  readTime: string;
  featured: boolean;
  title: string;
  excerpt: string;
  tags: readonly string[];
}

export interface BlogCatalogProps {
  posts: readonly BlogPostCardItem[];
}

export default function BlogCatalog({ posts }: BlogCatalogProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>(ALL_CATEGORY);
  const [searchQuery, setSearchQuery] = useState("");

  const deferredQuery = useDeferredValue(searchQuery);

  const { categories, categoryCounts } = useMemo(() => {
    const counts = new Map<string, number>();
    for (const post of posts) {
      counts.set(post.category, (counts.get(post.category) ?? 0) + 1);
    }

    return {
      categories: [ALL_CATEGORY, ...Array.from(counts.keys())],
      categoryCounts: counts,
    };
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const query = deferredQuery.trim().toLowerCase();

    return posts.filter((post) => {
      const matchesCategory =
        selectedCategory === ALL_CATEGORY || post.category === selectedCategory;

      if (!matchesCategory) return false;
      if (query.length === 0) return true;

      return (
        post.title.toLowerCase().includes(query) ||
        post.excerpt.toLowerCase().includes(query) ||
        post.category.toLowerCase().includes(query) ||
        post.tags.some((tag) => tag.toLowerCase().includes(query))
      );
    });
  }, [posts, selectedCategory, deferredQuery]);

  const trimmedQuery = searchQuery.trim();
  const hasActiveFilters =
    selectedCategory !== ALL_CATEGORY || trimmedQuery.length > 0;

  const resetFilters = () => {
    setSelectedCategory(ALL_CATEGORY);
    setSearchQuery("");
  };

  const handleTagClick = (tag: string) => {
    const isSameTag = trimmedQuery.toLowerCase() === tag.toLowerCase();
    setSearchQuery(isSameTag ? "" : tag);
  };

  return (
    <div className="px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-12">
        {/* Top Breadcrumb */}
        <nav aria-label="Breadcrumb">
          <Link
            href="/"
            className="group inline-flex items-center gap-2 rounded-md text-xs font-semibold text-slate-600 transition hover:text-sky-600 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            <ArrowLeft
              aria-hidden="true"
              className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5"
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
              <FileText aria-hidden="true" className="h-3.5 w-3.5 text-sky-600" />
              <span>Engineering Notes &amp; Architecture Deep Dives</span>
            </div>

            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl lg:text-5xl">
              Technical Blog &amp;{" "}
              <span className="text-gradient-premium">Systems Writing.</span>
            </h1>

            <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
              Practical field notes on reproducible machine learning pipelines, model
              quantization, retrieval systems, and end-to-end type-safe full-stack
              architecture.
            </p>
          </div>

          {/* Filter & Search Toolbar */}
          {posts.length > 0 && (
            <div className="relative mt-8 flex flex-col gap-4 border-t border-slate-200/80 pt-6 lg:flex-row lg:items-center lg:justify-between">
              <div
                role="group"
                aria-label="Filter articles by topic"
                className="flex flex-wrap items-center gap-2"
              >
                <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                  <SlidersHorizontal
                    aria-hidden="true"
                    className="h-3.5 w-3.5 text-sky-600"
                  />
                  <span>Topic:</span>
                </span>

                {categories.map((category) => {
                  const isActive = selectedCategory === category;
                  const count =
                    category === ALL_CATEGORY
                      ? posts.length
                      : (categoryCounts.get(category) ?? 0);

                  return (
                    <button
                      key={category}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setSelectedCategory(category)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:outline-none ${
                        isActive
                          ? "bg-sky-600 text-white shadow-sm shadow-sky-600/20"
                          : "border border-slate-200/90 bg-white text-slate-700 hover:border-sky-300 hover:text-sky-700"
                      }`}
                    >
                      <span>{category}</span>
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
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
                  placeholder="Search articles, topics, or tags..."
                  aria-label="Search articles, topics, or tags"
                  className="w-full rounded-xl border border-slate-200/90 bg-white py-2.5 pr-9 pl-10 text-base font-medium text-slate-900 placeholder:text-slate-400 focus-visible:border-sky-500 focus-visible:ring-2 focus-visible:ring-sky-500/20 focus-visible:outline-none sm:text-sm"
                />
                {searchQuery.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search query"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none"
                  >
                    <X aria-hidden="true" className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Results Count */}
        {posts.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-500">
            <p aria-live="polite">
              Showing{" "}
              <span className="font-bold text-slate-900">
                {filteredPosts.length}
              </span>
              {hasActiveFilters ? ` of ${posts.length}` : ""}{" "}
              {filteredPosts.length === 1 ? "article" : "articles"}
              {selectedCategory !== ALL_CATEGORY ? ` in ${selectedCategory}` : ""}
              {trimmedQuery ? ` matching "${trimmedQuery}"` : ""}
            </p>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-md font-semibold text-sky-600 transition hover:text-sky-700 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:outline-none"
              >
                Reset filters
              </button>
            )}
          </div>
        )}

        {/* Articles Grid or Empty States */}
        {posts.length === 0 ? (
          <div className="tech-panel rounded-3xl p-12 text-center">
            <p className="text-base font-bold text-slate-900">
              No articles published yet
            </p>
            <p className="mt-2 text-sm text-slate-600">
              Engineering notes and architecture write-ups will appear here once
              published.
            </p>
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="tech-panel rounded-3xl p-12 text-center">
            <p className="text-base font-bold text-slate-900">
              No matching articles found
            </p>
            <p className="mt-2 text-sm text-slate-600">
              Try clearing your search term or switching back to all engineering
              topics.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-sky-700 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              Show All Articles
            </button>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredPosts.map((post) => (
              <article
                key={post.id}
                className="tech-panel tech-panel-hover flex flex-col justify-between rounded-3xl p-6 sm:p-7"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedCategory(post.category)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700 transition hover:border-sky-300 hover:bg-sky-100 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none"
                    >
                      <Layers aria-hidden="true" className="h-3 w-3" />
                      {post.category}
                    </button>

                    {post.featured && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-cyan-200 bg-cyan-50 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-800">
                        <Sparkles aria-hidden="true" className="h-3 w-3" />
                        Featured
                      </span>
                    )}
                  </div>

                  <div className="mt-4 flex items-center gap-2.5 text-xs font-medium text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Calendar
                        aria-hidden="true"
                        className="h-3.5 w-3.5 text-sky-600"
                      />
                      <time dateTime={post.publishedAtIso}>
                        {post.publishedAt}
                      </time>
                    </span>
                    <span aria-hidden="true">&bull;</span>
                    <span className="inline-flex items-center gap-1">
                      <BookOpen
                        aria-hidden="true"
                        className="h-3.5 w-3.5 text-sky-600"
                      />
                      {post.readTime}
                    </span>
                  </div>

                  <h2 className="mt-3 text-xl leading-snug font-bold text-slate-950">
                    <Link
                      href={`/blog/${post.slug}`}
                      className="rounded-md transition hover:text-sky-600 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:outline-none"
                    >
                      {post.title}
                    </Link>
                  </h2>

                  <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-600">
                    {post.excerpt}
                  </p>
                </div>

                <div className="mt-6 border-t border-slate-200/80 pt-5">
                  {post.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {post.tags.map((tag) => {
                        const isTagActive =
                          trimmedQuery.toLowerCase() === tag.toLowerCase();

                        return (
                          <button
                            key={tag}
                            type="button"
                            aria-pressed={isTagActive}
                            onClick={() => handleTagClick(tag)}
                            className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none ${
                              isTagActive
                                ? "border-sky-300 bg-sky-50 text-sky-800"
                                : "border-slate-200/80 bg-slate-50 text-slate-700 hover:border-sky-300 hover:text-sky-700"
                            }`}
                          >
                            {tag}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <Link
                    href={`/blog/${post.slug}`}
                    className="group mt-5 inline-flex items-center gap-1.5 rounded-md text-xs font-bold text-sky-600 transition hover:text-sky-700 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:outline-none"
                  >
                    <span>Read Technical Note</span>
                    <ArrowRight
                      aria-hidden="true"
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}