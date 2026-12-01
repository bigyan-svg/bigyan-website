import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Briefcase,
  Calendar,
  CheckCircle2,
  Code2,
  GraduationCap,
  MapPin,
  ExternalLink,
} from "lucide-react";
import { getCmsContent } from "@/lib/cms-content";
import ScrollReveal from "@/components/ui/ScrollReveal";
import "./experience.css";

export const metadata: Metadata = {
  title: "Projects & Training | Bigyan Sanjyal",
  description:
    "Personal and academic project work, training, and workshops listed in Bigyan Sanjyal's Computer Engineering internship CV.",
  alternates: { canonical: "/experience" },
  openGraph: {
    title: "Projects & Training | Bigyan Sanjyal",
    description:
      "Project and workshop experience listed in Bigyan Sanjyal's CV.",
    url: "/experience",
    type: "website",
  },
};

async function ExperiencePageContent() {
  const content = await getCmsContent();
  const activities = content.experience.filter((item) => item.displayOnSite);
  const trainingCount = activities.filter((item) =>
    item.type.toLowerCase().includes("training") ||
    item.type.toLowerCase().includes("workshop")
  ).length;
  const projectCount = content.projects.filter((project) => project.published).length;
  const currentCount = activities.filter((item) => item.current).length;
  const customMetrics = content.experienceStudio.metrics.filter((metric) => metric.value && metric.label);
  const resources = content.experienceStudio.resources.filter((resource) => resource.title && resource.url);

  return (
    <div className="experience-theme">
      <div className="experience-shell">
        <nav aria-label="Breadcrumb" className="experience-breadcrumb">
          <Link href="/" className="experience-back-link">
            <ArrowLeft aria-hidden="true" />
            Back to Home
          </Link>
        </nav>

        <ScrollReveal direction="down" duration={650}>
        <section className="experience-hero">
          <div className="experience-hero-copy">
            <p className="experience-eyebrow">
              <span aria-hidden="true">04</span>
              PROJECTS &amp; TRAINING
            </p>
            <h1>
              Learning by building.
              <br />
              <span>Growing through practice.</span>
            </h1>
            <p className="experience-hero-description">
              Personal and collaborative academic projects, alongside
              completed training and workshops.
            </p>
            <div className="experience-current-note">
              <span className="experience-status-dot" aria-hidden="true" />
              {content.hero.availability}
            </div>
          </div>

          <div className="experience-orbit" aria-hidden="true">
            <div className="experience-orbit-ring experience-orbit-ring-outer" />
            <div className="experience-orbit-ring experience-orbit-ring-inner" />
            <div className="experience-orbit-line experience-orbit-line-one" />
            <div className="experience-orbit-line experience-orbit-line-two" />
            <span className="experience-orbit-center">PROJECT<br />HUB</span>
            <span className="experience-orbit-label experience-orbit-label-work">WEB</span>
            <span className="experience-orbit-label experience-orbit-label-research">LEARNING</span>
            <span className="experience-orbit-label experience-orbit-label-systems">TEAMWORK</span>
            <span className="experience-orbit-label experience-orbit-label-impact">PRACTICE</span>
            <span className="experience-orbit-dot experience-orbit-dot-one" />
            <span className="experience-orbit-dot experience-orbit-dot-two" />
            <span className="experience-orbit-dot experience-orbit-dot-three" />
          </div>
        </section>
        </ScrollReveal>

        <section className="experience-stat-grid" aria-label="Project and training summary">
          <article className="experience-stat-card">
            <span className="experience-stat-icon"><Code2 /></span>
            <div><strong>{projectCount}</strong><span>Projects</span></div>
          </article>
          <article className="experience-stat-card">
            <span className="experience-stat-icon"><BookOpen /></span>
            <div><strong>{trainingCount}</strong><span>Workshops &amp; training</span></div>
          </article>
          <article className="experience-stat-card">
            <span className="experience-stat-icon"><Briefcase /></span>
            <div><strong>{currentCount}</strong><span>Current roles</span></div>
          </article>
          <article className="experience-stat-card">
            <span className="experience-stat-icon"><GraduationCap /></span>
            <div><strong>{activities.length}</strong><span>Experience entries</span></div>
          </article>
        </section>

        {customMetrics.length > 0 && (
          <section className="experience-highlight-grid" aria-label="Experience highlights">
            {customMetrics.map((metric) => (
              <article key={metric.id}>
                <strong>{metric.value}</strong>
                <span>{metric.label}</span>
                {metric.detail && <p>{metric.detail}</p>}
              </article>
            ))}
          </section>
        )}

        <section aria-label="Project and training timeline" className="experience-section">
          <div className="experience-section-heading">
            <span className="experience-section-number">01</span>
            <div>
              <p className="experience-section-kicker">HANDS-ON EXPERIENCE</p>
              <h2>Projects &amp; workshops</h2>
            </div>
          </div>

          <ol className="experience-timeline">
            {activities.length === 0 && (
              <li className="experience-empty-state">
                Project and training details have not been added yet.
              </li>
            )}
            {activities.map((activity, index) => (
              <ScrollReveal key={activity.id} as="li" direction="left" delay={Math.min(index * 90, 360)} className="experience-timeline-entry">
                <span className="experience-timeline-node" aria-hidden="true" />
                <article className="experience-role-card">
                  <div className="experience-role-card-heading">
                    <span className="experience-company-mark">
                      {activity.organizationLogoUrl ? (
                        <Image src={activity.organizationLogoUrl} alt="" width={40} height={40} unoptimized />
                      ) : <BookOpen />}
                    </span>
                    <div className="experience-role-title">
                      <div className="experience-role-title-row">
                        <h3>{activity.role}</h3>
                      </div>
                      <p>{activity.organization}</p>
                    </div>
                  </div>

                  <div className="experience-role-meta">
                    <span><Calendar aria-hidden="true" />{activity.period}</span>
                    {activity.location && <span><MapPin aria-hidden="true" />{activity.location}</span>}
                    <span className="experience-employment-type">{activity.type}</span>
                    {activity.current && <span className="experience-current-badge">Current</span>}
                  </div>

                  <p className="experience-role-summary">{activity.summary}</p>

                  {activity.stack.length > 0 && (
                    <div className="experience-stack">
                      <p>TECHNOLOGIES</p>
                      <div>
                        {activity.stack.map((technology) => (
                          <span key={`${activity.id}-${technology}`}>
                            {technology}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {activity.documents.length > 0 && (
                    <div className="experience-documents">
                      {activity.documents.filter((document) => document.title && document.url).map((document) => (
                        <a key={document.id} href={document.url} target="_blank" rel="noopener noreferrer">
                          <BookOpen aria-hidden="true" />{document.title}<ExternalLink aria-hidden="true" />
                        </a>
                      ))}
                    </div>
                  )}
                </article>

                <article className="experience-impact-card">
                  <div className="experience-impact-topline">
                    <span>DETAILS</span>
                    <CheckCircle2 aria-hidden="true" />
                  </div>
                  <ul>
                    {activity.details.map((detail) => (
                      <li key={detail}>
                        <CheckCircle2 aria-hidden="true" />
                        <span>{detail}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              </ScrollReveal>
            ))}
          </ol>
        </section>

        {resources.length > 0 && (
          <section className="experience-resource-section" aria-labelledby="experience-resources-heading">
            <div className="experience-section-heading">
              <span className="experience-section-number">02</span>
              <div>
                <p className="experience-section-kicker">CREDENTIALS &amp; REFERENCES</p>
                <h2 id="experience-resources-heading">Supporting resources</h2>
              </div>
            </div>
            <div className="experience-resource-grid">
              {resources.map((resource) => (
                <a key={resource.id} href={resource.url} target="_blank" rel="noopener noreferrer">
                  <BookOpen aria-hidden="true" />
                  <span><strong>{resource.title}</strong><small>{resource.format}</small></span>
                  <ExternalLink aria-hidden="true" />
                </a>
              ))}
            </div>
          </section>
        )}

        {content.endorsements.length > 0 && (
          <section className="experience-resource-section" aria-labelledby="experience-endorsements-heading">
            <div className="experience-section-heading">
              <span className="experience-section-number">03</span>
              <div>
                <p className="experience-section-kicker">RECOMMENDATIONS</p>
                <h2 id="experience-endorsements-heading">What people say</h2>
              </div>
            </div>
            <div className="experience-endorsement-grid">
              {content.endorsements.map((endorsement) => (
                <article key={endorsement.id}>
                  <blockquote>“{endorsement.quote}”</blockquote>
                  <div className="experience-endorsement-person">
                    {endorsement.avatarUrl ? (
                      <Image src={endorsement.avatarUrl} alt="" width={40} height={40} unoptimized />
                    ) : <span>{endorsement.name.slice(0, 1)}</span>}
                    <div><strong>{endorsement.name}</strong><small>{[endorsement.role, endorsement.organization].filter(Boolean).join(" · ")}</small></div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        <section className="experience-cta">
          <div>
            <p className="experience-section-kicker">CONTINUE EXPLORING</p>
            <h2>See my education and technical skills</h2>
            <p>Review my academic background or open the full CV.</p>
          </div>
          <div className="experience-cta-actions">
            <Link href="/education" className="experience-button experience-button-primary">
              View Education <ArrowRight aria-hidden="true" />
            </Link>
            <Link href="/cv" className="experience-button">
              View CV
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function ExperiencePage() {
  return (
    <Suspense fallback={<div className="min-h-96 animate-pulse rounded-3xl bg-slate-100" />}>
      <ExperiencePageContent />
    </Suspense>
  );
}
