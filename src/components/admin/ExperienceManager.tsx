"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Image from "next/image";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Briefcase,
  Check,
  CircleHelp,
  Eye,
  FileText,
  Plus,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import "@/app/admin/skills/skills-manager.css";
import "@/app/admin/experience/experience-manager.css";
import AdminWorkspaceSidebar from "@/components/admin/AdminWorkspaceSidebar";
import CloudinaryUrlField from "@/components/admin/CloudinaryUrlField";
import { useUnsavedChanges } from "@/components/admin/UnsavedChangesProvider";

interface ExperienceResource {
  id: string;
  title: string;
  format: string;
  url: string;
}

interface ExperienceEntry {
  id: string;
  role: string;
  organization: string;
  organizationLogoUrl: string;
  period: string;
  location: string;
  type: string;
  summary: string;
  details: string[];
  stack: string[];
  current: boolean;
  displayOnSite: boolean;
  documents: ExperienceResource[];
}

interface ExperienceMetric {
  id: string;
  value: string;
  label: string;
  detail: string;
}

interface ExperienceStudio {
  metrics: ExperienceMetric[];
  resources: ExperienceResource[];
}

interface Endorsement {
  id: string;
  name: string;
  role: string;
  organization: string;
  quote: string;
  profileUrl: string;
  avatarUrl: string;
}

interface ExperienceResponse {
  ok?: boolean;
  error?: string;
  content?: {
    experience?: ExperienceEntry[];
    experienceStudio?: ExperienceStudio;
    endorsements?: Endorsement[];
  };
}

const EMPTY_STUDIO: ExperienceStudio = { metrics: [], resources: [] };

function createId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function cloneEntries(entries: ExperienceEntry[]): ExperienceEntry[] {
  return entries.map((entry) => ({
    ...entry,
    details: [...entry.details],
    stack: [...entry.stack],
    documents: entry.documents.map((document) => ({ ...document })),
  }));
}

function cloneStudio(studio: ExperienceStudio): ExperienceStudio {
  return {
    metrics: studio.metrics.map((metric) => ({ ...metric })),
    resources: studio.resources.map((resource) => ({ ...resource })),
  };
}

function cloneEndorsements(endorsements: Endorsement[]): Endorsement[] {
  return endorsements.map((endorsement) => ({ ...endorsement }));
}

function ResourceEditor({
  resource,
  onChange,
  onRemove,
}: {
  resource: ExperienceResource;
  onChange: (patch: Partial<ExperienceResource>) => void;
  onRemove: () => void;
}) {
  return (
    <div className="sm-resource-edit">
      <span className="sm-resource-icon"><FileText aria-hidden="true" /></span>
      <label className="sm-field"><span>Title</span><input value={resource.title} onChange={(event) => onChange({ title: event.target.value })} placeholder="Certificate or supporting document" /></label>
      <label className="sm-field"><span>Format</span><input value={resource.format} onChange={(event) => onChange({ format: event.target.value })} placeholder="PDF" /></label>
      <CloudinaryUrlField className="sm-field" label="URL" value={resource.url} onChange={(url) => onChange({ url })} kind="document" />
      <button type="button" className="sm-icon-button is-danger" onClick={onRemove} aria-label={`Remove ${resource.title || "document"}`}><Trash2 aria-hidden="true" /></button>
    </div>
  );
}

