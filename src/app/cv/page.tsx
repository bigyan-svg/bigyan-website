import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  BriefcaseBusiness,
  Code2,
  Download,
  GraduationCap,
  Languages,
  MapPin,
  Mail,
  Phone,
  Wrench,
} from "lucide-react";
import {
  CV_FILE_PATH,
  LANGUAGES,
} from "@/lib/profile";
import { getCmsContent } from "@/lib/cms-content";
import ScrollReveal from "@/components/ui/ScrollReveal";
import "./cv.css";

export const metadata: Metadata = {
  title: "CV | Bigyan Sanjyal",
  description:
    "Computer Engineering student at NCIT seeking an internship. View Bigyan Sanjyal's education, technical skills, projects, and training.",
  alternates: { canonical: "/cv" },
  openGraph: {
    title: "CV | Bigyan Sanjyal",
    description:
      "Education, technical skills, projects, and training for Bigyan Sanjyal, a Computer Engineering student seeking an internship.",
    url: "/cv",
    type: "profile",
  },
};

function toSafeExternalUrl(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.href;
  } catch {
    return null;
  }
}

async function CvPageContent() {
  const content = await getCmsContent();
  const cvUrl = content.cv.currentUrl?.startsWith("http")
    || content.cv.currentUrl?.startsWith("/")
    ? content.cv.currentUrl
    : CV_FILE_PATH;
  const safeWebsiteUrl = toSafeExternalUrl(content.profile.website);
  const safeLinkedInUrl = toSafeExternalUrl(content.profile.linkedin);
  const safeGithubUrl = toSafeExternalUrl(content.profile.github);
  const training = content.experience.filter((item) => item.displayOnSite && (
    item.type.toLowerCase().includes("training") ||
    item.type.toLowerCase().includes("workshop")
  ));

  return (
    <div className="cv-theme">
      <div className="cv-shell">
        <nav aria-label="Breadcrumb" className="cv-breadcrumb">
          <Link href="/" className="cv-back-link">
            <ArrowLeft aria-hidden="true" />
            Back to Home
          </Link>
        </nav>

        <ScrollReveal direction="down" duration={650}>
        <header className="cv-header">
          <div className="cv-header-copy">
            <p className="cv-eyebrow">CURRICULUM VITAE</p>
            <h1>{content.profile.name}</h1>
            <p className="cv-title">{content.profile.title} · Internship Candidate</p>
            <p className="cv-summary">{content.profile.summary}</p>
          </div>
          <a
            href={cvUrl}
            download
            className="cv-download-button"
          >
            <Download aria-hidden="true" />
            Download CV (.docx)
          </a>
        </header>
        </ScrollReveal>

        <section aria-label="Contact details" className="cv-contact-grid">
          <a href={`mailto:${content.profile.email}`} className="cv-contact-item">
            <Mail aria-hidden="true" />
            <span>{content.profile.email}</span>
          </a>
          <a href={`tel:${content.profile.phone.replace(/\s+/g, "")}`} className="cv-contact-item">
            <Phone aria-hidden="true" />
            <span>{content.profile.phone}</span>
          </a>
          <span className="cv-contact-item">
            <MapPin aria-hidden="true" />
            <span>{content.profile.address}</span>
          </span>
          {safeWebsiteUrl && (
            <a
              href={safeWebsiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="cv-contact-item"
            >
              <ArrowUpRight aria-hidden="true" />
              <span>{new URL(safeWebsiteUrl).hostname.replace(/^www\./, "")}</span>
            </a>
          )}
          {safeLinkedInUrl && (
            <a
              href={safeLinkedInUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="cv-contact-item"
            >
              <ArrowUpRight aria-hidden="true" />
              <span>LinkedIn · {safeLinkedInUrl.replace(/^https?:\/\/(?:www\.)?linkedin\.com\//i, "").replace(/\/$/, "")}</span>
            </a>
          )}
          {safeGithubUrl && (
            <a
              href={safeGithubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="cv-contact-item"
            >
              <ArrowUpRight aria-hidden="true" />
              <span>GitHub · {safeGithubUrl.replace(/^https?:\/\/(?:www\.)?github\.com\//i, "").replace(/\/$/, "")}</span>
            </a>
          )}
        </section>

        <div className="cv-content-grid">
          <ScrollReveal className="cv-main-column">
            <section aria-labelledby="cv-education-heading" className="cv-section">
              <div className="cv-section-heading">
                <GraduationCap aria-hidden="true" />
                <h2 id="cv-education-heading">Education</h2>
              </div>
              <div className="cv-entry-list">
                {content.education.filter((item) => item.visible).map((item) => (
                  <article className="cv-entry" key={item.id}>
                    <div className="cv-entry-heading">
                      <h3>{item.degree}</h3>
                      {item.status && (
                        <span className="cv-status">{item.status}</span>
                      )}
                    </div>
                    <p className="cv-entry-organization">{item.institution}</p>
                    {item.affiliation && (
                      <p className="cv-entry-detail">{item.affiliation}</p>
                    )}
                    {item.location && (
                      <p className="cv-entry-detail">{item.location}</p>
                    )}
                    <p className="cv-entry-period">{item.period}</p>
                    <p className="cv-entry-summary">{item.summary}</p>
                    {item.gpa && <p className="cv-entry-detail">GPA: {item.gpa}</p>}
                    {item.capstoneTitle && <p className="cv-entry-detail">Capstone: {item.capstoneTitle}</p>}
                  </article>
                ))}
              </div>
            </section>

            <section aria-labelledby="cv-projects-heading" className="cv-section">
              <div className="cv-section-heading">
                <Code2 aria-hidden="true" />
                <h2 id="cv-projects-heading">Projects</h2>
              </div>
              <div className="cv-entry-list">
                {content.projects.filter((project) => project.published).map((project) => (
                  <article className="cv-entry" key={project.id}>
                    <div className="cv-entry-heading">
                      <h3>{project.title}</h3>
                      <span className="cv-status">{project.year}</span>
                    </div>
                    <p className="cv-entry-organization">{project.role}</p>
                    <p className="cv-entry-summary">{project.summary}</p>
                    <ul className="cv-detail-list">
                      {project.architecture.map((detail) => (
                        <li key={detail}>{detail}</li>
                      ))}
                    </ul>
                    <div className="cv-project-links">
                      {project.liveUrl && (
                        <a href={project.liveUrl} target="_blank" rel="noopener noreferrer">
                          Live website <ArrowUpRight aria-hidden="true" />
                        </a>
                      )}
                      {project.githubUrl && (
                        <a href={project.githubUrl} target="_blank" rel="noopener noreferrer">
                          GitHub repository <ArrowUpRight aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section aria-labelledby="cv-training-heading" className="cv-section">
              <div className="cv-section-heading">
                <BookOpen aria-hidden="true" />
                <h2 id="cv-training-heading">Training &amp; Workshops</h2>
              </div>
              <div className="cv-entry-list">
                {training.map((item) => (
                  <article className="cv-entry" key={item.id}>
                    <h3>{item.role}</h3>
                    <p className="cv-entry-organization">{item.organization}</p>
                    <p className="cv-entry-summary">{item.summary}</p>
                  </article>
                ))}
              </div>
            </section>
          </ScrollReveal>

          <ScrollReveal as="aside" className="cv-side-column">
            <section aria-labelledby="cv-skills-heading" className="cv-section">
              <div className="cv-section-heading">
                <Wrench aria-hidden="true" />
                <h2 id="cv-skills-heading">Technical Skills</h2>
              </div>
              <div className="cv-skill-list">
                {content.skills.map((group) => (
                  <article className="cv-skill-group" key={group.title}>
                    <h3>{group.title}</h3>
                    <p>{group.skills.join(", ")}</p>
                  </article>
                ))}
              </div>
            </section>

            <section aria-labelledby="cv-languages-heading" className="cv-section">
              <div className="cv-section-heading">
                <Languages aria-hidden="true" />
                <h2 id="cv-languages-heading">Languages</h2>
              </div>
              <ul className="cv-language-list">
                {LANGUAGES.map((language) => (
                  <li key={language.name}>
                    <span>{language.name}</span>
                    <strong>{language.proficiency}</strong>
                  </li>
                ))}
              </ul>
            </section>

            <section className="cv-reference-card">
              <BriefcaseBusiness aria-hidden="true" />
              <h2>References</h2>
              <p>Available upon request.</p>
            </section>
          </ScrollReveal>
        </div>

        <footer className="cv-footer">
          <p>Seeking a Computer Engineering internship.</p>
          <a href={cvUrl} download>
            Download the original CV <Download aria-hidden="true" />
          </a>
        </footer>
      </div>
    </div>
  );
}

export default function CvPage() {
  return (
    <Suspense fallback={<div className="min-h-96 animate-pulse rounded-3xl bg-slate-100" />}>
      <CvPageContent />
    </Suspense>
  );
}
