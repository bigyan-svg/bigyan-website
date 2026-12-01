import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import Image from "next/image";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  FileText,
  ArrowUpRight,
  RefreshCw,
  Search,
  Sparkles,
} from "lucide-react";
import { db } from "@/prisma/db";
import { getCmsContent } from "@/lib/cms-content";
import "./blog.css";
import ScrollReveal from "@/components/ui/ScrollReveal";

export const metadata: Metadata = {
  title: "Technical Blog & Engineering Notes | Bigyan Sanjyal",
  description:
    "Deep-dive engineering notes, architecture write-ups, and production lessons on Machine Learning, Next.js, TypeScript, and PostgreSQL.",
  alternates: {
    canonical: "/blog",
  },
  openGraph: {
    title: "Technical Blog & Engineering Notes | Bigyan Sanjyal",
    description:
      "Deep-dive engineering notes, architecture write-ups, and production lessons on Machine Learning, Next.js, TypeScript, and PostgreSQL.",
    url: "/blog",
    type: "website",
  },
};

interface BlogPageProps {
  searchParams: Promise<{
    category?: string | string[];
    q?: string | string[];
  }>;
}

interface FormattedDate {
  label: string;
  iso?: string;
}

interface NormalizedPost {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  publishedDate: FormattedDate | null;
  readTime: string | null;
  tags: string[];
  featured: boolean;
  coverImageUrl: string;
}

const MAX_GRID_TAGS = 4;
const MAX_DISPLAY_CATEGORY_LENGTH = 60;

async function getPublishedPosts() {
  return db.orm.public.BlogPost
    .select(
      "slug",
      "id",
      "title",
      "excerpt",
      "category",
      "publishedAt",
      "readTime",
      "tags",
      "featured",
      "createdAt"
    )
    .where({ published: true })
    .orderBy((post) => post.createdAt.desc())
    .all();
}

type BlogPostRow = Awaited<ReturnType<typeof getPublishedPosts>>[number];

function formatPublishedDate(
  value: Date | string | null | undefined
): FormattedDate | null {
  if (!value) return null;

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return {
      label: new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      }).format(value),
      iso: value.toISOString(),
    };
  }

  const trimmed = value.trim();
  if (!trimmed) return null;

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return {
      label: trimmed,
      iso: parsed.toISOString(),
    };
  }

  return { label: trimmed };
}

function normalizeTags(tags: readonly string[] | null | undefined): string[] {
  if (!Array.isArray(tags)) return [];

  const seen = new Set<string>();
  const normalized: string[] = [];

  for (const rawTag of tags) {
    if (typeof rawTag !== "string") continue;
    const trimmed = rawTag.trim();
    if (!trimmed) continue;

    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    normalized.push(trimmed);
  }

  return normalized;
}

function normalizePost(
  post: BlogPostRow,
  metadata?: { coverImageUrl: string }
): NormalizedPost | null {
  const slug = typeof post.slug === "string" ? post.slug.trim() : "";
  if (!slug) return null;

  return {
    slug,
    title: post.title?.trim() || "Untitled Article",
    excerpt: post.excerpt?.trim() || "",
    category: post.category?.trim() || "",
    publishedDate: formatPublishedDate(post.publishedAt),
    readTime: post.readTime?.trim() || null,
    tags: normalizeTags(post.tags),
    featured: post.featured,
    coverImageUrl: metadata?.coverImageUrl ?? "",
  };
}

function getPublishedTimestamp(post: NormalizedPost): number {
  const timestamp = post.publishedDate?.iso
    ? Date.parse(post.publishedDate.iso)
    : post.publishedDate
      ? Date.parse(post.publishedDate.label)
      : Number.NaN;
  return Number.isNaN(timestamp) ? 0 : timestamp;
}

function formatCategoryDisplay(value: string): string {
  return value.length > MAX_DISPLAY_CATEGORY_LENGTH
    ? `${value.slice(0, MAX_DISPLAY_CATEGORY_LENGTH)}...`
    : value;
}

function PostMeta({
  publishedDate,
  readTime,
  showReadTimeIcon = false,
}: {
  publishedDate: FormattedDate | null;
  readTime: string | null;
  showReadTimeIcon?: boolean;
}) {
  if (!publishedDate && !readTime) return null;

  return (
    <div className="blog-post-meta">
      {publishedDate && (
        <span className="blog-meta-item">
          <Calendar aria-hidden="true" />
          {publishedDate.iso ? (
            <time dateTime={publishedDate.iso}>{publishedDate.label}</time>
          ) : (
            <span>{publishedDate.label}</span>
          )}
        </span>
      )}
      {publishedDate && readTime && <span aria-hidden="true">·</span>}
      {readTime && (
        <span className="blog-meta-item">
          {showReadTimeIcon && <BookOpen aria-hidden="true" />}
          <span>{readTime}</span>
        </span>
      )}
    </div>
  );
}

