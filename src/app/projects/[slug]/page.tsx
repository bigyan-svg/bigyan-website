import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock3,
  Code2,
  Cpu,
  FileText,
  Gauge,
  Layers3,
  Sparkles,
  Workflow,
} from "lucide-react";
import { GitHubIcon } from "@/components/ui/BrandIcons";
import ScrollReveal from "@/components/ui/ScrollReveal";
import { getCmsContent } from "@/lib/cms-content";
import "./case-study.css";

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
 * Validates external URLs so only HTTP(S) destinations are rendered as clickable links.
 */
function toSafeExternalUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function toSafeResourceUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  return toSafeExternalUrl(trimmed);
}

function normalizeStringList(items: readonly string[] | null | undefined): string[] {
  if (!Array.isArray(items)) return [];

  const seen = new Set<string>();
  const normalized: string[] = [];

  for (const item of items) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim();
    if (!trimmed) continue;

    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    normalized.push(trimmed);
  }

  return normalized;
}

async function getProjectBySlug(slug: string) {
  const content = await getCmsContent();
  return content.projects.find((project) => project.slug === slug && project.published) ?? null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const normalizedSlug = normalizeSlug(slug);
  const project = await getProjectBySlug(normalizedSlug);

  if (!project) {
    return {
      title: "Project Not Found | Bigyan Sanjyal",
      robots: { index: false, follow: false },
    };
  }

  const canonicalPath = `/projects/${encodeURIComponent(project.slug)}`;

  return {
    title: `${project.title} — Case Study | Bigyan Sanjyal`,
    description: project.teaserSubtitle || project.summary,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      title: `${project.title} — Case Study | Bigyan Sanjyal`,
      description: project.teaserSubtitle || project.summary,
      url: canonicalPath,
      type: "article",
    },
  };
}

