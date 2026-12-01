import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Calendar,
  ExternalLink,
  FileText,
  GraduationCap,
  MapPin,
} from "lucide-react";
import { getCmsContent } from "@/lib/cms-content";
import ScrollReveal from "@/components/ui/ScrollReveal";
import "./education.css";

export const metadata: Metadata = {
  title: "Education | Bigyan Sanjyal",
  description:
    "Computer Engineering studies at NCIT and +2 Science education listed in Bigyan Sanjyal's CV.",
  alternates: { canonical: "/education" },
  openGraph: {
    title: "Education | Bigyan Sanjyal",
    description:
      "Education history for Bigyan Sanjyal, a Computer Engineering student at NCIT.",
    url: "/education",
    type: "website",
  },
};

async function EducationPageContent() {
  const content = await getCmsContent();
  const education = content.education.filter((item) => item.visible);
  const primaryEducation = education[0];
  const metrics = content.educationStudio.metrics.filter((item) => item.value && item.label);
  const research = content.educationStudio.research.filter((item) => item.visible && item.title && item.summary);
  const certifications = content.educationStudio.certifications.filter((item) => item.visible && item.title);
  const awards = content.educationStudio.awards.filter((item) => item.visible && item.title);
  const verificationAssets = content.educationStudio.verification.assets.filter((item) => item.title && item.url);

  return (
    <div className="education-theme">
      <div className="education-shell">
        <nav className="education-breadcrumb" aria-label="Breadcrumb">
          <Link href="/" className="education-back-link">
            <ArrowLeft aria-hidden="true" />
            Back to Home
          </Link>
        </nav>

        <ScrollReveal direction="down" duration={650}>
        <section className="education-hero">
          <div className="education-hero-copy">
            <p className="education-eyebrow">
              <span aria-hidden="true">05</span>
              EDUCATION
            </p>
            <h1>
              Computer Engineering.
              <br />
              <span>Learning in progress.</span>
            </h1>
            <p className="education-hero-description">
              My current undergraduate studies and completed higher secondary
              education, as listed in my CV.
            </p>
            <div className="education-primary-degree">
              <GraduationCap aria-hidden="true" />
              <span>{primaryEducation ? `${primaryEducation.status || primaryEducation.degree} · ${primaryEducation.institution}` : "Education details not added yet"}</span>
            </div>
          </div>

          <div className="education-orbit" aria-hidden="true">
            <span className="education-orbit-grid" />
            <span className="education-orbit-ring education-orbit-ring-outer" />
            <span className="education-orbit-ring education-orbit-ring-inner" />
            <span className="education-orbit-platform education-orbit-platform-back" />
            <span className="education-orbit-platform education-orbit-platform-front" />
            <span className="education-orbit-center">NCIT<br />STUDENT</span>
            <span className="education-orbit-label education-orbit-label-ai">COMPUTER</span>
            <span className="education-orbit-label education-orbit-label-systems">ENGINEERING</span>
            <span className="education-orbit-label education-orbit-label-theory">NCIT</span>
            <span className="education-orbit-label education-orbit-label-research">POKHARA UNIVERSITY</span>
            <span className="education-orbit-node education-orbit-node-one" />
            <span className="education-orbit-node education-orbit-node-two" />
          </div>
        </section>
        </ScrollReveal>

        <section className="education-stat-grid" aria-label="Education overview">
          <article className="education-stat-card">
            <span className="education-stat-icon"><GraduationCap /></span>
            <div><strong>{primaryEducation?.status || "—"}</strong><span>Current status</span></div>
          </article>
          <article className="education-stat-card">
            <span className="education-stat-icon"><Calendar /></span>
            <div><strong>{primaryEducation?.period || "—"}</strong><span>Primary study period</span></div>
          </article>
          <article className="education-stat-card">
            <span className="education-stat-icon"><MapPin /></span>
            <div><strong>{primaryEducation?.institution || "—"}</strong><span>{primaryEducation?.affiliation || "Institution"}</span></div>
          </article>
          <article className="education-stat-card">
            <span className="education-stat-icon"><Calendar /></span>
            <div><strong>{education.length}</strong><span>Education entries</span></div>
          </article>
        </section>

        {metrics.length > 0 && (
          <section className="education-highlight-grid" aria-label="Academic highlights">
            {metrics.map((metric) => (
              <article key={metric.id}>
                <strong>{metric.value}</strong>
                <span>{metric.label}</span>
                {metric.detail && <p>{metric.detail}</p>}
              </article>
            ))}
          </section>
        )}

        <section
          aria-label="Formal education history"
          className="education-section"
        >
          <div className="education-section-heading">
            <span className="education-section-number">01</span>
            <div>
              <p className="education-section-kicker">ACADEMIC JOURNEY</p>
              <h2>Education history</h2>
            </div>
          </div>

          <ol className="education-timeline">
            {education.length === 0 && (
              <li className="education-empty-state">
                Education details have not been added yet.
              </li>
            )}
            {education.map((item, index) => (
              <ScrollReveal key={item.id} as="li" direction="left" delay={Math.min(index * 90, 360)} className="education-timeline-entry">
                <span className="education-timeline-node" aria-hidden="true" />
                <span className="education-timeline-label">
                  {item.ongoing ? "Current studies" : "Education"}
                </span>
                <article className="education-degree-card">
                  <div className="education-degree-heading">
                    <span className="education-institution-mark">
                      {item.institutionLogoUrl ? (
                        <Image src={item.institutionLogoUrl} alt="" width={42} height={42} unoptimized />
                      ) : <GraduationCap aria-hidden="true" />}
                    </span>
                    <div className="education-degree-title">
                      <div className="education-degree-title-row">
                        <h3>{item.degree}</h3>
                        {item.status && (
                          <span className="education-honor-badge">
                            {item.status}
                          </span>
                        )}
                      </div>
                      <p>{item.institution}</p>
                    </div>
                  </div>
                  <div className="education-degree-meta">
                    <span><Calendar aria-hidden="true" />{item.period}</span>
                    <span>{item.field}</span>
                    {item.gpa && <span>GPA {item.gpa}</span>}
                    {item.ongoing && <span className="education-ongoing-badge">Ongoing</span>}
                  </div>
                  <p className="education-degree-summary">{item.summary}</p>
                  {item.affiliation && (
                    <p className="education-degree-summary">{item.affiliation}</p>
                  )}
                  {item.location && (
                    <p className="education-degree-summary">{item.location}</p>
                  )}
                  {(item.studyStartDate || item.studyEndDate) && (
                    <p className="education-degree-summary">
                      Study dates: {[item.studyStartDate, item.studyEndDate].filter(Boolean).join(" – ")}
                    </p>
                  )}
                  {item.highlights.length > 0 && (
                    <div className="education-detail-group">
                      <h4>Academic highlights</h4>
                      <ul>{item.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}</ul>
                    </div>
                  )}
                  {item.coursework.length > 0 && (
                    <div className="education-course-tags">
                      <h4>Relevant coursework</h4>
                      <div>{item.coursework.map((course) => <span key={course}>{course}</span>)}</div>
                    </div>
                  )}
                  {item.skillsApplied.length > 0 && (
                    <div className="education-course-tags">
                      <h4>Skills applied</h4>
                      <div>{item.skillsApplied.map((skill) => <span key={skill}>{skill}</span>)}</div>
                    </div>
                  )}
                  {item.capstoneTitle && (
                    <div className="education-capstone">
                      <h4>{item.capstoneTitle}</h4>
                      {item.capstoneSummary && <p>{item.capstoneSummary}</p>}
                    </div>
                  )}
                  {item.documents.filter((document) => document.title && document.url).length > 0 && (
                    <div className="education-document-links">
                      {item.documents.filter((document) => document.title && document.url).map((document) => (
                        <a key={document.id} href={document.url} target="_blank" rel="noopener noreferrer">
                          <FileText aria-hidden="true" />{document.title}<ExternalLink aria-hidden="true" />
                        </a>
                      ))}
                    </div>
                  )}
                </article>
              </ScrollReveal>
            ))}
          </ol>
        </section>

        {research.length > 0 && (
          <section className="education-extra-section" aria-labelledby="education-research-heading">
            <div className="education-section-heading">
              <span className="education-section-number">02</span>
              <div><p className="education-section-kicker">RESEARCH &amp; LAB WORK</p><h2 id="education-research-heading">Academic research &amp; experience</h2></div>
            </div>
            <div className="education-extra-grid">
              {research.map((item) => (
                <article className="education-extra-card" key={item.id}>
                  <div className="education-extra-card-heading">
                    <span className="education-institution-mark">{item.logoUrl ? <Image src={item.logoUrl} alt="" width={42} height={42} unoptimized /> : <GraduationCap aria-hidden="true" />}</span>
                    <div><h3>{item.title}</h3>{item.organization && <p>{item.organization}</p>}</div>
                  </div>
                  {(item.period || item.location) && <p className="education-extra-meta">{[item.period, item.location].filter(Boolean).join(" · ")}</p>}
                  <p>{item.summary}</p>
                  {item.skills.length > 0 && <div className="education-course-tags"><h4>Methods &amp; skills</h4><div>{item.skills.map((skill) => <span key={skill}>{skill}</span>)}</div></div>}
                  {item.documents.filter((document) => document.title && document.url).map((document) => <a className="education-extra-link" href={document.url} target="_blank" rel="noopener noreferrer" key={document.id}><FileText aria-hidden="true" />{document.title}<ExternalLink aria-hidden="true" /></a>)}
                </article>
              ))}
            </div>
          </section>
        )}

        {certifications.length > 0 && (
          <section className="education-extra-section" aria-labelledby="education-certifications-heading">
            <div className="education-section-heading">
              <span className="education-section-number">03</span>
              <div><p className="education-section-kicker">CERTIFICATES &amp; COURSES</p><h2 id="education-certifications-heading">Certifications &amp; specialized learning</h2></div>
            </div>
            <div className="education-extra-grid">
              {certifications.map((item) => (
                <article className="education-extra-card" key={item.id}>
                  <div className="education-extra-card-heading"><span className="education-institution-mark"><Award aria-hidden="true" /></span><div><h3>{item.title}</h3>{item.issuer && <p>{item.issuer}</p>}</div></div>
                  {item.date && <p className="education-extra-meta">{item.date}</p>}
                  {item.description && <p>{item.description}</p>}
                  {item.credentialId && <p className="education-extra-meta">Credential ID: {item.credentialId}</p>}
                  <div className="education-document-links">
                    {item.credentialUrl && <a href={item.credentialUrl} target="_blank" rel="noopener noreferrer"><ExternalLink aria-hidden="true" />Verify credential</a>}
                    {item.fileUrl && <a href={item.fileUrl} target="_blank" rel="noopener noreferrer"><FileText aria-hidden="true" />View certificate</a>}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {awards.length > 0 && (
          <section className="education-extra-section" aria-labelledby="education-awards-heading">
            <div className="education-section-heading">
              <span className="education-section-number">04</span>
              <div><p className="education-section-kicker">RECOGNITION</p><h2 id="education-awards-heading">Honors, awards &amp; grants</h2></div>
            </div>
            <div className="education-extra-grid education-award-grid">
              {awards.map((item) => (
                <article className="education-extra-card" key={item.id}>
                  <div className="education-extra-card-heading"><span className="education-institution-mark"><Award aria-hidden="true" /></span><div><h3>{item.title}</h3>{item.issuer && <p>{item.issuer}</p>}</div></div>
                  {item.date && <p className="education-extra-meta">{item.date}</p>}
                  {item.description && <p>{item.description}</p>}
                  {item.documentUrl && <a className="education-extra-link" href={item.documentUrl} target="_blank" rel="noopener noreferrer"><FileText aria-hidden="true" />Supporting document<ExternalLink aria-hidden="true" /></a>}
                </article>
              ))}
            </div>
          </section>
        )}

        {(content.educationStudio.performance.focusAreas.length > 0 || content.educationStudio.performance.grades.length > 0) && (
          <section className="education-extra-section" aria-labelledby="education-performance-heading">
            <div className="education-section-heading">
              <span className="education-section-number">05</span>
              <div><p className="education-section-kicker">ACADEMIC DATA</p><h2 id="education-performance-heading">Academic performance</h2></div>
            </div>
            <div className="education-public-performance">
              {content.educationStudio.performance.focusAreas.length > 0 && (
                <div><h3>Focus-area weights</h3>{content.educationStudio.performance.focusAreas.map((area) => <p key={area.id}><span>{area.label}</span><strong>{area.weight}%</strong></p>)}</div>
              )}
              {content.educationStudio.performance.grades.length > 0 && (
                <div><h3>Grade progression</h3><div className="education-public-grade-chart">{content.educationStudio.performance.grades.map((point) => <div key={point.id}><i><b style={{ height: `${Math.min(100, point.grade / 4.3 * 100)}%` }} /></i><strong>{point.grade.toFixed(2)}</strong><span>{point.period}</span></div>)}</div></div>
              )}
            </div>
          </section>
        )}

        {verificationAssets.length > 0 && (
          <section className="education-extra-section" aria-labelledby="education-verification-heading">
            <div className="education-section-heading">
              <span className="education-section-number">06</span>
              <div><p className="education-section-kicker">VERIFICATION &amp; DOWNLOADS</p><h2 id="education-verification-heading">Academic documents</h2></div>
            </div>
            <div className="education-document-links">
              {verificationAssets.map((asset) => <a key={asset.id} href={asset.url} target="_blank" rel="noopener noreferrer"><FileText aria-hidden="true" />{asset.title}<span>{asset.format}</span><ExternalLink aria-hidden="true" /></a>)}
              {content.educationStudio.verification.registrarUrl && <a href={content.educationStudio.verification.registrarUrl} target="_blank" rel="noopener noreferrer"><GraduationCap aria-hidden="true" />Official verification page<ExternalLink aria-hidden="true" /></a>}
            </div>
          </section>
        )}

        <section className="education-cta">
          <div>
            <p className="education-section-kicker">CONTINUE EXPLORING</p>
            <h2>Education in context</h2>
            <p>Browse my listed technical skills or read my full CV.</p>
          </div>
          <div className="education-cta-actions">
            <Link href="/skills" className="education-button education-button-primary">
              View Skills <ArrowRight aria-hidden="true" />
            </Link>
            <Link href="/cv" className="education-button">
              View CV
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function EducationPage() {
  return (
    <Suspense fallback={<div className="min-h-96 animate-pulse rounded-3xl bg-slate-100" />}>
      <EducationPageContent />
    </Suspense>
  );
}