function PostTagList({
  tags,
  limit,
}: {
  tags: string[];
  limit?: number;
}) {
  if (tags.length === 0) return null;

  const visibleTags = limit ? tags.slice(0, limit) : tags;
  const remainingCount = limit ? Math.max(0, tags.length - limit) : 0;

  return (
    <div className="blog-tag-list">
      {visibleTags.map((tag) => (
        <span key={tag}>{tag}</span>
      ))}
      {remainingCount > 0 && <span>+{remainingCount} more</span>}
    </div>
  );
}

function PostArtwork({ post, featured = false }: { post: NormalizedPost; featured?: boolean }) {
  return (
    <div className={`blog-artwork${featured ? " is-featured" : ""}`} aria-hidden="true">
      {post.coverImageUrl ? (
        <Image src={post.coverImageUrl} alt="" fill sizes={featured ? "(max-width: 760px) 100vw, 45vw" : "(max-width: 760px) 100vw, 30vw"} unoptimized className="blog-artwork-image" />
      ) : (
        <>
      <div className="blog-artwork-topbar">
        <span />
        <span />
        <span />
        <small>{post.category || "TECHNICAL NOTE"}</small>
      </div>
      <div className="blog-artwork-canvas">
        <div className="blog-artwork-flow">
          <span className="blog-artwork-node">DATA</span>
          <i className="blog-artwork-connector" />
          <span className="blog-artwork-hub">AI</span>
          <i className="blog-artwork-connector" />
          <span className="blog-artwork-node">API</span>
        </div>
        <div className="blog-artwork-chart">
          {[36, 58, 45, 80, 63, 94, 70, 86].map((height, index) => (
            <i key={index} style={{ height: `${height}%` }} />
          ))}
        </div>
        <div className="blog-artwork-lines">
          <i />
          <i />
          <i />
          <i />
        </div>
        <div className="blog-artwork-spark" />
      </div>
        </>
      )}
    </div>
  );
}

