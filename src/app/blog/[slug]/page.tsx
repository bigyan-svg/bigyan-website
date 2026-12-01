import { cache, Fragment, Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Code2,
  ExternalLink,
  FileText,
  Layers,
  Quote,
  Sparkles,
} from "lucide-react";
import { db } from "@/prisma/db";
import { getCmsContent } from "@/lib/cms-content";
import ScrollReveal from "@/components/ui/ScrollReveal";
import "../blog.css";

type ContentBlock =
  | { type: "paragraph"; text: string }
  | { type: "subheading"; text: string }
  | { type: "unordered-list"; items: string[] }
  | { type: "ordered-list"; items: string[] }
  | { type: "blockquote"; text: string }
  | { type: "code"; language: string; caption: string; code: string };

interface ParsedSection {
  heading: string;
  blocks: ContentBlock[];
}

/**
 * Safely decodes and normalizes a dynamic route slug without throwing on malformed URI sequences.
 */
function normalizeSlug(rawSlug: string): string {
  try {
    return decodeURIComponent(rawSlug).trim().toLowerCase();
  } catch {
    return rawSlug.trim().toLowerCase();
  }
}

/**
 * Validates link targets so only safe HTTP(S) or site-relative paths are rendered as anchors.
 */
function isSafeHref(href: string): boolean {
  const trimmed = href.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return true;
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Parses stored Markdown article content into structured sections, subheadings,
 * paragraphs, ordered/unordered lists, blockquotes, and captioned fenced code blocks.
 */
function parseArticleContent(content: string): ParsedSection[] {
  const sections: ParsedSection[] = [];
  let current: ParsedSection = { heading: "", blocks: [] };

  const lines = content.split(/\r?\n/);
  let inCode = false;
  let codeLang = "text";
  let codeCaption = "Code Example";
  let codeLines: string[] = [];

  let paragraphLines: string[] = [];
  let unorderedItems: string[] = [];
  let orderedItems: string[] = [];
  let quoteLines: string[] = [];

  const flushParagraph = () => {
    const joined = paragraphLines.join(" ").trim();
    if (joined) {
      current.blocks.push({ type: "paragraph", text: joined });
    }
    paragraphLines = [];
  };

  const flushUnorderedList = () => {
    if (unorderedItems.length > 0) {
      current.blocks.push({ type: "unordered-list", items: [...unorderedItems] });
      unorderedItems = [];
    }
  };

  const flushOrderedList = () => {
    if (orderedItems.length > 0) {
      current.blocks.push({ type: "ordered-list", items: [...orderedItems] });
      orderedItems = [];
    }
  };

  const flushQuote = () => {
    const joined = quoteLines.join(" ").trim();
    if (joined) {
      current.blocks.push({ type: "blockquote", text: joined });
    }
    quoteLines = [];
  };

  const flushAllTextBuffers = () => {
    flushParagraph();
    flushUnorderedList();
    flushOrderedList();
    flushQuote();
  };

  for (const line of lines) {
    if (inCode) {
      if (line.trim().startsWith("```")) {
        current.blocks.push({
          type: "code",
          language: codeLang,
          caption: codeCaption,
          code: codeLines.join("\n"),
        });
        inCode = false;
        codeLines = [];
      } else {
        codeLines.push(line);
      }
      continue;
    }

    const trimmed = line.trim();

    // Fenced code block start
    if (trimmed.startsWith("```")) {
      flushAllTextBuffers();
      const meta = trimmed.slice(3).trim();
      const langMatch = meta.match(/^([a-zA-Z0-9_-]+)/);
      const titleMatch = meta.match(/title=(?:"([^"]+)"|'([^']+)')/);
      codeLang = langMatch ? langMatch[1] : "text";
      codeCaption =
        titleMatch?.[1] ?? titleMatch?.[2] ?? `${codeLang.toUpperCase()} Snippet`;
      inCode = true;
      codeLines = [];
      continue;
    }

    // Section subheading (###)
    if (trimmed.startsWith("### ")) {
      flushAllTextBuffers();
      current.blocks.push({
        type: "subheading",
        text: trimmed.slice(4).trim(),
      });
      continue;
    }

    // Major section heading (##)
    if (trimmed.startsWith("## ")) {
      flushAllTextBuffers();
      if (current.heading || current.blocks.length > 0) {
        sections.push(current);
      }
      current = {
        heading: trimmed.slice(3).trim(),
        blocks: [],
      };
      continue;
    }

    // Blockquote (> ...)
    if (trimmed.startsWith("> ")) {
      flushParagraph();
      flushUnorderedList();
      flushOrderedList();
      quoteLines.push(trimmed.slice(2).trim());
      continue;
    }

    // Unordered list item (- ... or * ...)
    const unorderedMatch = trimmed.match(/^[-*]\s+(.+)$/);
    if (unorderedMatch) {
      flushParagraph();
      flushOrderedList();
      flushQuote();
      unorderedItems.push(unorderedMatch[1].trim());
      continue;
    }

    // Ordered list item (1. ...)
    const orderedMatch = trimmed.match(/^\d+\.\s+(.+)$/);
    if (orderedMatch) {
      flushParagraph();
      flushUnorderedList();
      flushQuote();
      orderedItems.push(orderedMatch[1].trim());
      continue;
    }

    // Blank line separator
    if (trimmed === "") {
      flushAllTextBuffers();
      continue;
    }

    // Regular prose line
    flushUnorderedList();
    flushOrderedList();
    flushQuote();
    paragraphLines.push(trimmed);
  }

  // Flush any trailing unclosed code block or text buffer at EOF
  if (inCode && codeLines.length > 0) {
    current.blocks.push({
      type: "code",
      language: codeLang,
      caption: codeCaption,
      code: codeLines.join("\n"),
    });
  } else {
    flushAllTextBuffers();
  }

  if (current.heading || current.blocks.length > 0) {
    sections.push(current);
  }

  return sections;
}

/**
 * Safely renders inline `code`, **bold**, *italic*, and [label](url) segments
 * without using dangerouslySetInnerHTML, preserving standalone math asterisks
 * and balanced parentheses inside URLs.
 */
function renderInlineFormatting(text: string): ReactNode[] {
  const tokenRegex =
    /(`[^`]+`|\*\*(?!\s)[^*]+(?<!\s)\*\*|\*(?!\s)[^*]+(?<!\s)\*|\[[^\]]+\]\((?:[^()\s]+|\([^()\s]*\))+\))/g;
  const segments = text.split(tokenRegex);

  return segments.map((segment, index) => {
    if (!segment) {
      return null;
    }

    // Inline code
    if (segment.startsWith("`") && segment.endsWith("`") && segment.length > 2) {
      return (
        <code
          key={`code-${index}`}
          className="rounded-md border border-slate-200/90 bg-slate-100/90 px-1.5 py-0.5 font-mono text-[0.85em] font-medium text-sky-800"
        >
          {segment.slice(1, -1)}
        </code>
      );
    }

    // Bold text
    if (segment.startsWith("**") && segment.endsWith("**") && segment.length > 4) {
      return (
        <strong key={`bold-${index}`} className="font-semibold text-slate-950">
          {segment.slice(2, -2)}
        </strong>
      );
    }

    // Italic text
    if (segment.startsWith("*") && segment.endsWith("*") && segment.length > 2) {
      return (
        <em key={`em-${index}`} className="italic text-slate-800">
          {segment.slice(1, -1)}
        </em>
      );
    }

    // Markdown link (supports balanced parentheses in URLs)
    const linkMatch = segment.match(/^\[([^\]]+)\]\((.+)\)$/);
    if (linkMatch) {
      const [, label, rawHref] = linkMatch;
      const href = rawHref.trim();

      if (isSafeHref(href)) {
        const isInternal = href.startsWith("/");
        if (isInternal) {
          return (
            <Link
              key={`link-${index}`}
              href={href}
              className="font-semibold text-sky-600 underline decoration-sky-300 underline-offset-4 transition hover:text-sky-700"
            >
              {label}
            </Link>
          );
        }

        return (
          <a
            key={`link-${index}`}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-sky-600 underline decoration-sky-300 underline-offset-4 transition hover:text-sky-700"
          >
            {label}
          </a>
        );
      }

      return <Fragment key={`text-${index}`}>{label}</Fragment>;
    }

    return <Fragment key={`text-${index}`}>{segment}</Fragment>;
  });
}

const getPostBySlug = cache(async (slug: string) => {
  return db.orm.public.BlogPost.where({ slug }).first();
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  await connection();
  const { slug } = await params;
  const normalizedSlug = normalizeSlug(slug);
  const article = await getPostBySlug(normalizedSlug);

  if (!article || !article.published) {
    return {
      title: "Article Not Found | Bigyan Sanjyal",
      robots: { index: false, follow: false },
    };
  }

  return {
    title: `${article.title} | Bigyan Sanjyal`,
    description: article.excerpt,
    alternates: {
      canonical: `/blog/${article.slug}`,
    },
    openGraph: {
      title: article.title,
      description: article.excerpt,
      type: "article",
      authors: ["Bigyan Sanjyal"],
      tags: [...article.tags],
    },
  };
}

async function BlogArticleContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;
  const normalizedSlug = normalizeSlug(slug);

  const [article, publishedPosts, content] = await Promise.all([
    getPostBySlug(normalizedSlug),
    db.orm.public.BlogPost
      .select("slug", "title", "published", "createdAt")
      .where({ published: true })
      .orderBy((b) => b.createdAt.asc())
      .all(),
    getCmsContent(),
  ]);

  if (!article || !article.published) {
    notFound();
  }

  const sections = parseArticleContent(article.content);
  const articleMetadata = content.blogStudio.posts.find((item) => item.postId === article.id);
  const attachments = articleMetadata?.attachments.filter((item) => item.title && item.url) ?? [];

  const currentIndex = publishedPosts.findIndex(
    (item) => item.slug === article.slug
  );
  const hasMultiplePosts = publishedPosts.length > 1 && currentIndex >= 0;
  const nextArticle = hasMultiplePosts
    ? publishedPosts[(currentIndex + 1) % publishedPosts.length]
    : null;
  const previousArticle =
    publishedPosts.length > 2 && currentIndex >= 0
      ? publishedPosts[
          (currentIndex - 1 + publishedPosts.length) % publishedPosts.length
        ]
      : null;

  return (
    <div className="px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-10">
        {/* Top Breadcrumb Navigation */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center justify-between gap-4"
        >
          <Link
            href="/blog"
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 transition hover:text-sky-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to All Articles</span>
          </Link>

          <div className="flex items-center gap-3 text-xs font-medium tabular-nums text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-sky-600" />
              {article.publishedAt}
            </span>
            <span aria-hidden="true">&bull;</span>
            <span className="inline-flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5 text-sky-600" />
              {article.readTime}
            </span>
          </div>
        </nav>

        {/* Article Header Card */}
        <ScrollReveal direction="down" duration={650}>
        <header className="tech-panel relative overflow-hidden rounded-3xl p-8 sm:p-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl"
          />

          <div className="relative">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-3.5 py-1 text-xs font-semibold text-sky-700">
              <Layers className="h-3.5 w-3.5" />
              {article.category}
            </span>

            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl lg:text-[2.65rem] lg:leading-[1.15]">
              {article.title}
            </h1>

            <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
              {article.excerpt}
            </p>

            {articleMetadata?.coverImageUrl && (
              <div className="blog-article-cover">
                <Image src={articleMetadata.coverImageUrl} alt="" fill sizes="(max-width: 768px) 100vw, 800px" unoptimized />
              </div>
            )}

            {/* Author & Tags Bar */}
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200/80 pt-6">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-200 bg-linear-to-br from-sky-50 to-cyan-100/70 text-xs font-extrabold text-sky-700">
                  BS
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-950">Bigyan Sanjyal</p>
                  <p className="text-xs font-medium text-slate-500">
                    Computer Engineering Student
                  </p>
                </div>
              </div>

              {article.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {article.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-lg border border-slate-200/90 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </header>
        </ScrollReveal>

        {/* Key Takeaways Box */}
        {article.takeaways.length > 0 && (
          <ScrollReveal direction="up" delay={80}>
          <section
            aria-label="Key Engineering Takeaways"
            className="tech-panel rounded-3xl p-7 sm:p-8"
          >
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-sky-600">
              <Sparkles className="h-4 w-4" />
              <span>Key Engineering Takeaways</span>
            </div>

            <ul className="mt-4 space-y-3">
              {article.takeaways.map((point, index) => (
                <li
                  key={`takeaway-${index}`}
                  className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white/95 p-4 text-sm leading-relaxed text-slate-700"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                  <span>{renderInlineFormatting(point)}</span>
                </li>
              ))}
            </ul>
          </section>
          </ScrollReveal>
        )}

        {/* Article Body Sections */}
        {sections.length > 0 && (
          <ScrollReveal as="article" direction="up" delay={80} className="tech-panel space-y-10 rounded-3xl p-7 sm:p-11">
            {sections.map((section, sectionIndex) => (
              <section
                key={section.heading ? `sec-${section.heading}` : `sec-${sectionIndex}`}
                className="space-y-4"
              >
                {section.heading && (
                  <h2 className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
                    {section.heading}
                  </h2>
                )}

                {section.blocks.map((block, blockIndex) => {
                  if (block.type === "subheading") {
                    return (
                      <h3
                        key={`sub-${blockIndex}`}
                        className="pt-2 text-base font-bold text-slate-900 sm:text-lg"
                      >
                        {block.text}
                      </h3>
                    );
                  }

                  if (block.type === "paragraph") {
                    return (
                      <p
                        key={`p-${blockIndex}`}
                        className="text-sm leading-relaxed text-slate-700 sm:text-base sm:leading-7"
                      >
                        {renderInlineFormatting(block.text)}
                      </p>
                    );
                  }

                  if (block.type === "unordered-list") {
                    return (
                      <ul
                        key={`ul-${blockIndex}`}
                        className="list-disc space-y-2 pl-6 text-sm leading-relaxed text-slate-700 sm:text-base sm:leading-7"
                      >
                        {block.items.map((item, itemIdx) => (
                          <li key={`uli-${itemIdx}`}>{renderInlineFormatting(item)}</li>
                        ))}
                      </ul>
                    );
                  }

                  if (block.type === "ordered-list") {
                    return (
                      <ol
                        key={`ol-${blockIndex}`}
                        className="list-decimal space-y-2 pl-6 text-sm leading-relaxed text-slate-700 sm:text-base sm:leading-7"
                      >
                        {block.items.map((item, itemIdx) => (
                          <li key={`oli-${itemIdx}`}>{renderInlineFormatting(item)}</li>
                        ))}
                      </ol>
                    );
                  }

                  if (block.type === "blockquote") {
                    return (
                      <blockquote
                        key={`quote-${blockIndex}`}
                        className="flex items-start gap-3 rounded-2xl border-l-4 border-sky-500 bg-sky-50/60 p-4 text-sm italic leading-relaxed text-slate-700 sm:text-base"
                      >
                        <Quote className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                        <span>{renderInlineFormatting(block.text)}</span>
                      </blockquote>
                    );
                  }

                  return (
                    <div
                      key={`code-${blockIndex}`}
                      className="mt-5 overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-950 text-slate-100 shadow-sm"
                    >
                      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-4 py-2.5 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-medium text-slate-300">
                          <Code2 className="h-3.5 w-3.5 text-sky-400" />
                          {block.caption}
                        </span>
                        <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-[11px] uppercase text-sky-300">
                          {block.language}
                        </span>
                      </div>
                      <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-slate-100 sm:p-5 sm:text-[13px]">
                        <code data-language={block.language}>{block.code}</code>
                      </pre>
                    </div>
                  );
                })}
              </section>
            ))}
          </ScrollReveal>
        )}

        {attachments.length > 0 && (
          <section className="blog-article-resources" aria-labelledby="blog-article-resources-heading">
            <h2 id="blog-article-resources-heading">Article resources</h2>
            <div>
              {attachments.map((resource) => (
                <a key={resource.id} href={resource.url} target="_blank" rel="noopener noreferrer">
                  <FileText aria-hidden="true" />
                  <span><strong>{resource.title}</strong><small>{resource.format}</small></span>
                  <ExternalLink aria-hidden="true" />
                </a>
              ))}
            </div>
          </section>
        )}

        {/* Adjacent Article Footer Navigation */}
        {(previousArticle || nextArticle) && (
          <nav
            aria-label="Article navigation"
            className="tech-panel grid gap-4 rounded-3xl p-6 sm:grid-cols-2 sm:px-8"
          >
            {previousArticle ? (
              <Link
                href={`/blog/${previousArticle.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white/90 p-4 transition hover:border-sky-300"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 group-hover:text-sky-600">
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Previous Note</span>
                </span>
                <span className="mt-1.5 line-clamp-2 text-sm font-bold text-slate-950">
                  {previousArticle.title}
                </span>
              </Link>
            ) : (
              <div className="hidden sm:block" />
            )}

            {nextArticle && (
              <Link
                href={`/blog/${nextArticle.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-sky-200/80 bg-sky-50/50 p-4 text-right transition hover:border-sky-300 hover:bg-sky-100/60"
              >
                <span className="inline-flex items-center justify-end gap-1.5 text-xs font-semibold uppercase tracking-wider text-sky-700">
                  <span>Next Technical Note</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
                <span className="mt-1.5 line-clamp-2 text-sm font-bold text-slate-950">
                  {nextArticle.title}
                </span>
              </Link>
            )}
          </nav>
        )}
      </div>
    </div>
  );
}

function BlogArticleFallback() {
  return (
    <div className="px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-8">
        <div className="tech-panel h-72 animate-pulse rounded-3xl" />
        <div className="tech-panel h-48 animate-pulse rounded-3xl" />
        <div className="tech-panel h-96 animate-pulse rounded-3xl" />
      </div>
    </div>
  );
}

export default function BlogArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<BlogArticleFallback />}>
      <BlogArticleContent params={params} />
    </Suspense>
  );
}