export default function ExperienceManager() {
  const [entries, setEntries] = useState<ExperienceEntry[]>([]);
  const [savedEntries, setSavedEntries] = useState<ExperienceEntry[]>([]);
  const [studio, setStudio] = useState<ExperienceStudio>(EMPTY_STUDIO);
  const [savedStudio, setSavedStudio] = useState<ExperienceStudio>(EMPTY_STUDIO);
  const [endorsements, setEndorsements] = useState<Endorsement[]>([]);
  const [savedEndorsements, setSavedEndorsements] = useState<Endorsement[]>([]);
  const [loading, setLoading] = useState(true);
  const [isLoaded, setIsLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [lastSaved, setLastSaved] = useState("");

  const loadExperience = useCallback(async () => {
    setLoading(true);
    setIsLoaded(false);
    setError("");
    try {
      const response = await fetch("/api/admin/cms", { cache: "no-store" });
      const result = (await response.json().catch(() => null)) as ExperienceResponse | null;
      if (response.status === 401) {
        window.location.replace("/admin/login");
        return;
      }
      if (!response.ok || !Array.isArray(result?.content?.experience) || !result.content.experienceStudio || !Array.isArray(result.content.endorsements)) {
        throw new Error(result?.error ?? "Experience content could not be loaded.");
      }
      const nextEntries = cloneEntries(result.content.experience);
      const nextStudio = cloneStudio(result.content.experienceStudio);
      const nextEndorsements = cloneEndorsements(result.content.endorsements);
      setEntries(nextEntries);
      setSavedEntries(cloneEntries(nextEntries));
      setStudio(nextStudio);
      setSavedStudio(cloneStudio(nextStudio));
      setEndorsements(nextEndorsements);
      setSavedEndorsements(cloneEndorsements(nextEndorsements));
      setIsLoaded(true);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Experience content could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => void loadExperience());
  }, [loadExperience]);

  const hasChanges = useMemo(
    () => JSON.stringify(entries) !== JSON.stringify(savedEntries)
      || JSON.stringify(studio) !== JSON.stringify(savedStudio)
      || JSON.stringify(endorsements) !== JSON.stringify(savedEndorsements),
    [entries, savedEntries, studio, savedStudio, endorsements, savedEndorsements]
  );
  useUnsavedChanges(isLoaded && hasChanges);
  const visibleCount = entries.filter((entry) => entry.displayOnSite).length;
  const currentCount = entries.filter((entry) => entry.current).length;
  const filteredEntries = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return entries;
    return entries.filter((entry) =>
      `${entry.role} ${entry.organization} ${entry.type} ${entry.stack.join(" ")}`.toLowerCase().includes(query)
    );
  }, [entries, search]);

  function updateEntry(entryId: string, patch: Partial<ExperienceEntry>) {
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
    const entry: ExperienceEntry = {
      id: createId("experience"),
      role: "",
      organization: "",
      organizationLogoUrl: "",
      period: "",
      location: "",
      type: "Work experience",
      summary: "",
      details: [],
      stack: [],
      current: false,
      displayOnSite: true,
      documents: [],
    };
    setEntries((current) => [...current, entry]);
    setNotice("");
    requestAnimationFrame(() => document.getElementById(`experience-${entry.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }));
  }

  function removeEntry(entryId: string) {
    const entry = entries.find((item) => item.id === entryId);
    if (!entry || !window.confirm(`Remove "${entry.role || "this experience entry"}" from pending changes? Save to confirm removal.`)) return;
    setEntries((current) => current.filter((item) => item.id !== entryId));
    setNotice("");
  }

  function discardChanges() {
    setEntries(cloneEntries(savedEntries));
    setStudio(cloneStudio(savedStudio));
    setEndorsements(cloneEndorsements(savedEndorsements));
    setNotice("Unsaved experience changes were discarded.");
    setError("");
  }

  async function saveAll() {
    if (saving || !isLoaded) return;
    setSaving(true);
    setNotice("");
    setError("");
    let savedSections: string[] = [];
    try {
      const saveSection = async (section: "experience" | "experienceStudio" | "endorsements", data: unknown) => {
        const response = await fetch("/api/admin/cms", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ section, data }),
        });
        const result = (await response.json().catch(() => null)) as ExperienceResponse | null;
        if (response.status === 401) {
          window.location.replace("/admin/login");
          throw new Error("Your admin session expired. Sign in again to continue.");
        }
        if (!response.ok || !result?.ok) {
          throw new Error(result?.error ?? `The ${section} section could not be saved.`);
        }
        savedSections = [...savedSections, section];
      };

      await saveSection("experience", entries);
      setSavedEntries(cloneEntries(entries));
      await saveSection("experienceStudio", studio);
      setSavedStudio(cloneStudio(studio));
      await saveSection("endorsements", endorsements);
      setSavedEndorsements(cloneEndorsements(endorsements));
      setNotice("Experience timeline, highlights, resources, and recommendations saved.");
      setLastSaved(new Date().toLocaleString());
    } catch (saveError) {
      const reason = saveError instanceof Error ? saveError.message : "Experience content could not be saved.";
      setError(savedSections.length ? `Saved ${savedSections.join(" and ")}, but a later section failed. ${reason}` : reason);
    } finally {
      setSaving(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void saveAll();
  }

  function updateMetric(metricId: string, patch: Partial<ExperienceMetric>) {
    setStudio((current) => ({
      ...current,
      metrics: current.metrics.map((metric) => metric.id === metricId ? { ...metric, ...patch } : metric),
    }));
  }

  function updateResource(resourceId: string, patch: Partial<ExperienceResource>) {
    setStudio((current) => ({
      ...current,
      resources: current.resources.map((resource) => resource.id === resourceId ? { ...resource, ...patch } : resource),
    }));
  }

  function updateEndorsement(endorsementId: string, patch: Partial<Endorsement>) {
    setEndorsements((current) => current.map((endorsement) => endorsement.id === endorsementId ? { ...endorsement, ...patch } : endorsement));
    setNotice("");
  }

  return (
    <div className="skills-manager-theme experience-manager-theme">
      <div className="sm-status-strip"><span><i />Portfolio content workspace</span><a href="/" target="_blank" rel="noreferrer">View live site<ArrowUpRight aria-hidden="true" /></a></div>
      <AdminWorkspaceSidebar activeItem="experience" />

      <main className="sm-main">
        <header className="sm-topbar">
          <div className="sm-breadcrumb"><span>Admin</span><span>/</span><strong>Work &amp; Research Experience</strong></div>
          <label className="sm-search"><Search aria-hidden="true" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search roles, organizations, skills" /><span>⌕</span></label>
          <span className="sm-session"><i />Admin session active</span>
        </header>

        <div className="sm-content">
          <form onSubmit={handleSubmit}>
            <div className="sm-page-heading">
              <div><p className="sm-eyebrow">PORTFOLIO MANAGEMENT</p><h1>Experience Manager</h1></div>
              <div className="sm-heading-actions">
                <a className="sm-button sm-button-secondary" href="/experience" target="_blank" rel="noreferrer"><Eye aria-hidden="true" />Preview Experience</a>
                <button className="sm-button sm-button-primary" type="submit" disabled={!isLoaded || saving || !hasChanges}><Save aria-hidden="true" />{saving ? "Saving…" : "Save Changes"}</button>
              </div>
            </div>

            {error && <div className="sm-alert is-error" role="alert"><CircleHelp aria-hidden="true" /><span>{error}</span><button type="button" onClick={() => setError("")} aria-label="Dismiss error"><X aria-hidden="true" /></button></div>}
            {notice && <div className="sm-alert is-success" role="status"><Check aria-hidden="true" /><span>{notice}</span><button type="button" onClick={() => setNotice("")} aria-label="Dismiss message"><X aria-hidden="true" /></button></div>}

            {loading ? (
              <div className="sm-loading" role="status">Loading experience content…</div>
            ) : !isLoaded ? (
              <div className="sm-empty-state">
                <h2>Experience content is unavailable</h2>
                <p>Retry loading before editing so existing content is not overwritten.</p>
                <button type="button" className="sm-button sm-button-secondary" onClick={() => void loadExperience()}>Retry loading</button>
              </div>
            ) : (
              <>
                <section className="sm-section" aria-labelledby="em-overview-heading">
                  <div className="sm-section-title"><span>01 /</span><h2 id="em-overview-heading">Timeline Overview &amp; Highlights</h2></div>
                  <div className="sm-live-metrics">
                    <article><strong>{entries.length}</strong><span>Total entries</span></article>
                    <article><strong>{visibleCount}</strong><span>Visible on site</span></article>
                    <article><strong>{currentCount}</strong><span>Marked current</span></article>
                    <article><strong>{studio.resources.filter((resource) => resource.url).length}</strong><span>Credential resources</span></article>
                  </div>
                  <div className="sm-subsection-heading"><div><h3>Custom highlight metrics</h3><p>Optional factual highlights shown on the public experience page.</p></div></div>
                  <div className="sm-metric-grid">
                    {studio.metrics.map((metric) => (
                      <article className="sm-metric-card" key={metric.id}>
                        <button type="button" className="sm-remove-quiet" onClick={() => setStudio((current) => ({ ...current, metrics: current.metrics.filter((item) => item.id !== metric.id) }))} aria-label={`Remove ${metric.label} highlight`}><X aria-hidden="true" /></button>
                        <label className="sm-field"><span>Value</span><input value={metric.value} onChange={(event) => updateMetric(metric.id, { value: event.target.value })} placeholder="Value" /></label>
                        <label className="sm-field"><span>Label</span><input value={metric.label} onChange={(event) => updateMetric(metric.id, { label: event.target.value })} placeholder="Highlight label" /></label>
                        <input className="sm-metric-detail" value={metric.detail} onChange={(event) => updateMetric(metric.id, { detail: event.target.value })} placeholder="Supporting context" aria-label="Metric detail" />
                      </article>
                    ))}
                    <button type="button" className="sm-add-card" onClick={() => setStudio((current) => ({ ...current, metrics: [...current.metrics, { id: createId("metric"), value: "", label: "", detail: "" }] }))}><Plus aria-hidden="true" />Add highlight metric</button>
                  </div>
                </section>

                <section className="sm-section" aria-labelledby="em-entries-heading">
                  <div className="sm-section-title"><span>02 /</span><h2 id="em-entries-heading">Work &amp; Research Timeline Editor</h2></div>
                  <p className="sm-section-description">Keep the timeline accurate: use impact details and technologies you can verify, and hide drafts instead of removing them.</p>
                  <div className="em-entry-list">
                    {filteredEntries.map((entry) => {
                      const index = entries.findIndex((item) => item.id === entry.id);
                      return (
                        <article className="em-entry-card" id={`experience-${entry.id}`} key={entry.id}>
                          <div className="em-entry-topline">
                            <span className="em-entry-index">{String(index + 1).padStart(2, "0")} / TIMELINE ENTRY</span>
                            <div className="em-entry-actions">
                              <button type="button" className="sm-icon-button" onClick={() => moveEntry(entry.id, -1)} disabled={index === 0} aria-label={`Move ${entry.role || "entry"} up`}><ArrowUp aria-hidden="true" /></button>
                              <button type="button" className="sm-icon-button" onClick={() => moveEntry(entry.id, 1)} disabled={index === entries.length - 1} aria-label={`Move ${entry.role || "entry"} down`}><ArrowDown aria-hidden="true" /></button>
                              <button type="button" className="sm-icon-button is-danger" onClick={() => removeEntry(entry.id)} aria-label={`Remove ${entry.role || "entry"}`}><Trash2 aria-hidden="true" /></button>
                            </div>
                          </div>
                          <div className="em-entry-identity">
                            <div className="em-logo-preview">
                              {entry.organizationLogoUrl ? <Image src={entry.organizationLogoUrl} alt="" width={56} height={56} unoptimized /> : <Briefcase aria-hidden="true" />}
                            </div>
                            <CloudinaryUrlField className="sm-field" label="Organization logo URL" value={entry.organizationLogoUrl} onChange={(organizationLogoUrl) => updateEntry(entry.id, { organizationLogoUrl })} kind="image" placeholder="https://… or /media/logo.png" />
                          </div>
                          <div className="em-fields-grid">
                            <label className="sm-field"><span>Role / position</span><input value={entry.role} onChange={(event) => updateEntry(entry.id, { role: event.target.value })} placeholder="Role or project position" required /></label>
                            <label className="sm-field"><span>Organization / project</span><input value={entry.organization} onChange={(event) => updateEntry(entry.id, { organization: event.target.value })} placeholder="Organization name" required /></label>
                            <label className="sm-field"><span>Period</span><input value={entry.period} onChange={(event) => updateEntry(entry.id, { period: event.target.value })} placeholder="e.g. Jan 2024 – Present" required /></label>
                            <label className="sm-field"><span>Location</span><input value={entry.location} onChange={(event) => updateEntry(entry.id, { location: event.target.value })} placeholder="City, country or Remote" /></label>
                            <label className="sm-field"><span>Experience type</span><input value={entry.type} onChange={(event) => updateEntry(entry.id, { type: event.target.value })} placeholder="Work, project, research, training…" /></label>
                          </div>
                          <label className="sm-field"><span>Summary</span><textarea rows={3} value={entry.summary} onChange={(event) => updateEntry(entry.id, { summary: event.target.value })} placeholder="Concise factual overview" required /></label>
                          <div className="em-fields-grid">
                            <label className="sm-field"><span>Impact / responsibility details (one per line)</span><textarea rows={4} value={entry.details.join("\n")} onChange={(event) => updateEntry(entry.id, { details: event.target.value.split("\n").map((item) => item.trim()).filter(Boolean) })} placeholder={"Describe a responsibility or outcome\nUse only verifiable statements"} /></label>
                            <label className="sm-field"><span>Skills / technologies (one per line)</span><textarea rows={4} value={entry.stack.join("\n")} onChange={(event) => updateEntry(entry.id, { stack: event.target.value.split("\n").map((item) => item.trim()).filter(Boolean) })} placeholder={"Technology or skill\nRelevant tool"} /></label>
                          </div>
                          <div className="em-entry-toggles">
                            <label><input type="checkbox" checked={entry.displayOnSite} onChange={(event) => updateEntry(entry.id, { displayOnSite: event.target.checked })} /><span><strong>Visible on live site</strong><small>Also controls the homepage preview and CV listing.</small></span></label>
                            <label><input type="checkbox" checked={entry.current} onChange={(event) => updateEntry(entry.id, { current: event.target.checked })} /><span><strong>Currently ongoing</strong><small>Use only when this role or activity is still active.</small></span></label>
                          </div>
                          <div className="em-documents">
                            <div className="sm-subsection-heading"><div><h3>Documents &amp; credentials</h3><p>Optional links related to this specific entry.</p></div><button type="button" className="sm-small-button" onClick={() => updateEntry(entry.id, { documents: [...entry.documents, { id: createId("document"), title: "", format: "PDF", url: "" }] })}><Plus aria-hidden="true" />Add document</button></div>
                            {entry.documents.map((document) => (
                              <ResourceEditor key={document.id} resource={document} onChange={(patch) => updateEntry(entry.id, { documents: entry.documents.map((item) => item.id === document.id ? { ...item, ...patch } : item) })} onRemove={() => updateEntry(entry.id, { documents: entry.documents.filter((item) => item.id !== document.id) })} />
                            ))}
                            {entry.documents.length === 0 && <p className="sm-empty-inline">No documents attached to this entry.</p>}
                          </div>
                        </article>
                      );
                    })}
                    {filteredEntries.length === 0 && <div className="sm-empty-state">{entries.length ? "No entries match your search." : "Add a timeline entry to begin."}</div>}
                  </div>
                  <button type="button" className="sm-button sm-button-add em-add-entry" onClick={addEntry}><Plus aria-hidden="true" />Add experience entry</button>
                </section>

                <section className="sm-section" aria-labelledby="em-resources-heading">
                  <div className="sm-section-title"><span>03 /</span><h2 id="em-resources-heading">Credentials &amp; Resource Hub</h2></div>
                  <p className="sm-section-description">These resources appear in the public experience page. Link only files you intend to publish.</p>
                  <div className="sm-resources-grid">
                    {studio.resources.map((resource) => (
                      <ResourceEditor key={resource.id} resource={resource} onChange={(patch) => updateResource(resource.id, patch)} onRemove={() => setStudio((current) => ({ ...current, resources: current.resources.filter((item) => item.id !== resource.id) }))} />
                    ))}
                    <button type="button" className="sm-add-resource-card" onClick={() => setStudio((current) => ({ ...current, resources: [...current.resources, { id: createId("resource"), title: "", format: "PDF", url: "" }] }))}><Plus aria-hidden="true" />Add credential or resource</button>
                  </div>
                </section>

                <section className="sm-section" aria-labelledby="em-endorsements-heading">
                  <div className="sm-section-title"><span>04 /</span><h2 id="em-endorsements-heading">Recommendations &amp; Endorsements</h2></div>
                  <p className="sm-section-description">Recommendations are shown publicly on the homepage and experience page. Publish only with the author&apos;s permission.</p>
                  <div className="em-endorsement-list">
                    {endorsements.map((endorsement) => (
                      <article className="em-endorsement-card" key={endorsement.id}>
                        <div className="em-endorsement-topline"><span>RECOMMENDATION</span><button type="button" className="sm-icon-button is-danger" onClick={() => setEndorsements((current) => current.filter((item) => item.id !== endorsement.id))} aria-label={`Remove recommendation from ${endorsement.name || "person"}`}><Trash2 aria-hidden="true" /></button></div>
                        <div className="em-fields-grid">
                          <label className="sm-field"><span>Name</span><input value={endorsement.name} onChange={(event) => updateEndorsement(endorsement.id, { name: event.target.value })} placeholder="Person's name" /></label>
                          <label className="sm-field"><span>Role</span><input value={endorsement.role} onChange={(event) => updateEndorsement(endorsement.id, { role: event.target.value })} placeholder="Their role" /></label>
                          <label className="sm-field"><span>Organization</span><input value={endorsement.organization} onChange={(event) => updateEndorsement(endorsement.id, { organization: event.target.value })} placeholder="Organization" /></label>
                          <label className="sm-field"><span>Profile URL</span><input type="url" value={endorsement.profileUrl} onChange={(event) => updateEndorsement(endorsement.id, { profileUrl: event.target.value })} placeholder="Optional public profile URL" /></label>
                          <CloudinaryUrlField className="sm-field" label="Avatar URL" value={endorsement.avatarUrl} onChange={(avatarUrl) => updateEndorsement(endorsement.id, { avatarUrl })} kind="image" placeholder="https://… or /media/avatar.png" />
                          <label className="sm-field em-quote-field"><span>Quote</span><textarea rows={3} value={endorsement.quote} onChange={(event) => updateEndorsement(endorsement.id, { quote: event.target.value })} placeholder="Recommendation text" /></label>
                        </div>
                      </article>
                    ))}
                    {endorsements.length === 0 && <p className="sm-empty-inline">No recommendations have been added.</p>}
                    <button type="button" className="sm-add-resource-card" onClick={() => setEndorsements((current) => [...current, { id: createId("endorsement"), name: "", role: "", organization: "", quote: "", profileUrl: "", avatarUrl: "" }])}><Plus aria-hidden="true" />Add recommendation</button>
                  </div>
                </section>

                <section className="sm-save-panel">
                  <div>
                    <span className={`sm-save-state${hasChanges ? " is-dirty" : ""}`}><i />{hasChanges ? "Unsaved changes" : "All changes saved"}</span>
                    <h2>Section 05. Save &amp; Operations</h2>
                    <p>{lastSaved ? `Last saved in this session: ${lastSaved}` : "Saved content appears on the public experience, homepage preview, and CV."}</p>
                  </div>
                  <div className="sm-save-actions">
                    <button type="button" className="sm-button sm-button-secondary" onClick={discardChanges} disabled={!hasChanges}>Discard unsaved changes</button>
                    <button type="submit" className="sm-button sm-button-primary" disabled={saving || !hasChanges}><Save aria-hidden="true" />{saving ? "Saving…" : "Save Experience Changes"}</button>
                  </div>
                </section>
                <p className="em-footer-note"><ShieldCheck aria-hidden="true" />CMS changes are saved securely and are not pushed to GitHub.</p>
              </>
            )}
          </form>
        </div>
      </main>
    </div>
  );
}