function FeaturedPostCard({ post }: { post: NormalizedPost }) {
  const href = `/blog/${encodeURIComponent(post.slug)}`;

  return (
    <article className="blog-featured-card">
      <div className="blog-featured-heading">
        <div>
          <p className="blog-section-kicker">FEATURED ARTICLE</p>
          <h3>{post.title}</h3>
          <div className="blog-featured-meta">
            <PostMeta publishedDate={post.publishedDate} readTime={post.readTime} />
            {post.category && <span className="blog-category-label">{post.category}</span>}
          </div>
        </div>
        <span className="blog-featured-mark"><Sparkles aria-hidden="true" /></span>
      </div>

      <div className="blog-featured-content">
        <PostArtwork post={post} featured />
        <div className="blog-featured-copy">
          {post.excerpt && <p>{post.excerpt}</p>}
          {post.tags.length > 0 && (
            <div className="blog-featured-tags">
              <p>TOPICS</p>
              <PostTagList tags={post.tags} limit={5} />
            </div>
          )}
          <Link href={href} className="blog-read-button">
            Read full article <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}

function PostCard({ post }: { post: NormalizedPost }) {
  const href = `/blog/${encodeURIComponent(post.slug)}`;

  return (
    <article className="blog-post-card">
      <PostArtwork post={post} />
      <div className="blog-post-card-body">
        <div className="blog-post-card-meta">
          {post.category && <span className="blog-category-label">{post.category}</span>}
          <PostMeta publishedDate={post.publishedDate} readTime={post.readTime} />
        </div>
        <h3><Link href={href}>{post.title}</Link></h3>
        {post.excerpt && <p className="blog-post-excerpt">{post.excerpt}</p>}
        <PostTagList tags={post.tags} limit={MAX_GRID_TAGS} />
        <Link href={href} className="blog-post-link">
          Read article <ArrowRight aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

async function BlogListContent({ searchParams }: BlogPageProps) {
  await connection();
  const resolvedParams = await searchParams;
  const rawCategory = Array.isArray(resolvedParams.category)
    ? resolvedParams.category[0]
    : resolvedParams.category;
  const rawQuery = Array.isArray(resolvedParams.q)
    ? resolvedParams.q[0]
    : resolvedParams.q;
  const requestedCategory = rawCategory?.trim() || "All";
  const searchQuery = rawQuery?.trim() || "";

  let rawPosts: BlogPostRow[] = [];
  let blogStudio: Awaited<ReturnType<typeof getCmsContent>>["blogStudio"] | null = null;
  let loadError = false;

  try {
    const [postsResult, content] = await Promise.all([getPublishedPosts(), getCmsContent()]);
    rawPosts = postsResult;
    blogStudio = content.blogStudio;
  } catch (error) {
    console.error("Failed to fetch published blog posts:", error);
    loadError = true;
  }

  const postMetadata = new Map((blogStudio?.posts ?? []).map((metadata) => [metadata.postId, metadata]));
  const posts = rawPosts
    .map((post) => normalizePost(post, postMetadata.get(post.id)))
    .filter((post): post is NormalizedPost => post !== null)
    .sort((a, b) => getPublishedTimestamp(b) - getPublishedTimestamp(a));

  const categoryMap = new Map<string, { name: string; count: number }>();
  for (const post of posts) {
    if (!post.category) continue;
    const key = post.category.toLowerCase();
    if (key === "all") continue;

    const existing = categoryMap.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      categoryMap.set(key, { name: post.category, count: 1 });
    }
  }

  const categories = [
    { name: "All", count: posts.length },
    ...Array.from(categoryMap.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    ),
  ];

  const matchedCategory = categories.find(
    (category) => category.name.toLowerCase() === requestedCategory.toLowerCase()
  );
  const activeCategory = matchedCategory ? matchedCategory.name : requestedCategory;
  const categoryPosts =
    activeCategory === "All"
      ? posts
      : posts.filter(
          (post) => post.category.toLowerCase() === activeCategory.toLowerCase()
        );
  const searchTerms = searchQuery.toLowerCase();
  const filteredPosts = searchTerms
    ? categoryPosts.filter((post) =>
        [post.title, post.excerpt, post.category, ...post.tags]
          .join(" ")
          .toLowerCase()
          .includes(searchTerms)
      )
    : categoryPosts;

  const showFeatured = activeCategory === "All" && filteredPosts.length > 0;
  const featuredPost = showFeatured
    ? filteredPosts.find((post) => post.featured) ?? filteredPosts[0]
    : null;
  const gridPosts = featuredPost
    ? filteredPosts.filter((post) => post.slug !== featuredPost.slug)
    : filteredPosts;

  return (
    <div className="blog-theme">
      <div className="blog-shell">
        <nav className="blog-breadcrumb" aria-label="Breadcrumb">
          <Link href="/" className="blog-back-link">
            <ArrowLeft aria-hidden="true" />
            Back to Home
          </Link>
        </nav>

        <ScrollReveal direction="down" duration={650}>
        <section className="blog-hero">
          <div className="blog-hero-copy">
            <p className="blog-eyebrow">
              <span aria-hidden="true">06</span>
              INSIGHTS &amp; TECHNICAL WRITING
            </p>
            <h1>Ideas into <span>systems.</span></h1>
            <p className="blog-hero-description">
              Thoughts, tutorials, and deep dives into AI engineering,
              full-stack architectures, and distributed systems.
            </p>
          </div>

          <div className="blog-hero-orbit" aria-hidden="true">
            <span className="blog-hero-grid" />
            <span className="blog-hero-ring blog-hero-ring-outer" />
            <span className="blog-hero-ring blog-hero-ring-inner" />
            <span className="blog-hero-platform blog-hero-platform-back" />
            <span className="blog-hero-platform blog-hero-platform-front" />
            <span className="blog-hero-hub">WRITING<br />HUB</span>
            <span className="blog-hero-label blog-hero-label-ml">AI ENGINEERING</span>
            <span className="blog-hero-label blog-hero-label-web">FULL STACK</span>
            <span className="blog-hero-label blog-hero-label-systems">SYSTEMS</span>
            <span className="blog-hero-node blog-hero-node-one" />
            <span className="blog-hero-node blog-hero-node-two" />
          </div>

          {!loadError && (
            <div className="blog-hero-tools">
              <form action="/blog" method="get" className="blog-search-form">
                {activeCategory !== "All" && (
                  <input type="hidden" name="category" value={activeCategory} />
                )}
                <label className="sr-only" htmlFor="blog-search">
                  Search articles, tags, or topics
                </label>
                <Search aria-hidden="true" />
                <input
                  id="blog-search"
                  name="q"
                  type="search"
                  defaultValue={searchQuery}
                  placeholder="Search articles, tags, or topics..."
                />
                <button type="submit">Search</button>
              </form>

              {categories.length > 1 && (
                <nav aria-label="Filter articles by category" className="blog-category-nav">
                  {categories.map((category) => {
                    const isActive =
                      category.name.toLowerCase() === activeCategory.toLowerCase();
                    const params = new URLSearchParams();
                    if (category.name !== "All") params.set("category", category.name);
                    if (searchQuery) params.set("q", searchQuery);
                    const queryString = params.toString();
                    const href = queryString ? `/blog?${queryString}` : "/blog";

                    return (
                      <Link
                        key={category.name}
                        href={href}
                        aria-current={isActive ? "page" : undefined}
                        className={`blog-category-pill${isActive ? " is-active" : ""}`}
                      >
                        {category.name}
                        <span>{category.count}</span>
                      </Link>
                    );
                  })}
                </nav>
              )}
            </div>
          )}
        </section>
        </ScrollReveal>

        {loadError ? (
          <section role="alert" className="blog-state-card">
            <span className="blog-state-icon is-error"><AlertCircle aria-hidden="true" /></span>
            <h2>Unable to load articles</h2>
            <p>There was a temporary problem connecting to the database. Try reloading in a moment.</p>
            <Link href="/blog" className="blog-read-button">
              <RefreshCw aria-hidden="true" /> Retry
            </Link>
          </section>
        ) : filteredPosts.length === 0 ? (
          <section className="blog-state-card">
            <span className="blog-state-icon"><FileText aria-hidden="true" /></span>
            <h2>
              {posts.length === 0
                ? "No articles published yet"
                : searchQuery
                  ? `No results for "${searchQuery}"`
                  : `No articles found in "${formatCategoryDisplay(activeCategory)}"`}
            </h2>
            <p>
              {posts.length === 0
                ? "New engineering deep-dives are on the way. Check back soon."
                : "Try another search or choose a different category."}
            </p>
            {posts.length > 0 && (
              <Link href="/blog" className="blog-read-button">
                View all articles <ArrowRight aria-hidden="true" />
              </Link>
            )}
          </section>
        ) : (
          <>
            {featuredPost && (
              <section className="blog-section">
                <div className="blog-section-heading">
                  <h2>Featured post</h2>
                  {searchQuery && <span>{filteredPosts.length} matches</span>}
                </div>
                <ScrollReveal direction="up">
                  <FeaturedPostCard post={featuredPost} />
                </ScrollReveal>
              </section>
            )}

            {gridPosts.length > 0 && (
              <section aria-label="Published articles" className="blog-section">
                <div className="blog-section-heading">
                  <h2>{searchQuery ? "More matching articles" : "All articles"}</h2>
                  <span>{filteredPosts.length} posts</span>
                </div>
                <ScrollReveal as="div" direction="up" stagger={90} className="blog-post-grid">
                  {gridPosts.map((post) => (
                    <PostCard key={post.slug} post={post} />
                  ))}
                </ScrollReveal>
              </section>
            )}
          </>
        )}

        {!loadError && posts.length > 0 && (
          <section className="blog-cta">
            <div>
              <p className="blog-section-kicker">MORE FROM THE PORTFOLIO</p>
              <h2>Explore the work behind the writing</h2>
              <p>Browse projects and experience related to these engineering topics.</p>
            </div>
            <div className="blog-cta-actions">
              <Link href="/projects" className="blog-read-button">
                View projects <ArrowRight aria-hidden="true" />
              </Link>
              <Link href="/contact" className="blog-secondary-button">
                Get in touch
              </Link>
            </div>
          </section>
        )}

        {!loadError && blogStudio?.resources.some((resource) => resource.title && resource.url) && (
          <section className="blog-resource-vault" aria-labelledby="blog-resource-vault-heading">
            <div className="blog-section-heading">
              <h2 id="blog-resource-vault-heading">Downloads &amp; resource vault</h2>
            </div>
            <div className="blog-resource-grid">
              {blogStudio.resources.filter((resource) => resource.title && resource.url).map((resource) => (
                <a key={resource.id} href={resource.url} target="_blank" rel="noopener noreferrer">
                  <FileText aria-hidden="true" />
                  <span><strong>{resource.title}</strong><small>{resource.format}</small></span>
                  <ArrowUpRight aria-hidden="true" />
                </a>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

function BlogListFallback() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading technical articles"
      className="blog-theme"
    >
      <span className="sr-only">Loading articles...</span>
      <div className="blog-shell blog-fallback">
        <div className="blog-hero" />
        <div className="blog-featured-card" />
        <div className="blog-post-grid">
          <div className="blog-post-card" />
          <div className="blog-post-card" />
        </div>
      </div>
    </div>
  );
}

export default function BlogPage({ searchParams }: BlogPageProps) {
  return (
    <Suspense fallback={<BlogListFallback />}>
      <BlogListContent searchParams={searchParams} />
    </Suspense>
  );
}
