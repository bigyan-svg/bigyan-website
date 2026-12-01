import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Code2,
  Database,
  FileText,
  Layers,
  Wrench,
  LaptopMinimal,
} from "lucide-react";
import { getCmsContent } from "@/lib/cms-content";
import ScrollReveal from "@/components/ui/ScrollReveal";
import {
  getSkillBrandIcon,
  getSkillIconBadgeColor,
} from "@/lib/skill-brand-icons";
import "./skills.css";

export const metadata: Metadata = {
  title: "Technical Skills | Bigyan Sanjyal",
  description:
    "Technical skills and development tools in Bigyan Sanjyal's portfolio.",
  alternates: { canonical: "/skills" },
  openGraph: {
    title: "Technical Skills | Bigyan Sanjyal",
    description:
      "Programming, web development, backend, data, tools, and development practices in Bigyan Sanjyal's portfolio.",
    url: "/skills",
    type: "website",
  },
};

const DOMAIN_ICONS = [Code2, LaptopMinimal, Database, Wrench, Layers] as const;

async function SkillsPageContent() {
  const { skills: skillGroups, skillStudio } = await getCmsContent();
  const skillCount = skillGroups.reduce(
    (total, group) => total + group.skills.length,
    0
  );
  const ratedAxes = skillStudio.radar.filter((axis) => axis.value !== null);
  const publicResources = skillStudio.resources.filter((resource) => resource.url);
  const skillMetrics = [
    { id: "skills-listed", value: String(skillCount), label: "Skills listed", detail: "Current portfolio skill items." },
    { id: "skill-categories", value: String(skillGroups.length), label: "Categories", detail: "Current skill groups." },
    { id: "rated-domains", value: String(ratedAxes.length), label: "Rated domains", detail: "Domains with a self-reported rating." },
    { id: "skill-resources", value: String(publicResources.length), label: "Resources", detail: "Published supporting files." },
    ...skillStudio.metrics,
  ];
  const radarPoints = ratedAxes.map((axis, index) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / ratedAxes.length;
    const distance = 76 * ((axis.value ?? 0) / 100);
    return `${110 + distance * Math.cos(angle)},${110 + distance * Math.sin(angle)}`;
  }).join(" ");

  return (
    <div className="skills-theme">
      <div className="skills-shell">
        <nav aria-label="Breadcrumb" className="skills-breadcrumb">
          <Link href="/" className="skills-back-link">
            <ArrowLeft aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
        </nav>

        <ScrollReveal direction="down" duration={650}>
        <header className="skills-hero">
          <div className="skills-hero-copy">
            <p className="skills-hero-eyebrow">
              <span>03</span>
              <span aria-hidden="true">/</span>
              TECHNICAL SKILLS
            </p>
            <h1>Tools I use to build and learn.</h1>
            <p className="skills-hero-description">
              A categorized view of the languages, frameworks, databases,
              platforms, and development practices in my portfolio.
            </p>
            <nav aria-label="Jump to skill category" className="skills-category-nav">
              {skillGroups.map((group, index) => (
                <a
                  key={group.title}
                  href={`#${index === 0 ? "programming" : `skill-group-${index + 1}`}`}
                  className="skills-category-link"
                >
                  {group.title}
                </a>
              ))}
            </nav>
            <div className="skills-hero-summary">
              {skillMetrics.map((metric) => (
                <div key={metric.id}>
                  <strong>{metric.value}</strong>
                  <span>{metric.label}</span>
                  {metric.detail && <small>{metric.detail}</small>}
                </div>
              ))}
            </div>
          </div>
          <figure
            className="skills-hub-visual"
            role="img"
            aria-label="Programming, web development, backend and data, tools, and development practices"
          >
            <svg viewBox="0 0 420 300" aria-hidden="true">
              <g className="skills-hub-connections">
                <path d="M92 66 188 130M328 66 235 130M92 238 188 170M328 238 235 170" />
              </g>
              <g className="skills-hub-nodes">
                <rect x="16" y="34" width="132" height="56" rx="7" />
                <rect x="272" y="34" width="132" height="56" rx="7" />
                <rect x="16" y="210" width="132" height="56" rx="7" />
                <rect x="272" y="210" width="132" height="56" rx="7" />
                <rect x="151" y="111" width="118" height="68" rx="8" />
              </g>
              <g className="skills-hub-labels">
                <text x="82" y="68">PROGRAM</text>
                <text x="338" y="68">WEB</text>
                <text x="82" y="244">DATA</text>
                <text x="338" y="244">TOOLS</text>
                <text className="skills-hub-title" x="210" y="153">PRACTICE</text>
              </g>
              <g className="skills-hub-layers">
                <polygon points="210,182 283,218 210,256 137,218" />
                <polygon points="210,198 283,234 210,272 137,234" />
              </g>
            </svg>
          </figure>
        </header>
        </ScrollReveal>

        <div id="skill-domains" className="skills-domain-list">
          {skillGroups.length === 0 && (
            <p className="skills-empty-state">Technical skills have not been added yet.</p>
          )}
          {skillGroups.map((group, index) => {
            const Icon = DOMAIN_ICONS[index] ?? Layers;
            const sectionId =
              index === 0 ? "programming" : `skill-group-${index + 1}`;
            const categoryResources = group.attachments.filter((resource) => resource.url);

            return (
              <section
                key={group.title}
                id={sectionId}
                aria-labelledby={`${sectionId}-heading`}
                className="skills-domain-section"
              >
                <ScrollReveal as="header" className="skills-domain-header">
                  <div className="skills-domain-title">
                    <Icon aria-hidden="true" />
                    <div>
                      <p className="skills-domain-kicker">
                        {String(index + 1).padStart(2, "0")}{" "}
                        <span aria-hidden="true">/</span> SKILL ITEMS
                      </p>
                      <h2 id={`${sectionId}-heading`}>{group.title}</h2>
                    </div>
                  </div>
                  <div className="skills-domain-stats">
                    <div>
                      <strong>{group.skills.length}</strong>
                      <span>listed skills</span>
                    </div>
                  </div>
                </ScrollReveal>

                <ul className="skills-grid">
                  {group.skills.map((skill, skillIndex) => {
                    const item = group.items.find((candidate) => candidate.name === skill);
                    const brandIcon = getSkillBrandIcon(skill);
                    const BrandComponent =
                      brandIcon && "Component" in brandIcon
                        ? brandIcon.Component
                        : undefined;
                    return (
                      <li
                        key={`${group.id}-${item?.id ?? skillIndex}`}
                        className="skills-card"
                      >
                        <ScrollReveal className="skills-card-reveal">
                        <div className="skills-card-art">
                          {BrandComponent && brandIcon ? (
                            <BrandComponent
                              className="skills-card-logo skills-card-brand-icon"
                              style={{
                                color: `#${brandIcon.hex}`,
                                backgroundColor: getSkillIconBadgeColor(brandIcon.hex),
                              }}
                              aria-hidden="true"
                              focusable="false"
                            />
                          ) : brandIcon && "path" in brandIcon ? (
                            <svg
                              className="skills-card-logo skills-card-brand-icon"
                              viewBox="0 0 24 24"
                              fill="currentColor"
                              style={{
                                color: `#${brandIcon.hex}`,
                                backgroundColor: getSkillIconBadgeColor(brandIcon.hex),
                              }}
                              aria-hidden="true"
                              focusable="false"
                            >
                              <path d={brandIcon.path} />
                            </svg>
                          ) : item?.logoUrl ? (
                            <Image src={item.logoUrl} alt="" width={100} height={72} unoptimized className="skills-card-logo" />
                          ) : (
                            <span className="skills-card-wordmark">{skill.split(/\s+/)[0]}</span>
                          )}
                          <span className="skills-tier skill-tier-proficient">{item?.level || "Listed"}</span>
                          <span className="skills-card-art-line" aria-hidden="true" />
                        </div>
                        <div className="skills-card-content">
                          <h3>{skill}</h3>
                          {item?.description && <p>{item.description}</p>}
                        </div>
                        </ScrollReveal>
                      </li>
                    );
                  })}
                </ul>
                {categoryResources.length > 0 && (
                  <div className="skills-category-resources">
                    {categoryResources.map((resource) => (
                      <a href={resource.url} key={resource.id} target={resource.url.startsWith("http") ? "_blank" : undefined} rel={resource.url.startsWith("http") ? "noopener noreferrer" : undefined}>
                        <FileText aria-hidden="true" /><span><strong>{resource.title}</strong><small>{resource.format}</small></span><ArrowUpRight aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
        {ratedAxes.length >= 3 && (
          <section className="skills-radar-section" aria-labelledby="skills-radar-heading">
            <div className="skills-section-heading">
              <p className="skills-domain-kicker">SELF-REPORTED SKILL RATINGS</p>
              <h2 id="skills-radar-heading">Skill domain map</h2>
              <p>Ratings are maintained in the Skills Manager.</p>
            </div>
            <div className="skills-radar-panel">
              <svg viewBox="0 0 220 220" role="img" aria-label="Radar chart showing skill domain ratings">
                {[0.25, 0.5, 0.75, 1].map((scale) => (
                  <polygon key={scale} points={ratedAxes.map((_, index) => {
                    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / ratedAxes.length;
                    return `${110 + 76 * scale * Math.cos(angle)},${110 + 76 * scale * Math.sin(angle)}`;
                  }).join(" ")} className="skills-radar-ring" />
                ))}
                {ratedAxes.map((axis, index) => {
                  const angle = -Math.PI / 2 + (index * 2 * Math.PI) / ratedAxes.length;
                  return <line key={axis.id} x1="110" y1="110" x2={110 + 76 * Math.cos(angle)} y2={110 + 76 * Math.sin(angle)} className="skills-radar-spoke" />;
                })}
                <polygon points={radarPoints} className="skills-radar-area" />
              </svg>
              <ul>{ratedAxes.map((axis) => <li key={axis.id}><span>{axis.label}</span><strong>{axis.value}%</strong></li>)}</ul>
            </div>
          </section>
        )}

        {publicResources.length > 0 && (
          <section className="skills-resources-section" aria-labelledby="skills-resources-heading">
            <div className="skills-section-heading">
              <p className="skills-domain-kicker">SUPPORTING MATERIAL</p>
              <h2 id="skills-resources-heading">Credentials &amp; resources</h2>
            </div>
            <div className="skills-resource-grid">
              {publicResources.map((resource) => (
                <a className="skills-resource-card" href={resource.url} key={resource.id} target={resource.url.startsWith("http") ? "_blank" : undefined} rel={resource.url.startsWith("http") ? "noopener noreferrer" : undefined}>
                  <FileText aria-hidden="true" /><span><strong>{resource.title}</strong><small>{resource.format}</small></span><ArrowUpRight aria-hidden="true" />
                </a>
              ))}
            </div>
          </section>
        )}

        <section className="skills-project-cta">
          <div>
            <p className="skills-domain-kicker">PUTTING SKILLS TO WORK</p>
            <h2>Explore my projects</h2>
            <p>
              See the personal website and collaborative academic project
              described in my CV.
            </p>
          </div>
          <Link href="/projects" className="skills-project-link">
            <span>Explore Projects</span>
            <ArrowRight aria-hidden="true" />
          </Link>
        </section>
      </div>
    </div>
  );
}

export default function SkillsPage() {
  return (
    <Suspense fallback={<div className="min-h-96 animate-pulse rounded-3xl bg-slate-100" />}>
      <SkillsPageContent />
    </Suspense>
  );
}