async function ProjectCaseStudyContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const normalizedSlug = normalizeSlug(slug);

  const content = await getCmsContent();
  const project = content.projects.find(
    (item) => item.slug === normalizedSlug && item.published
  );
  const orderedProjects = content.projects
    .filter((item) => item.published)
    .sort(
    (a, b) => a.sortOrder - b.sortOrder
  );

  if (!project) {
    notFound();
  }

  const safeGithubUrl = toSafeExternalUrl(project.githubUrl);
  const safeLiveUrl = toSafeExternalUrl(project.liveUrl);
  const tags = normalizeStringList(project.tags);
  const architecture = (project.architecture ?? [])
    .map((layer) => (typeof layer === "string" ? layer.trim() : ""))
    .filter(Boolean);
  const problemParagraphs = project.problem
    .split(/\r?\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  const currentIndex = orderedProjects.findIndex(
    (item) => item.slug === project.slug
  );
  const automaticPrevious =
    orderedProjects.length > 1 && currentIndex >= 0
      ? orderedProjects[
          (currentIndex - 1 + orderedProjects.length) % orderedProjects.length
        ]
      : null;
  const automaticNext =
    orderedProjects.length > 1 && currentIndex >= 0
      ? orderedProjects[(currentIndex + 1) % orderedProjects.length]
      : null;
  const previousProject = project.showPreviousProject
    ? orderedProjects.find((item) => item.slug === project.previousProjectSlug && item.slug !== project.slug) ?? automaticPrevious
    : null;
  const nextProject = project.showNextProject
    ? orderedProjects.find((item) => item.slug === project.nextProjectSlug && item.slug !== project.slug) ?? automaticNext
    : null;
  const safeThumbnailImage = toSafeResourceUrl(project.thumbnailUrl);
  const safeArchitectureImage = toSafeResourceUrl(project.architectureImageUrl);
  const gallery = project.gallery
    .map((item) => ({ ...item, safeUrl: toSafeResourceUrl(item.imageUrl) }))
    .filter((item) => item.safeUrl);
  const documents = project.documents
    .map((item) => ({ ...item, safeUrl: toSafeResourceUrl(item.url) }))
    .filter((item) => item.safeUrl);

  return (
    <div className="case-study-theme">
      <div className="case-study-shell">
        <nav aria-label="Breadcrumb" className="case-study-breadcrumb">
          <Link href="/projects" className="case-study-back-link">
            <ArrowLeft aria-hidden="true" />
            <span>Back to All Projects</span>
          </Link>
          <span className="case-study-breadcrumb-label">
            <span aria-hidden="true" className="case-study-status-dot" />
            {project.category}
          </span>
        </nav>

        <ScrollReveal direction="down" duration={650}>
        <header className="case-study-hero">
          <div className="case-study-hero-copy">
            <div className="case-study-eyebrow">
              <span>CASE STUDY</span>
              <span aria-hidden="true">/</span>
              <span>{project.year}</span>
              {project.featured && (
                <span className="case-study-featured">
                  <Sparkles aria-hidden="true" />
                  Featured
                </span>
              )}
            </div>

            <h1>{project.title}</h1>
            {project.teaserSubtitle && (
              <p className="case-study-subtitle">{project.teaserSubtitle}</p>
            )}
            <p className="case-study-summary">{project.summary}</p>

            {tags.length > 0 && (
              <div
                className="case-study-tag-row"
                role="group"
                aria-label="Project tags"
              >
                <span className="case-study-tag-label">Tags:</span>
                {tags.map((tag, index) => (
                  <span
                    key={`${project.id}-tag-${index}`}
                    className="case-study-tag"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {(safeLiveUrl || safeGithubUrl) && (
              <div className="case-study-actions">
                {safeLiveUrl && (
                  <a
                    href={safeLiveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="case-study-button case-study-button-primary"
                  >
                    <span aria-hidden="true" className="case-study-play-icon" />
                    Live Demo
                    <ArrowUpRight aria-hidden="true" />
                  </a>
                )}
                {safeGithubUrl && (
                  <a
                    href={safeGithubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="case-study-button"
                  >
                    <GitHubIcon aria-hidden="true" />
                    GitHub Repository
                    <ArrowUpRight aria-hidden="true" />
                  </a>
                )}
              </div>
            )}
          </div>

          <figure className="case-study-visual">
            <div className="case-study-window-bar">
              <div className="case-study-window-dots" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
              <span>PROJECT OVERVIEW</span>
              <span className="case-study-window-status">PREVIEW</span>
            </div>
            <div className="case-study-graph">
              {safeThumbnailImage ? (
                <Image
                  src={safeThumbnailImage}
                  alt={`${project.title} project cover`}
                  width={1120}
                  height={620}
                  unoptimized
                  className="case-study-project-cover"
                />
              ) : (
                <svg
                  viewBox="0 0 560 310"
                  role="img"
                  aria-label="Abstract illustration of connected system components"
                >
                <defs>
                  <linearGradient id="case-study-edge" x1="0" x2="1">
                    <stop offset="0" stopColor="#50e5e0" stopOpacity=".8" />
                    <stop offset="1" stopColor="#f4a987" stopOpacity=".75" />
                  </linearGradient>
                  <filter id="case-study-glow">
                    <feGaussianBlur stdDeviation="4" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>
                <g className="case-study-graph-edges">
                  <path d="M75 68 206 48M75 68 206 125M75 68 206 205M75 68 206 267" />
                  <path d="M75 155 206 48M75 155 206 125M75 155 206 205M75 155 206 267" />
                  <path d="M75 248 206 48M75 248 206 125M75 248 206 205M75 248 206 267" />
                  <path d="M206 48 350 82M206 48 350 157M206 125 350 82M206 125 350 157M206 205 350 157M206 205 350 230M206 267 350 157M206 267 350 230" />
                  <path d="M350 82 485 104M350 157 485 104M350 157 485 205M350 230 485 205" />
                </g>
                <g className="case-study-graph-nodes">
                  <circle cx="75" cy="68" r="13" />
                  <circle cx="75" cy="155" r="13" />
                  <circle cx="75" cy="248" r="13" />
                  <circle cx="206" cy="48" r="11" />
                  <circle cx="206" cy="125" r="11" />
                  <circle cx="206" cy="205" r="11" />
                  <circle cx="206" cy="267" r="11" />
                  <circle cx="350" cy="82" r="13" />
                  <circle cx="350" cy="157" r="13" />
                  <circle cx="350" cy="230" r="13" />
                  <circle cx="485" cy="104" r="15" />
                  <circle cx="485" cy="205" r="15" />
                </g>
                <g className="case-study-graph-labels">
                  <text x="54" y="294">INPUT</text>
                  <text x="183" y="294">PROCESS</text>
                  <text x="333" y="294">MODEL</text>
                  <text x="461" y="294">OUTPUT</text>
                </g>
                </svg>
              )}
            </div>
            <figcaption className="case-study-visual-caption">
              <span>
                <Workflow aria-hidden="true" />
                {safeThumbnailImage ? "Project cover image" : "Illustrative project graphic"}
              </span>
              <span>{architecture.length} documented stages</span>
            </figcaption>
          </figure>

          <div className="case-study-hero-meta">
            <span>
              <Code2 aria-hidden="true" />
              {project.role}
            </span>
            <span>
              <Cpu aria-hidden="true" />
              {project.category}
            </span>
            <span>
              <Gauge aria-hidden="true" />
              {project.year}
            </span>
            {project.duration && <span><Clock3 aria-hidden="true" />{project.duration}</span>}
            {project.collaborationLab && <span><Layers3 aria-hidden="true" />{project.collaborationLab}</span>}
          </div>
        </header>
        </ScrollReveal>

        <section
          aria-labelledby="case-study-summary-heading"
          className="case-study-section"
        >
          <div className="case-study-section-heading">
            <p className="case-study-section-kicker">PROJECT STATUS &amp; DETAILS</p>
            <h2 id="case-study-summary-heading">01. Project Summary</h2>
          </div>

          <div className="case-study-metrics">
            {project.statistics.length > 0 ? project.statistics.map((stat) => (
              <article className="case-study-metric-card" key={stat.id}>
                <p className="case-study-metric-label"><Gauge aria-hidden="true" />Project metric</p>
                <p className="case-study-metric-value">{stat.value}</p>
                <p className="case-study-metric-caption">{stat.label}</p>
              </article>
            )) : (
              <>
            <article className="case-study-metric-card case-study-metric-primary">
              <p className="case-study-metric-label">
                <Gauge aria-hidden="true" />
                Project status
              </p>
              <p className="case-study-metric-value">{project.metric}</p>
            </article>
            <article className="case-study-metric-card">
              <p className="case-study-metric-label">
                <Layers3 aria-hidden="true" />
                Project details
              </p>
              <p className="case-study-metric-number">{architecture.length}</p>
              <p className="case-study-metric-caption">Items listed in the CV</p>
            </article>
            <article className="case-study-metric-card">
              <p className="case-study-metric-label">
                <Code2 aria-hidden="true" />
                Technologies
              </p>
              <p className="case-study-metric-number">{tags.length}</p>
              <p className="case-study-metric-caption">Tools in the project stack</p>
            </article>
              </>
            )}
          </div>
        </section>

        <section
          aria-labelledby="case-study-architecture-heading"
          className="case-study-section"
        >
          <div className="case-study-section-heading">
            <p className="case-study-section-kicker">PROJECT INFORMATION</p>
            <h2 id="case-study-architecture-heading">02. Project Details</h2>
          </div>

          {safeArchitectureImage && (
            <figure className="case-study-architecture-figure">
              <Image
                src={safeArchitectureImage}
                alt={project.architectureAlt || project.architectureCaption || `${project.title} architecture`}
                width={1200}
                height={700}
                unoptimized
              />
              {project.architectureCaption && <figcaption>{project.architectureCaption}</figcaption>}
            </figure>
          )}

          {architecture.length > 0 ? (
            <ol className="case-study-workflow">
              {architecture.map((layer, index) => (
                <li
                  key={`${project.id}-architecture-${index}`}
                  className="case-study-workflow-step"
                >
                  <div className="case-study-step-marker">
                    <span>DETAIL</span>
                    <strong>{String(index + 1).padStart(2, "0")}</strong>
                  </div>
                  <h3>Project detail {String(index + 1).padStart(2, "0")}</h3>
                  <p>{layer}</p>
                  <Check aria-hidden="true" className="case-study-step-check" />
                </li>
              ))}
            </ol>
          ) : (
            <p className="case-study-empty-state">
              Architecture details for this project are not available yet.
            </p>
          )}
          {project.components.length > 0 && (
            <div className="case-study-extra-list">
              <h3>Core components</h3>
              <ul>{project.components.map((component, index) => <li key={`${project.id}-component-${index}`}>{component}</li>)}</ul>
            </div>
          )}
          {project.highlights.length > 0 && (
            <div className="case-study-extra-list">
              <h3>Technical highlights</h3>
              <ul>{project.highlights.map((highlight, index) => <li key={`${project.id}-highlight-${index}`}>{highlight}</li>)}</ul>
            </div>
          )}
        </section>

        <section
          aria-labelledby="case-study-challenges-heading"
          className="case-study-section"
        >
          <div className="case-study-section-heading">
            <p className="case-study-section-kicker">PROJECT SCOPE</p>
            <h2 id="case-study-challenges-heading">03. Context &amp; Contribution</h2>
          </div>

          <div className="case-study-challenge-grid">
            {project.challenges.length > 0 ? project.challenges.map((challenge, index) => (
              <article className="case-study-challenge-card" key={challenge.id}>
                <span className="case-study-card-index">{String(index + 1).padStart(2, "0")} / CHALLENGE</span>
                <h3>{challenge.title}</h3>
                <p className="case-study-card-copy">{challenge.solution}</p>
              </article>
            )) : (
              <>
            <article className="case-study-challenge-card">
              <span className="case-study-card-index">01 / PROJECT CONTEXT</span>
              <h3>Project overview</h3>
              <div className="case-study-card-copy">
                {problemParagraphs.map((paragraph, index) => (
                  <p key={`${project.id}-problem-${index}`}>{paragraph}</p>
                ))}
              </div>
            </article>
            <article className="case-study-challenge-card case-study-solution-card">
              <span className="case-study-card-index">02 / CONTRIBUTION</span>
              <h3>Solution &amp; contribution</h3>
              <p className="case-study-card-copy">{project.solution || project.summary}</p>
              <div className="case-study-solution-note">
                <Check aria-hidden="true" />
                <span>{project.metric}</span>
              </div>
            </article>
              </>
            )}
          </div>
        </section>

        <section
          aria-labelledby="case-study-tooling-heading"
          className="case-study-section"
        >
          <div className="case-study-section-heading">
            <p className="case-study-section-kicker">IMPLEMENTATION PROFILE</p>
            <h2 id="case-study-tooling-heading">04. Stack &amp; Contribution</h2>
          </div>

          <div className="case-study-tooling-panel">
            <div className="case-study-tooling-copy">
              <h3>Tools &amp; technologies</h3>
              <p>The core stack used to design and build this project.</p>
              {tags.length > 0 ? (
                <ul className="case-study-stack-list">
                  {tags.map((tag, index) => (
                    <li key={`${project.id}-stack-${index}`}>{tag}</li>
                  ))}
                </ul>
              ) : (
                <p className="case-study-muted">No technology tags have been added.</p>
              )}
            </div>
            <dl className="case-study-project-facts">
              <div>
                <dt>Role</dt>
                <dd>{project.role}</dd>
              </div>
              <div>
                <dt>Domain</dt>
                <dd>{project.category}</dd>
              </div>
              <div>
                <dt>Year</dt>
                <dd>{project.year}</dd>
              </div>
              {project.duration && <div><dt>Duration</dt><dd>{project.duration}</dd></div>}
              {project.collaborationLab && <div><dt>Collaboration</dt><dd>{project.collaborationLab}</dd></div>}
            </dl>
          </div>
        </section>

        {gallery.length > 0 && (
          <section aria-labelledby="case-study-gallery-heading" className="case-study-section">
            <div className="case-study-section-heading">
              <p className="case-study-section-kicker">PROJECT WALKTHROUGH</p>
              <h2 id="case-study-gallery-heading">05. Gallery</h2>
            </div>
            <div className="case-study-gallery">
              {gallery.map((item) => (
                <figure className="case-study-gallery-item" key={item.id}>
                  <Image src={item.safeUrl!} alt={item.alt || item.caption || project.title} width={760} height={500} unoptimized />
                  {item.caption && <figcaption>{item.caption}</figcaption>}
                </figure>
              ))}
            </div>
          </section>
        )}

        {documents.length > 0 && (
          <section aria-labelledby="case-study-documents-heading" className="case-study-section">
            <div className="case-study-section-heading">
              <p className="case-study-section-kicker">SUPPORTING MATERIAL</p>
              <h2 id="case-study-documents-heading">Project resources</h2>
            </div>
            <div className="case-study-documents">
              {documents.map((document) => (
                <a className="case-study-document" href={document.safeUrl!} key={document.id} target={document.safeUrl!.startsWith("http") ? "_blank" : undefined} rel={document.safeUrl!.startsWith("http") ? "noopener noreferrer" : undefined}>
                  <FileText aria-hidden="true" />
                  <span><strong>{document.name}</strong><small>{document.format}</small></span>
                  <ArrowUpRight aria-hidden="true" />
                </a>
              ))}
            </div>
          </section>
        )}

        {(previousProject || nextProject) && (
          <section
            aria-labelledby="case-study-explore-heading"
            className="case-study-section case-study-explore-section"
          >
            <div className="case-study-section-heading">
              <p className="case-study-section-kicker">NEXT &amp; PREVIOUS PROJECT NAVIGATION</p>
              <h2 id="case-study-explore-heading">06. Explore More</h2>
            </div>

            <nav aria-label="Explore other projects" className="case-study-related">
              {previousProject && (
                <Link
                  href={`/projects/${encodeURIComponent(previousProject.slug)}`}
                  className="case-study-related-card"
                >
                  <span className="case-study-related-art" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </span>
                  <span className="case-study-related-copy">
                    <span className="case-study-related-direction">PREVIOUS PROJECT</span>
                    <strong>{previousProject.title}</strong>
                    <span className="case-study-related-action">
                      <ArrowLeft aria-hidden="true" />
                      Previous
                    </span>
                  </span>
                </Link>
              )}
              {nextProject && (
                <Link
                  href={`/projects/${encodeURIComponent(nextProject.slug)}`}
                  className="case-study-related-card"
                >
                  <span className="case-study-related-copy">
                    <span className="case-study-related-direction">NEXT PROJECT</span>
                    <strong>{nextProject.title}</strong>
                    <span className="case-study-related-action">
                      Next
                      <ArrowRight aria-hidden="true" />
                    </span>
                  </span>
                  <span className="case-study-related-art" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </span>
                </Link>
              )}
            </nav>
          </section>
        )}
      </div>
    </div>
  );
}

function CaseStudyFallback() {
  return (
    <div className="case-study-theme">
      <div
        role="status"
        aria-busy="true"
        aria-label="Loading project case study"
        className="case-study-shell case-study-loading"
      >
        <span className="sr-only">Loading case study...</span>
        <div className="case-study-loading-hero" />
        <div className="case-study-loading-metrics">
          <div />
          <div />
          <div />
        </div>
        <div className="case-study-loading-section" />
      </div>
    </div>
  );
}

export default function ProjectCaseStudyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<CaseStudyFallback />}>
      <ProjectCaseStudyContent params={params} />
    </Suspense>
  );
}