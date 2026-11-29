"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Image from "next/image";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Check,
  CircleHelp,
  Eye,
  FileText,
  GraduationCap,
  Plus,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import "@/app/admin/skills/skills-manager.css";
import "@/app/admin/education/education-manager.css";
import AdminWorkspaceSidebar from "@/components/admin/AdminWorkspaceSidebar";
import CloudinaryUrlField from "@/components/admin/CloudinaryUrlField";
import { useUnsavedChanges } from "@/components/admin/UnsavedChangesProvider";

interface EducationResource {
  id: string;
  title: string;
  format: string;
  url: string;
}

interface EducationEntry {
  id: string;
  degree: string;
  field: string;
  institution: string;
  period: string;
  status: string;
  affiliation: string;
  location: string;
  summary: string;
  highlights: string[];
  coursework: string[];
  institutionLogoUrl: string;
  studyStartDate: string;
  studyEndDate: string;
  ongoing: boolean;
  gpa: string;
  capstoneTitle: string;
  capstoneSummary: string;
  skillsApplied: string[];
  visible: boolean;
  documents: EducationResource[];
}

interface EducationMetric {
  id: string;
  value: string;
  label: string;
  detail: string;
}

interface ResearchEntry {
  id: string;
  title: string;
  organization: string;
  period: string;
  location: string;
  summary: string;
  skills: string[];
  logoUrl: string;
  visible: boolean;
  documents: EducationResource[];
}

interface Certification {
  id: string;
  title: string;
  issuer: string;
  date: string;
  description: string;
  credentialId: string;
  credentialUrl: string;
  fileUrl: string;
  visible: boolean;
}

interface AcademicAward {
  id: string;
  title: string;
  issuer: string;
  date: string;
  description: string;
  documentUrl: string;
  visible: boolean;
}

interface FocusArea {
  id: string;
  label: string;
  weight: number;
}

interface GradePoint {
  id: string;
  period: string;
  grade: number;
}

interface EducationStudio {
  metrics: EducationMetric[];
  research: ResearchEntry[];
  certifications: Certification[];
  awards: AcademicAward[];
  performance: {
    focusAreas: FocusArea[];
    grades: GradePoint[];
  };
  verification: {
    registrarUrl: string;
    assets: EducationResource[];
  };
}

interface EducationResponse {
  ok?: boolean;
  error?: string;
  content?: {
    education?: EducationEntry[];
    educationStudio?: EducationStudio;
  };
}

const EMPTY_STUDIO: EducationStudio = {
  metrics: [],
  research: [],
  certifications: [],
  awards: [],
  performance: { focusAreas: [], grades: [] },
  verification: { registrarUrl: "", assets: [] },
};

function createId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function cloneResources(resources: EducationResource[]) {
  return resources.map((resource) => ({ ...resource }));
}

function cloneEntries(entries: EducationEntry[]): EducationEntry[] {
  return entries.map((entry) => ({
    ...entry,
    highlights: [...entry.highlights],
    coursework: [...entry.coursework],
    skillsApplied: [...entry.skillsApplied],
    documents: cloneResources(entry.documents),
  }));
}

function cloneStudio(studio: EducationStudio): EducationStudio {
  return {
    metrics: studio.metrics.map((metric) => ({ ...metric })),
    research: studio.research.map((entry) => ({
      ...entry,
      skills: [...entry.skills],
      documents: cloneResources(entry.documents),
    })),
    certifications: studio.certifications.map((item) => ({ ...item })),
    awards: studio.awards.map((item) => ({ ...item })),
    performance: {
      focusAreas: studio.performance.focusAreas.map((item) => ({ ...item })),
      grades: studio.performance.grades.map((item) => ({ ...item })),
    },
    verification: {
      registrarUrl: studio.verification.registrarUrl,
      assets: cloneResources(studio.verification.assets),
    },
  };
}

function ResourceEditor({
  resource,
  onChange,
  onRemove,
}: {
  resource: EducationResource;
  onChange: (patch: Partial<EducationResource>) => void;
  onRemove: () => void;
}) {
  return (
    <div className="sm-resource-edit">
      <span className="sm-resource-icon"><FileText aria-hidden="true" /></span>
      <label className="sm-field"><span>Document title</span><input value={resource.title} onChange={(event) => onChange({ title: event.target.value })} placeholder="Transcript or certificate" /></label>
      <label className="sm-field"><span>Format</span><input value={resource.format} onChange={(event) => onChange({ format: event.target.value })} placeholder="PDF" /></label>
      <CloudinaryUrlField className="sm-field" label="File URL" value={resource.url} onChange={(url) => onChange({ url })} kind="document" />
      <button type="button" className="sm-icon-button is-danger" onClick={onRemove} aria-label={`Remove ${resource.title || "document"}`}><Trash2 aria-hidden="true" /></button>
    </div>
  );
}

function TextListField({
  label,
  values,
  placeholder,
  onChange,
}: {
  label: string;
  values: string[];
  placeholder: string;
  onChange: (values: string[]) => void;
}) {
  return (
    <label className="sm-field">
      <span>{label} (one per line)</span>
      <textarea rows={3} value={values.join("\n")} onChange={(event) => onChange(event.target.value.split("\n").map((item) => item.trim()).filter(Boolean))} placeholder={placeholder} />
    </label>
  );
}

export default function EducationManager() {
  const [entries, setEntries] = useState<EducationEntry[]>([]);
  const [savedEntries, setSavedEntries] = useState<EducationEntry[]>([]);
  const [studio, setStudio] = useState<EducationStudio>(EMPTY_STUDIO);
  const [savedStudio, setSavedStudio] = useState<EducationStudio>(EMPTY_STUDIO);
  const [loading, setLoading] = useState(true);
  const [isLoaded, setIsLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [lastSaved, setLastSaved] = useState("");

  const loadEducation = useCallback(async () => {
    setLoading(true);
    setIsLoaded(false);
    setError("");
    try {
      const response = await fetch("/api/admin/cms", { cache: "no-store" });
      const result = (await response.json().catch(() => null)) as EducationResponse | null;
      if (response.status === 401) {
        window.location.replace("/admin/login");
        return;
      }
      if (!response.ok || !Array.isArray(result?.content?.education) || !result.content.educationStudio) {
        throw new Error(result?.error ?? "Education content could not be loaded.");
      }
      const nextEntries = cloneEntries(result.content.education);
      const nextStudio = cloneStudio(result.content.educationStudio);
      setEntries(nextEntries);
      setSavedEntries(cloneEntries(nextEntries));
      setStudio(nextStudio);
      setSavedStudio(cloneStudio(nextStudio));
      setIsLoaded(true);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Education content could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => void loadEducation());
  }, [loadEducation]);

  const hasChanges = useMemo(
    () => JSON.stringify(entries) !== JSON.stringify(savedEntries)
      || JSON.stringify(studio) !== JSON.stringify(savedStudio),
    [entries, savedEntries, studio, savedStudio]
  );
  useUnsavedChanges(isLoaded && hasChanges);
  const visibleCount = entries.filter((entry) => entry.visible).length;
  const ongoingCount = entries.filter((entry) => entry.ongoing).length;
  const documentCount = entries.reduce((sum, entry) => sum + entry.documents.filter((item) => item.url).length, 0)
    + studio.verification.assets.filter((item) => item.url).length;
  const filteredEntries = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return entries;
    return entries.filter((entry) =>
      `${entry.degree} ${entry.field} ${entry.institution} ${entry.status}`.toLowerCase().includes(query)
    );
  }, [entries, search]);

  function updateEntry(entryId: string, patch: Partial<EducationEntry>) {
    setEntries((current) => current.map((entry) => entry.id === entryId ? { ...entry, ...patch } : entry));
    setNotice("");
  }

  function moveEntry(entryId: string, direction: -1 | 1) {
    const index = entries.findIndex((entry) => entry.id === entryId);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= entries.length) return;
    const next = [...entries];
    [next[index], next[target]] = [next[target], next[index]];
    setEntries(next);
  }

  function addEntry() {
    const entry: EducationEntry = {
      id: createId("education"),
      degree: "",
      field: "",
      institution: "",
      period: "",
      status: "",
      affiliation: "",
      location: "",
      summary: "",
      highlights: [],
      coursework: [],
      institutionLogoUrl: "",
      studyStartDate: "",
      studyEndDate: "",
      ongoing: false,
      gpa: "",
      capstoneTitle: "",
      capstoneSummary: "",
      skillsApplied: [],
      visible: true,
      documents: [],
    };
    setEntries((current) => [...current, entry]);
    setNotice("");
    requestAnimationFrame(() => document.getElementById(`education-${entry.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }));
  }

  function removeEntry(entryId: string) {
    const entry = entries.find((item) => item.id === entryId);
    if (!entry || !window.confirm(`Remove "${entry.degree || "this academic entry"}" from pending changes? Save to confirm removal.`)) return;
    setEntries((current) => current.filter((item) => item.id !== entryId));
    setNotice("");
  }

  function discardChanges() {
    setEntries(cloneEntries(savedEntries));
    setStudio(cloneStudio(savedStudio));
    setNotice("Unsaved education changes were discarded.");
    setError("");
  }

  async function saveAll() {
    if (saving || !isLoaded) return;
    setSaving(true);
    setNotice("");
    setError("");
    let entriesSaved = false;
    try {
      const saveSection = async (section: "education" | "educationStudio", data: unknown) => {
        const response = await fetch("/api/admin/cms", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ section, data }),
        });
        const result = (await response.json().catch(() => null)) as EducationResponse | null;
        if (response.status === 401) {
          window.location.replace("/admin/login");
          throw new Error("Your admin session expired. Sign in again to continue.");
        }
        if (!response.ok || !result?.ok) {
          throw new Error(result?.error ?? `The ${section} section could not be saved.`);
        }
      };

      await saveSection("education", entries);
      entriesSaved = true;
      setSavedEntries(cloneEntries(entries));
      await saveSection("educationStudio", studio);
      setSavedStudio(cloneStudio(studio));
      setNotice("Education timeline, highlights, records, and academic data saved.");
      setLastSaved(new Date().toLocaleString());
    } catch (saveError) {
      const reason = saveError instanceof Error ? saveError.message : "Education content could not be saved.";
      setError(entriesSaved ? `Education entries saved, but academic highlights and records did not. ${reason}` : reason);
    } finally {
      setSaving(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void saveAll();
  }

  function updateStudio(patch: Partial<EducationStudio>) {
    setStudio((current) => ({ ...current, ...patch }));
    setNotice("");
  }

  function updateResearch(researchId: string, patch: Partial<ResearchEntry>) {
    updateStudio({ research: studio.research.map((entry) => entry.id === researchId ? { ...entry, ...patch } : entry) });
  }

  function updateCertification(id: string, patch: Partial<Certification>) {
    updateStudio({ certifications: studio.certifications.map((item) => item.id === id ? { ...item, ...patch } : item) });
  }

  function updateAward(id: string, patch: Partial<AcademicAward>) {
    updateStudio({ awards: studio.awards.map((item) => item.id === id ? { ...item, ...patch } : item) });
  }

  function updateMetric(id: string, patch: Partial<EducationMetric>) {
    updateStudio({ metrics: studio.metrics.map((item) => item.id === id ? { ...item, ...patch } : item) });
  }

  function moveMetric(id: string, direction: -1 | 1) {
    const index = studio.metrics.findIndex((item) => item.id === id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= studio.metrics.length) return;
    const metrics = [...studio.metrics];
    [metrics[index], metrics[target]] = [metrics[target], metrics[index]];
    updateStudio({ metrics });
  }

  function updateFocus(id: string, patch: Partial<FocusArea>) {
    updateStudio({
      performance: {
        ...studio.performance,
        focusAreas: studio.performance.focusAreas.map((item) => item.id === id ? { ...item, ...patch } : item),
      },
    });
  }

  function updateGrade(id: string, patch: Partial<GradePoint>) {
    updateStudio({
      performance: {
        ...studio.performance,
        grades: studio.performance.grades.map((item) => item.id === id ? { ...item, ...patch } : item),
      },
    });
  }

  const gradeMaximum = Math.max(...studio.performance.grades.map((item) => item.grade), 4);

  return (
    <div className="skills-manager-theme education-manager-theme">
      <div className="sm-status-strip"><span><i />Education workspace · content saved securely</span><a href="/education" target="_blank" rel="noreferrer">Preview live page<ArrowUpRight aria-hidden="true" /></a></div>
      <AdminWorkspaceSidebar activeItem="education" />

      <main className="sm-main">
        <header className="sm-topbar">
          <div className="sm-breadcrumb"><span>Admin</span><span>/</span><strong>Education Timeline</strong></div>
          <label className="sm-search"><Search aria-hidden="true" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search degree, institution, status" /><span>⌕</span></label>
          <span className="sm-session"><i />Admin session active</span>
        </header>

        <div className="sm-content">
          <form onSubmit={handleSubmit}>
            <div className="sm-page-heading">
              <div><p className="sm-eyebrow">ACADEMIC PORTFOLIO MANAGEMENT</p><h1>Education &amp; Academics Manager</h1></div>
              <div className="sm-heading-actions">
                <a className="sm-button sm-button-secondary" href="/education" target="_blank" rel="noreferrer"><Eye aria-hidden="true" />Preview Education Page</a>
                <button className="sm-button sm-button-primary" type="submit" disabled={!isLoaded || saving || !hasChanges}><Save aria-hidden="true" />{saving ? "Saving…" : "Save Changes"}</button>
              </div>
            </div>

            {error && <div className="sm-alert is-error" role="alert"><CircleHelp aria-hidden="true" /><span>{error}</span><button type="button" onClick={() => setError("")} aria-label="Dismiss error"><X aria-hidden="true" /></button></div>}
            {notice && <div className="sm-alert is-success" role="status"><Check aria-hidden="true" /><span>{notice}</span><button type="button" onClick={() => setNotice("")} aria-label="Dismiss message"><X aria-hidden="true" /></button></div>}

            {loading ? (
              <div className="sm-loading" role="status">Loading education content…</div>
            ) : !isLoaded ? (
              <div className="sm-empty-state">
                <h2>Education content is unavailable</h2>
                <p>Retry loading before editing so existing academic records are not overwritten.</p>
                <button type="button" className="sm-button sm-button-secondary" onClick={() => void loadEducation()}>Retry loading</button>
              </div>
            ) : (
              <>
                <section className="sm-section" aria-labelledby="edu-highlights-heading">
                  <div className="sm-section-title"><span>01 /</span><h2 id="edu-highlights-heading">Quick Highlight Stats Manager</h2></div>
                  <div className="sm-live-metrics">
                    <article><strong>{entries.length}</strong><span>Academic entries</span></article>
                    <article><strong>{visibleCount}</strong><span>Shown on live site</span></article>
                    <article><strong>{ongoingCount}</strong><span>Ongoing programs</span></article>
                    <article><strong>{documentCount}</strong><span>Linked documents</span></article>
                  </div>
                  <div className="sm-subsection-heading"><div><h3>Global education highlight cards</h3><p>Optional public facts. Add only values verified by your academic records.</p></div></div>
                  <div className="sm-metric-grid">
                    {studio.metrics.map((metric, index) => (
                      <article className="sm-metric-card edu-metric-card" key={metric.id}>
                        <div className="edu-card-controls">
                          <span>{String(index + 1).padStart(2, "0")}</span>
                          <button type="button" className="sm-icon-button" onClick={() => moveMetric(metric.id, -1)} disabled={index === 0} aria-label="Move highlight up"><ArrowUp aria-hidden="true" /></button>
                          <button type="button" className="sm-icon-button" onClick={() => moveMetric(metric.id, 1)} disabled={index === studio.metrics.length - 1} aria-label="Move highlight down"><ArrowDown aria-hidden="true" /></button>
                          <button type="button" className="sm-icon-button is-danger" onClick={() => updateStudio({ metrics: studio.metrics.filter((item) => item.id !== metric.id) })} aria-label={`Remove ${metric.label} highlight`}><Trash2 aria-hidden="true" /></button>
                        </div>
                        <label className="sm-field"><span>Value</span><input value={metric.value} onChange={(event) => updateMetric(metric.id, { value: event.target.value })} placeholder="e.g. 3.8 / 4.0" /></label>
                        <label className="sm-field"><span>Label</span><input value={metric.label} onChange={(event) => updateMetric(metric.id, { label: event.target.value })} placeholder="Cumulative GPA" /></label>
                        <input className="sm-metric-detail" value={metric.detail} onChange={(event) => updateMetric(metric.id, { detail: event.target.value })} placeholder="Optional context" aria-label="Highlight context" />
                      </article>
                    ))}
                    <button type="button" className="sm-add-card" onClick={() => updateStudio({ metrics: [...studio.metrics, { id: createId("education-metric"), value: "", label: "", detail: "" }] })}><Plus aria-hidden="true" />Add custom highlight metric</button>
                  </div>
                </section>

                <section className="sm-section" aria-labelledby="edu-timeline-heading">
                  <div className="sm-section-title"><span>02 /</span><h2 id="edu-timeline-heading">Formal Education Timeline Builder</h2></div>
                  <p className="sm-section-description">Edit chronological academic records, course tags, study dates, and supporting documents. Hide drafts with the live-site toggle.</p>
                  <div className="edu-timeline-list">
                    {filteredEntries.map((entry) => {
                      const index = entries.findIndex((item) => item.id === entry.id);
                      return (
                        <article className="edu-entry-card" id={`education-${entry.id}`} key={entry.id}>
                          <div className="edu-entry-topline">
                            <span className="edu-entry-index">{String(index + 1).padStart(2, "0")} / ACADEMIC ENTRY</span>
                            <div className="edu-entry-controls">
                              <button type="button" className="sm-icon-button" onClick={() => moveEntry(entry.id, -1)} disabled={index === 0} aria-label={`Move ${entry.degree || "entry"} up`}><ArrowUp aria-hidden="true" /></button>
                              <button type="button" className="sm-icon-button" onClick={() => moveEntry(entry.id, 1)} disabled={index === entries.length - 1} aria-label={`Move ${entry.degree || "entry"} down`}><ArrowDown aria-hidden="true" /></button>
                              <button type="button" className="sm-icon-button is-danger" onClick={() => removeEntry(entry.id)} aria-label={`Remove ${entry.degree || "entry"}`}><Trash2 aria-hidden="true" /></button>
                            </div>
                          </div>
                          <div className="edu-entry-identity">
                            <div className="edu-logo-preview">{entry.institutionLogoUrl ? <Image src={entry.institutionLogoUrl} alt="" width={60} height={60} unoptimized /> : <GraduationCap aria-hidden="true" />}</div>
                            <label className="sm-field"><span>Degree &amp; major</span><input value={entry.degree} onChange={(event) => updateEntry(entry.id, { degree: event.target.value })} placeholder="Degree or qualification" required /></label>
                            <CloudinaryUrlField className="sm-field" label="Institution logo URL" value={entry.institutionLogoUrl} onChange={(institutionLogoUrl) => updateEntry(entry.id, { institutionLogoUrl })} kind="image" placeholder="Optional URL or /media/logo.png" />
                          </div>
                          <div className="edu-fields-grid">
                            <label className="sm-field"><span>Field / major</span><input value={entry.field} onChange={(event) => updateEntry(entry.id, { field: event.target.value })} placeholder="Area of study" /></label>
                            <label className="sm-field"><span>Institution / university</span><input value={entry.institution} onChange={(event) => updateEntry(entry.id, { institution: event.target.value })} placeholder="Institution" required /></label>
                            <label className="sm-field"><span>Affiliation</span><input value={entry.affiliation} onChange={(event) => updateEntry(entry.id, { affiliation: event.target.value })} placeholder="University affiliation" /></label>
                            <label className="sm-field"><span>Location</span><input value={entry.location} onChange={(event) => updateEntry(entry.id, { location: event.target.value })} placeholder="City, country" /></label>
                            <label className="sm-field"><span>Study start date</span><input value={entry.studyStartDate} onChange={(event) => updateEntry(entry.id, { studyStartDate: event.target.value })} placeholder="e.g. Nov 2024" /></label>
                            <label className="sm-field"><span>Study end date</span><input value={entry.studyEndDate} onChange={(event) => updateEntry(entry.id, { studyEndDate: event.target.value })} placeholder="Expected / completed date" /></label>
                            <label className="sm-field"><span>Timeline period</span><input value={entry.period} onChange={(event) => updateEntry(entry.id, { period: event.target.value })} placeholder="As displayed publicly" required /></label>
                            <label className="sm-field"><span>Academic status</span><input value={entry.status} onChange={(event) => updateEntry(entry.id, { status: event.target.value })} placeholder="e.g. 5th Semester" /></label>
                            <label className="sm-field"><span>GPA / grade (optional)</span><input value={entry.gpa} onChange={(event) => updateEntry(entry.id, { gpa: event.target.value })} placeholder="Enter verified value only" /></label>
                          </div>
                          <label className="sm-field edu-summary-field"><span>Short academic summary</span><textarea rows={3} value={entry.summary} onChange={(event) => updateEntry(entry.id, { summary: event.target.value })} placeholder="Factual overview of this study program" required /></label>
                          <div className="edu-fields-grid">
                            <TextListField label="Relevant coursework" values={entry.coursework} onChange={(coursework) => updateEntry(entry.id, { coursework })} placeholder={"Course or subject\nAnother course"} />
                            <TextListField label="Additional highlights" values={entry.highlights} onChange={(highlights) => updateEntry(entry.id, { highlights })} placeholder={"Academic highlight\nVerified accomplishment"} />
                            <TextListField label="Skills applied" values={entry.skillsApplied} onChange={(skillsApplied) => updateEntry(entry.id, { skillsApplied })} placeholder={"Skill or tool\nAnother skill"} />
                            <div className="edu-capstone-fields">
                              <label className="sm-field"><span>Capstone / thesis title</span><input value={entry.capstoneTitle} onChange={(event) => updateEntry(entry.id, { capstoneTitle: event.target.value })} placeholder="Optional project title" /></label>
                              <label className="sm-field"><span>Capstone summary</span><textarea rows={2} value={entry.capstoneSummary} onChange={(event) => updateEntry(entry.id, { capstoneSummary: event.target.value })} placeholder="Optional description" /></label>
                            </div>
                          </div>
                          <div className="edu-toggles">
                            <label><input type="checkbox" checked={entry.visible} onChange={(event) => updateEntry(entry.id, { visible: event.target.checked })} /><span><strong>Shown on live site</strong><small>Also includes this entry in the public CV.</small></span></label>
                            <label><input type="checkbox" checked={entry.ongoing} onChange={(event) => updateEntry(entry.id, { ongoing: event.target.checked })} /><span><strong>Currently ongoing</strong><small>Marks this academic program as in progress.</small></span></label>
                          </div>
                          <div className="edu-documents">
                            <div className="sm-subsection-heading"><div><h3>Transcript, thesis &amp; academic documents</h3><p>Optional links; do not upload private records without permission.</p></div><button type="button" className="sm-small-button" onClick={() => updateEntry(entry.id, { documents: [...entry.documents, { id: createId("education-document"), title: "", format: "PDF", url: "" }] })}><Plus aria-hidden="true" />Add document slot</button></div>
                            {entry.documents.map((document) => (
                              <ResourceEditor key={document.id} resource={document} onChange={(patch) => updateEntry(entry.id, { documents: entry.documents.map((item) => item.id === document.id ? { ...item, ...patch } : item) })} onRemove={() => updateEntry(entry.id, { documents: entry.documents.filter((item) => item.id !== document.id) })} />
                            ))}
                            {entry.documents.length === 0 && <p className="sm-empty-inline">No supporting documents attached.</p>}
                          </div>
                        </article>
                      );
                    })}
                    {filteredEntries.length === 0 && <div className="sm-empty-state">{entries.length ? "No education records match your search." : "Add an academic entry to start the timeline."}</div>}
                  </div>
                  <button type="button" className="sm-button sm-button-add edu-add-entry" onClick={addEntry}><Plus aria-hidden="true" />Add academic entry</button>
                </section>

                <section className="sm-section" aria-labelledby="edu-research-heading">
                  <div className="sm-section-title"><span>03 /</span><h2 id="edu-research-heading">Academic Research &amp; Lab Experience</h2></div>
                  <p className="sm-section-description">Optional project, lab, or research records; empty by default until you add verified details.</p>
                  <div className="edu-record-grid">
                    {studio.research.map((item) => (
                      <article className="edu-record-card" key={item.id}>
                        <div className="edu-entry-topline"><span className="edu-entry-index">RESEARCH / LAB RECORD</span><button type="button" className="sm-icon-button is-danger" onClick={() => updateStudio({ research: studio.research.filter((record) => record.id !== item.id) })} aria-label={`Remove ${item.title || "research record"}`}><Trash2 aria-hidden="true" /></button></div>
                        <div className="edu-fields-grid">
                          <label className="sm-field"><span>Title / role</span><input value={item.title} onChange={(event) => updateResearch(item.id, { title: event.target.value })} placeholder="Research or lab title" /></label>
                          <label className="sm-field"><span>Institution / lab</span><input value={item.organization} onChange={(event) => updateResearch(item.id, { organization: event.target.value })} placeholder="Organization" /></label>
                          <label className="sm-field"><span>Period</span><input value={item.period} onChange={(event) => updateResearch(item.id, { period: event.target.value })} placeholder="Dates or term" /></label>
                          <label className="sm-field"><span>Location</span><input value={item.location} onChange={(event) => updateResearch(item.id, { location: event.target.value })} placeholder="Optional location" /></label>
                        </div>
                        <CloudinaryUrlField className="sm-field" label="Logo URL" value={item.logoUrl} onChange={(logoUrl) => updateResearch(item.id, { logoUrl })} kind="image" placeholder="Optional logo URL" />
                        <label className="sm-field"><span>Summary</span><textarea rows={3} value={item.summary} onChange={(event) => updateResearch(item.id, { summary: event.target.value })} placeholder="Factual overview" /></label>
                        <TextListField label="Methods / skills" values={item.skills} onChange={(skills) => updateResearch(item.id, { skills })} placeholder={"Method or tool\nRelevant skill"} />
                        <label className="edu-inline-toggle"><input type="checkbox" checked={item.visible} onChange={(event) => updateResearch(item.id, { visible: event.target.checked })} />Show on live site</label>
                        <div className="edu-documents">
                          <div className="sm-subsection-heading"><div><h3>Research documents</h3><p>Optional public reports or related material.</p></div><button type="button" className="sm-small-button" onClick={() => updateResearch(item.id, { documents: [...item.documents, { id: createId("research-document"), title: "", format: "PDF", url: "" }] })}><Plus aria-hidden="true" />Add document</button></div>
                          {item.documents.map((document) => <ResourceEditor key={document.id} resource={document} onChange={(patch) => updateResearch(item.id, { documents: item.documents.map((record) => record.id === document.id ? { ...record, ...patch } : record) })} onRemove={() => updateResearch(item.id, { documents: item.documents.filter((record) => record.id !== document.id) })} />)}
                        </div>
                      </article>
                    ))}
                    <button type="button" className="sm-add-resource-card" onClick={() => updateStudio({ research: [...studio.research, { id: createId("research"), title: "", organization: "", period: "", location: "", summary: "", skills: [], logoUrl: "", visible: true, documents: [] }] })}><Plus aria-hidden="true" />Add academic research entry</button>
                  </div>
                </section>

                <section className="sm-section" aria-labelledby="edu-certs-heading">
                  <div className="sm-section-title"><span>04 /</span><h2 id="edu-certs-heading">Certifications &amp; Specialized Learning</h2></div>
                  <p className="sm-section-description">Manage certificates and credentials that belong on the education page.</p>
                  <div className="edu-record-grid">
                    {studio.certifications.map((item) => (
                      <article className="edu-record-card" key={item.id}>
                        <div className="edu-entry-topline"><span className="edu-entry-index">CERTIFICATE / CREDENTIAL</span><button type="button" className="sm-icon-button is-danger" onClick={() => updateStudio({ certifications: studio.certifications.filter((record) => record.id !== item.id) })} aria-label={`Remove ${item.title || "certificate"}`}><Trash2 aria-hidden="true" /></button></div>
                        <div className="edu-fields-grid">
                          <label className="sm-field"><span>Certificate title</span><input value={item.title} onChange={(event) => updateCertification(item.id, { title: event.target.value })} placeholder="Verified certificate name" /></label>
                          <label className="sm-field"><span>Issuer</span><input value={item.issuer} onChange={(event) => updateCertification(item.id, { issuer: event.target.value })} placeholder="Issuing organization" /></label>
                          <label className="sm-field"><span>Date</span><input value={item.date} onChange={(event) => updateCertification(item.id, { date: event.target.value })} placeholder="Completion date" /></label>
                          <label className="sm-field"><span>Credential ID</span><input value={item.credentialId} onChange={(event) => updateCertification(item.id, { credentialId: event.target.value })} placeholder="Optional credential ID" /></label>
                          <label className="sm-field"><span>Verification URL</span><input value={item.credentialUrl} onChange={(event) => updateCertification(item.id, { credentialUrl: event.target.value })} placeholder="Optional verification link" /></label>
                          <CloudinaryUrlField className="sm-field" label="Certificate file URL" value={item.fileUrl} onChange={(fileUrl) => updateCertification(item.id, { fileUrl })} kind="document" placeholder="Optional PDF URL" />
                        </div>
                        <label className="sm-field"><span>Description</span><textarea rows={2} value={item.description} onChange={(event) => updateCertification(item.id, { description: event.target.value })} placeholder="Optional context" /></label>
                        <label className="edu-inline-toggle"><input type="checkbox" checked={item.visible} onChange={(event) => updateCertification(item.id, { visible: event.target.checked })} />Show on live site</label>
                      </article>
                    ))}
                    <button type="button" className="sm-add-resource-card" onClick={() => updateStudio({ certifications: [...studio.certifications, { id: createId("certification"), title: "", issuer: "", date: "", description: "", credentialId: "", credentialUrl: "", fileUrl: "", visible: true }] })}><Plus aria-hidden="true" />Add certificate entry</button>
                  </div>
                </section>

                <section className="sm-section" aria-labelledby="edu-awards-heading">
                  <div className="sm-section-title"><span>05 /</span><h2 id="edu-awards-heading">Academic Honors, Awards &amp; Grants</h2></div>
                  <p className="sm-section-description">Only add confirmed honors, scholarships, awards, or grants.</p>
                  <div className="edu-award-grid">
                    {studio.awards.map((item) => (
                      <article className="edu-award-card" key={item.id}>
                        <div className="edu-entry-topline"><span className="edu-entry-index">ACADEMIC RECOGNITION</span><button type="button" className="sm-icon-button is-danger" onClick={() => updateStudio({ awards: studio.awards.filter((record) => record.id !== item.id) })} aria-label={`Remove ${item.title || "award"}`}><Trash2 aria-hidden="true" /></button></div>
                        <label className="sm-field"><span>Award / scholarship</span><input value={item.title} onChange={(event) => updateAward(item.id, { title: event.target.value })} placeholder="Award title" /></label>
                        <div className="edu-fields-grid">
                          <label className="sm-field"><span>Issuer</span><input value={item.issuer} onChange={(event) => updateAward(item.id, { issuer: event.target.value })} placeholder="Institution or organization" /></label>
                          <label className="sm-field"><span>Date</span><input value={item.date} onChange={(event) => updateAward(item.id, { date: event.target.value })} placeholder="Year or date" /></label>
                        </div>
                        <label className="sm-field"><span>Description</span><textarea rows={2} value={item.description} onChange={(event) => updateAward(item.id, { description: event.target.value })} placeholder="Optional details" /></label>
                        <CloudinaryUrlField className="sm-field" label="Supporting document URL" value={item.documentUrl} onChange={(documentUrl) => updateAward(item.id, { documentUrl })} kind="document" placeholder="Optional document link" />
                        <label className="edu-inline-toggle"><input type="checkbox" checked={item.visible} onChange={(event) => updateAward(item.id, { visible: event.target.checked })} />Show on live site</label>
                      </article>
                    ))}
                    <button type="button" className="sm-add-resource-card" onClick={() => updateStudio({ awards: [...studio.awards, { id: createId("award"), title: "", issuer: "", date: "", description: "", documentUrl: "", visible: true }] })}><Plus aria-hidden="true" />Add award card</button>
                  </div>
                </section>

                <section className="sm-section" aria-labelledby="edu-performance-heading">
                  <div className="sm-section-title"><span>06 /</span><h2 id="edu-performance-heading">Interactive Academic Performance Chart</h2></div>
                  <p className="sm-section-description">Optional chart data. Empty by default; enter confirmed grade points and focus-area weights only.</p>
                  <div className="edu-performance-grid">
                    <article className="edu-performance-panel">
                      <div className="sm-subsection-heading"><div><h3>Focus-area weights</h3><p>Use percentages that reflect your own breakdown.</p></div><button type="button" className="sm-small-button" onClick={() => updateStudio({ performance: { ...studio.performance, focusAreas: [...studio.performance.focusAreas, { id: createId("focus"), label: "", weight: 0 }] } })}><Plus aria-hidden="true" />Add focus area</button></div>
                      {studio.performance.focusAreas.map((item) => (
                        <div className="edu-focus-row" key={item.id}>
                          <input value={item.label} onChange={(event) => updateFocus(item.id, { label: event.target.value })} placeholder="Focus area" aria-label="Focus area label" />
                          <input type="number" min="0" max="100" value={item.weight} onChange={(event) => updateFocus(item.id, { weight: Number(event.target.value) })} aria-label="Focus area weight" />
                          <span>%</span>
                          <button type="button" className="sm-icon-button is-danger" onClick={() => updateStudio({ performance: { ...studio.performance, focusAreas: studio.performance.focusAreas.filter((focus) => focus.id !== item.id) } })} aria-label={`Remove ${item.label || "focus area"}`}><X aria-hidden="true" /></button>
                        </div>
                      ))}
                      {studio.performance.focusAreas.length > 0 && <div className="edu-focus-preview">{studio.performance.focusAreas.map((item) => <div key={item.id}><span>{item.label || "Unlabeled"}</span><i><b style={{ width: `${item.weight}%` }} /></i><strong>{item.weight}%</strong></div>)}</div>}
                    </article>
                    <article className="edu-performance-panel">
                      <div className="sm-subsection-heading"><div><h3>Term grade progression</h3><p>Enter GPA values on your institution&apos;s scale.</p></div><button type="button" className="sm-small-button" onClick={() => updateStudio({ performance: { ...studio.performance, grades: [...studio.performance.grades, { id: createId("grade"), period: "", grade: 0 }] } })}><Plus aria-hidden="true" />Add grade</button></div>
                      <div className="edu-grade-chart" role="img" aria-label="Configured academic grade progression chart">
                        {studio.performance.grades.map((item) => (
                          <div className="edu-grade-column" key={item.id}>
                            <strong>{item.grade.toFixed(2)}</strong>
                            <i><b style={{ height: `${Math.min(100, item.grade / gradeMaximum * 100)}%` }} /></i>
                            <span>{item.period || "Term"}</span>
                          </div>
                        ))}
                        {studio.performance.grades.length === 0 && <p>No grade data has been added.</p>}
                      </div>
                      {studio.performance.grades.map((item) => (
                        <div className="edu-grade-row" key={item.id}>
                          <input value={item.period} onChange={(event) => updateGrade(item.id, { period: event.target.value })} placeholder="Semester / term" aria-label="Grade period" />
                          <input type="number" min="0" max="4.3" step="0.01" value={item.grade} onChange={(event) => updateGrade(item.id, { grade: Number(event.target.value) })} aria-label="Grade point" />
                          <button type="button" className="sm-icon-button is-danger" onClick={() => updateStudio({ performance: { ...studio.performance, grades: studio.performance.grades.filter((grade) => grade.id !== item.id) } })} aria-label={`Remove grade for ${item.period || "term"}`}><Trash2 aria-hidden="true" /></button>
                        </div>
                      ))}
                    </article>
                  </div>
                </section>

                <section className="sm-section" aria-labelledby="edu-verification-heading">
                  <div className="sm-section-title"><span>07 /</span><h2 id="edu-verification-heading">Verification &amp; Downloads Manager</h2></div>
                  <p className="sm-section-description">Publish public academic documents only when appropriate. Download totals are not tracked by this CMS.</p>
                  <label className="sm-field edu-registrar"><span>University / registrar verification URL</span><input value={studio.verification.registrarUrl} onChange={(event) => updateStudio({ verification: { ...studio.verification, registrarUrl: event.target.value } })} placeholder="Optional official verification page" /></label>
                  <div className="edu-verification-list">
                    {studio.verification.assets.map((resource) => (
                      <ResourceEditor key={resource.id} resource={resource} onChange={(patch) => updateStudio({ verification: { ...studio.verification, assets: studio.verification.assets.map((item) => item.id === resource.id ? { ...item, ...patch } : item) } })} onRemove={() => updateStudio({ verification: { ...studio.verification, assets: studio.verification.assets.filter((item) => item.id !== resource.id) } })} />
                    ))}
                    <button type="button" className="sm-add-resource-card" onClick={() => updateStudio({ verification: { ...studio.verification, assets: [...studio.verification.assets, { id: createId("academic-asset"), title: "", format: "PDF", url: "" }] } })}><Plus aria-hidden="true" />Add verification asset</button>
                  </div>
                </section>

                <section className="sm-save-panel">
                  <div>
                    <span className={`sm-save-state${hasChanges ? " is-dirty" : ""}`}><i />{hasChanges ? "Unsaved changes" : "All changes saved"}</span>
                    <h2>Section 08. Save &amp; Operations Action Center</h2>
                    <p>{lastSaved ? `Last saved in this session: ${lastSaved}` : "Education content is stored in the CMS and reflected on public academic pages."}</p>
                  </div>
                  <div className="sm-save-actions">
                    <button type="button" className="sm-button sm-button-secondary" onClick={discardChanges} disabled={!hasChanges}>Clear unsaved changes</button>
                    <button type="submit" className="sm-button sm-button-primary" disabled={saving || !hasChanges}><Save aria-hidden="true" />{saving ? "Saving…" : "Save Education Changes"}</button>
                  </div>
                </section>
                <p className="edu-footer-note"><ShieldCheck aria-hidden="true" />Academic records are saved to the CMS and are not pushed to GitHub.</p>
              </>
            )}
          </form>
        </div>
      </main>
    </div>
  );
}
