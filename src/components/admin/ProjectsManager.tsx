"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import {
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  Eye,
  FolderKanban,
  Image as ImageIcon,
  ListChecks,
  Plus,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import "@/app/admin/projects/projects-manager.css";
import Image from "next/image";
import AdminWorkspaceSidebar from "@/components/admin/AdminWorkspaceSidebar";
import CloudinaryUrlField from "@/components/admin/CloudinaryUrlField";
import { useUnsavedChanges } from "@/components/admin/UnsavedChangesProvider";

interface ProjectStat {
  id: string;
  value: string;
  label: string;
}

interface ProjectChallenge {
  id: string;
  title: string;
  solution: string;
}

interface ProjectGalleryItem {
  id: string;
  imageUrl: string;
  alt: string;
  caption: string;
}

interface ProjectDocument {
  id: string;
  name: string;
  format: string;
  url: string;
}

interface ProjectDraft {
  id: string;
  slug: string;
  title: string;
  category: string;
  year: string;
  role: string;
  duration: string;
  collaborationLab: string;
  featured: boolean;
  published: boolean;
  summary: string;
  teaserSubtitle: string;
  metric: string;
  problem: string;
  solution: string;
  architecture: string[];
  architectureImageUrl: string;
  architectureCaption: string;
  architectureAlt: string;
  components: string[];
  highlights: string[];
  statistics: ProjectStat[];
  challenges: ProjectChallenge[];
  gallery: ProjectGalleryItem[];
  documents: ProjectDocument[];
  tags: string[];
  githubUrl: string | null;
  liveUrl: string | null;
  thumbnailUrl: string;
  sortOrder: number;
  showPreviousProject: boolean;
  previousProjectSlug: string;
  showNextProject: boolean;
  nextProjectSlug: string;
}

interface CmsResponse {
  ok?: boolean;
  error?: string;
  content?: { projects?: ProjectDraft[] };
}

const EMPTY_PROJECT: Omit<ProjectDraft, "id" | "slug" | "year" | "sortOrder"> = {
  title: "",
  category: "",
  role: "",
  duration: "",
  collaborationLab: "",
  featured: false,
  published: false,
  summary: "",
  teaserSubtitle: "",
  metric: "",
  problem: "",
  solution: "",
  architecture: [],
  architectureImageUrl: "",
  architectureCaption: "",
  architectureAlt: "",
  components: [],
  highlights: [],
  statistics: [],
  challenges: [],
  gallery: [],
  documents: [],
  tags: [],
  githubUrl: "",
  liveUrl: "",
  thumbnailUrl: "",
  showPreviousProject: true,
  previousProjectSlug: "",
  showNextProject: true,
  nextProjectSlug: "",
};

function copyProjects(projects: ProjectDraft[]) {
  return projects.map((project) => ({
    ...project,
    architecture: [...project.architecture],
    components: [...project.components],
    highlights: [...project.highlights],
    tags: [...project.tags],
    statistics: project.statistics.map((item) => ({ ...item })),
    challenges: project.challenges.map((item) => ({ ...item })),
    gallery: project.gallery.map((item) => ({ ...item })),
    documents: project.documents.map((item) => ({ ...item })),
  }));
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function createId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function TextField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: "text" | "url";
  hint?: string;
}) {
  return (
    <label className="pm-field">
      <span>{label}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
      />
      {hint && <small>{hint}</small>}
    </label>
  );
}

function TextAreaField({
  label,
  value,
  onChange,
  placeholder,
  rows = 4,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  hint?: string;
}) {
  return (
    <label className="pm-field">
      <span>{label}</span>
      <textarea
        rows={rows}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
      />
      {hint && <small>{hint}</small>}
    </label>
  );
}

function ListField({
  label,
  values,
  onChange,
  placeholder,
  hint,
}: {
  label: string;
  values: string[];
  onChange: (values: string[]) => void;
  placeholder: string;
  hint?: string;
}) {
  return (
    <TextAreaField
      label={label}
      value={values.join("\n")}
      onChange={(value) => onChange(value.split(/\r?\n/))}
      placeholder={placeholder}
      rows={5}
      hint={hint ?? "Use one item per line."}
    />
  );
}

function Toggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="pm-toggle">
      <span className="pm-toggle-copy">
        <strong>{label}</strong>
        <small>{description}</small>
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span aria-hidden="true" className="pm-toggle-track"><i /></span>
    </label>
  );
}

function TagEditor({
  values,
  onChange,
}: {
  values: string[];
  onChange: (values: string[]) => void;
}) {
  const [value, setValue] = useState("");

  function addTag() {
    const tag = value.trim();
    if (!tag || values.some((current) => current.toLowerCase() === tag.toLowerCase())) {
      setValue("");
      return;
    }
    onChange([...values, tag]);
    setValue("");
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addTag();
    }
  }

  return (
    <div className="pm-tag-editor">
      <span className="pm-field-label">Technology stack</span>
      <div className="pm-tag-list">
        {values.map((tag, index) => (
          <span className="pm-tag" key={`${tag}-${index}`}>
            {tag}
            <button type="button" onClick={() => onChange(values.filter((_, itemIndex) => itemIndex !== index))} aria-label={`Remove ${tag}`}>
              <X aria-hidden="true" />
            </button>
          </span>
        ))}
        {values.length === 0 && <span className="pm-inline-hint">No technologies added yet.</span>}
      </div>
      <div className="pm-tag-entry">
        <input
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Add a technology"
          aria-label="Add technology"
        />
        <button type="button" onClick={addTag}><Plus aria-hidden="true" /> Add</button>
      </div>
      <small>Press Enter or comma to add each item.</small>
    </div>
  );
}

function EditorSection({
  number,
  title,
  description,
  children,
}: {
  number: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="pm-card pm-editor-section">
      <div className="pm-section-heading">
        <span className="pm-section-number">{number}</span>
        <div><h2>{title}</h2><p>{description}</p></div>
        <ChevronDown aria-hidden="true" />
      </div>
      <div className="pm-section-body">{children}</div>
    </section>
  );
}

export default function ProjectsManager() {
  const [projects, setProjects] = useState<ProjectDraft[]>([]);
  const [savedProjects, setSavedProjects] = useState<ProjectDraft[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [lastSaved, setLastSaved] = useState("");
  const [search, setSearch] = useState("");

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/cms", { cache: "no-store" });
      const result = (await response.json().catch(() => null)) as CmsResponse | null;
      if (response.status === 401) {
        window.location.replace("/admin/login");
        return;
      }
      const loaded = result?.content?.projects;
      if (!response.ok || !Array.isArray(loaded)) {
        throw new Error(result?.error ?? "Project content could not be loaded.");
      }
      const normalized = copyProjects(loaded);
      setProjects(normalized);
      setSavedProjects(copyProjects(normalized));
      setSelectedId((current) => normalized.some((project) => project.id === current) ? current : normalized[0]?.id ?? "");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Project content could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => void loadProjects());
  }, [loadProjects]);

  const selectedProject = projects.find((project) => project.id === selectedId) ?? null;
  const hasChanges = useMemo(
    () => JSON.stringify(projects) !== JSON.stringify(savedProjects),
    [projects, savedProjects]
  );
  useUnsavedChanges(!loading && hasChanges);
  const filteredProjects = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return projects;
    return projects.filter((project) =>
      `${project.title} ${project.category} ${project.slug}`.toLowerCase().includes(query)
    );
  }, [projects, search]);

  function updateProject(patch: Partial<ProjectDraft>) {
    if (!selectedId) return;
    setProjects((current) =>
      current.map((project) => project.id === selectedId ? { ...project, ...patch } : project)
    );
    setNotice("");
  }

  function updateProjectSlug(value: string) {
    if (!selectedId || !selectedProject) return;
    const slug = slugify(value);
    const previousSlug = selectedProject.slug;
    setProjects((current) => current.map((project) => {
      if (project.id === selectedId) return { ...project, slug };
      return {
        ...project,
        previousProjectSlug: project.previousProjectSlug === previousSlug ? slug : project.previousProjectSlug,
        nextProjectSlug: project.nextProjectSlug === previousSlug ? slug : project.nextProjectSlug,
      };
    }));
    setNotice("");
  }

  function addProject() {
    const id = createId("project");
    const year = String(new Date().getFullYear());
    const baseSlug = "new-project";
    let slug = baseSlug;
    let suffix = 2;
    while (projects.some((project) => project.slug === slug)) {
      slug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }
    const project: ProjectDraft = {
      ...EMPTY_PROJECT,
      id,
      slug,
      year,
      sortOrder: projects.length,
      architecture: [],
      components: [],
      highlights: [],
      statistics: [],
      challenges: [],
      gallery: [],
      documents: [],
      tags: [],
    };
    setProjects((current) => [...current, project]);
    setSelectedId(id);
    setNotice("");
    setError("");
  }

  function removeProject() {
    if (!selectedProject) return;
    const confirmed = window.confirm(`Remove "${selectedProject.title || "this project"}" from the pending project list? Save changes to confirm the removal.`);
    if (!confirmed) return;
    const remaining = projects
      .filter((project) => project.id !== selectedProject.id)
      .map((project) => ({
        ...project,
        previousProjectSlug: project.previousProjectSlug === selectedProject.slug ? "" : project.previousProjectSlug,
        nextProjectSlug: project.nextProjectSlug === selectedProject.slug ? "" : project.nextProjectSlug,
      }));
    setProjects(remaining);
    setSelectedId(remaining[0]?.id ?? "");
    setNotice("");
  }

  function discardChanges() {
    setProjects(copyProjects(savedProjects));
    setSelectedId((current) => savedProjects.some((project) => project.id === current) ? current : savedProjects[0]?.id ?? "");
    setNotice("Unsaved changes were discarded.");
    setError("");
  }

  async function persistProjects() {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/cms", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: "projects", data: projects }),
      });
      const result = (await response.json().catch(() => null)) as CmsResponse | null;
      if (response.status === 401) {
        window.location.replace("/admin/login");
        return;
      }
      if (!response.ok || !result?.ok) {
        throw new Error(result?.error ?? "Project changes could not be saved.");
      }
      const normalized = result.content?.projects ? copyProjects(result.content.projects) : copyProjects(projects);
      setProjects(normalized);
      setSavedProjects(copyProjects(normalized));
      setNotice("Project changes saved successfully.");
      setLastSaved(new Date().toLocaleString());
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Project changes could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  function saveProjects(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void persistProjects();
  }

  function generateSlug() {
    const base = slugify(selectedProject?.title ?? "");
    if (!base) return;
    const uniqueSlug = (candidate: string) => projects.every(
      (project) => project.id === selectedId || project.slug !== candidate
    );
    let slug = base;
    let suffix = 2;
    while (!uniqueSlug(slug)) {
      slug = `${base}-${suffix}`;
      suffix += 1;
    }
    updateProjectSlug(slug);
  }

  return (
    <div className="projects-manager-theme">
      <AdminWorkspaceSidebar activeItem="projects" />

      <main className="pm-main">
        <header className="pm-topbar">
          <div className="pm-breadcrumb"><span>Workspace</span><span aria-hidden="true">/</span><strong>Projects CMS</strong></div>
          <div className="pm-topbar-status"><span><i />Portfolio active</span><b>BS</b></div>
        </header>

        <div className="pm-content">
          <div className="pm-page-heading">
            <div>
              <p className="pm-eyebrow">PORTFOLIO MANAGEMENT / CONTENT STUDIO</p>
              <h1>Project Manager <span>&amp;</span> Case Study Editor</h1>
              <p>Manage project details, case-study content, media and public visibility in one workspace.</p>
            </div>
            <button type="button" className="pm-button pm-button-primary" onClick={addProject}>
              <Plus aria-hidden="true" />New project
            </button>
          </div>

          <div className="pm-profile-strip">
            <span className="pm-profile-orb">BS</span>
            <p><strong>Bigyan Sanjyal</strong><span>Project content workspace</span></p>
            <span className="pm-strip-divider" />
            <span className="pm-strip-status"><i />CMS connected</span>
            <span className="pm-strip-spacer" />
            <span className="pm-strip-note"><ShieldCheck aria-hidden="true" />Changes are validated before publishing</span>
          </div>

          {error && <div className="pm-alert is-error" role="alert"><CircleHelp aria-hidden="true" /><span>{error}</span><button type="button" onClick={() => setError("")} aria-label="Dismiss error"><X aria-hidden="true" /></button></div>}
          {notice && <div className="pm-alert is-success" role="status"><Check aria-hidden="true" /><span>{notice}</span><button type="button" onClick={() => setNotice("")} aria-label="Dismiss message"><X aria-hidden="true" /></button></div>}

          {loading ? (
            <div className="pm-loading" role="status">Loading project records…</div>
          ) : (
            <div className="pm-workspace">
              <section className="pm-project-rail" aria-label="Project selection">
                <div className="pm-rail-heading">
                  <div><p>PROJECTS</p><h2>All projects <span>{projects.length}</span></h2></div>
                  <button type="button" className="pm-icon-button" onClick={addProject} aria-label="Add a project"><Plus aria-hidden="true" /></button>
                </div>
                <label className="pm-search">
                  <span className="pm-sr-only">Search projects</span>
                  <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search projects..." />
                  <span aria-hidden="true">⌕</span>
                </label>
                <div className="pm-project-list">
                  {filteredProjects.map((project) => (
                    <button
                      type="button"
                      key={project.id}
                      className={`pm-project-option${project.id === selectedId ? " is-selected" : ""}`}
                      onClick={() => { setSelectedId(project.id); setNotice(""); setError(""); }}
                    >
                      <span className="pm-project-thumb">{project.thumbnailUrl ? <Image src={project.thumbnailUrl} alt="" width={100} height={100} unoptimized /> : <FolderKanban aria-hidden="true" />}</span>
                      <span className="pm-project-option-copy"><strong>{project.title || "Untitled project"}</strong><small>{project.category || "Uncategorized"} <i>·</i> {project.year}</small><span className={`pm-project-state${project.published ? " is-published" : ""}`}><i />{project.published ? "Published" : "Draft"}</span></span>
                      {project.featured && <Sparkles className="pm-featured-icon" aria-label="Featured project" />}
                    </button>
                  ))}
                  {filteredProjects.length === 0 && <p className="pm-no-projects">{projects.length ? "No projects match your search." : "Create your first project to get started."}</p>}
                </div>
                <div className="pm-rail-footer"><span><i />{projects.filter((project) => project.published).length} published</span><span>{projects.filter((project) => !project.published).length} drafts</span></div>
              </section>

              {selectedProject ? (
                <form className="pm-editor" onSubmit={(event) => void saveProjects(event)}>
                  <div className="pm-editor-top">
                    <div className="pm-editor-title">
                      <div className="pm-editor-breadcrumb"><span>PROJECTS</span><span>/</span><strong>{selectedProject.title || "New project"}</strong></div>
                      <h2>{selectedProject.title || "Untitled project"}</h2>
                      <p>Update project information and its public case study.</p>
                    </div>
                    <div className="pm-editor-actions">
                      <a
                        className={`pm-button pm-button-secondary${selectedProject.published ? "" : " is-disabled"}`}
                        href={selectedProject.published ? `/projects/${encodeURIComponent(selectedProject.slug)}` : undefined}
                        target={selectedProject.published ? "_blank" : undefined}
                        rel={selectedProject.published ? "noreferrer" : undefined}
                        aria-disabled={!selectedProject.published}
                        onClick={(event) => { if (!selectedProject.published) event.preventDefault(); }}
                      >
                        <Eye aria-hidden="true" />Preview
                      </a>
                      <button type="submit" className="pm-button pm-button-primary" disabled={saving || !hasChanges}>
                        <Save aria-hidden="true" />{saving ? "Saving…" : "Save changes"}
                      </button>
                    </div>
                  </div>

                  <div className="pm-status-row">
                    <Toggle
                      label="Publish project"
                      description="Make this case study visible on your website."
                      checked={selectedProject.published}
                      onChange={(published) => updateProject({ published })}
                    />
                    <Toggle
                      label="Feature on portfolio"
                      description="Highlight this project in featured project sections."
                      checked={selectedProject.featured}
                      onChange={(featured) => updateProject({ featured })}
                    />
                  </div>

                  <EditorSection number="01" title="Project identity & metadata" description="Set the project title, URL, category and cover media.">
                    <div className="pm-form-grid">
                      <TextField label="Project title" value={selectedProject.title} onChange={(title) => updateProject({ title })} placeholder="Project name" />
                      <div className="pm-slug-field">
                        <TextField label="Project URL slug" value={selectedProject.slug} onChange={updateProjectSlug} placeholder="project-url" hint={`/projects/${selectedProject.slug}`} />
                        <button type="button" className="pm-small-button" onClick={generateSlug}>Generate from title</button>
                      </div>
                      <TextField label="Category / domain" value={selectedProject.category} onChange={(category) => updateProject({ category })} placeholder="Web application" />
                      <TextField label="Year" value={selectedProject.year} onChange={(year) => updateProject({ year })} placeholder="2025" />
                      <TextField label="Your role" value={selectedProject.role} onChange={(role) => updateProject({ role })} placeholder="Full-stack developer" />
                      <TextField label="Duration" value={selectedProject.duration} onChange={(duration) => updateProject({ duration })} placeholder="e.g. 3 months" />
                      <TextField label="Collaboration / lab" value={selectedProject.collaborationLab} onChange={(collaborationLab) => updateProject({ collaborationLab })} placeholder="Team or institution (optional)" />
                      <CloudinaryUrlField className="pm-field" label="Cover image URL" value={selectedProject.thumbnailUrl} onChange={(thumbnailUrl) => updateProject({ thumbnailUrl })} kind="image" placeholder="https://… or /images/cover.webp" hint="You can upload an image or enter a URL." />
                      <TextField label="Live project URL" value={selectedProject.liveUrl ?? ""} onChange={(liveUrl) => updateProject({ liveUrl })} placeholder="https://…" type="url" />
                      <TextField label="GitHub repository URL" value={selectedProject.githubUrl ?? ""} onChange={(githubUrl) => updateProject({ githubUrl })} placeholder="https://github.com/…" type="url" />
                    </div>
                    <TagEditor values={selectedProject.tags} onChange={(tags) => updateProject({ tags })} />
                  </EditorSection>

                  <EditorSection number="02" title="Executive summary & key statistics" description="Explain the work clearly without adding unsupported claims.">
                    <div className="pm-form-grid">
                      <TextField label="Short subtitle" value={selectedProject.teaserSubtitle} onChange={(teaserSubtitle) => updateProject({ teaserSubtitle })} placeholder="Optional one-line project context" />
                      <TextField label="Project status / metric" value={selectedProject.metric} onChange={(metric) => updateProject({ metric })} placeholder="Accurate status or outcome" />
                    </div>
                    <TextAreaField label="Project summary" value={selectedProject.summary} onChange={(summary) => updateProject({ summary })} placeholder="Describe the project and its purpose." rows={4} />
                    <div className="pm-form-grid">
                      <TextAreaField label="Problem / context" value={selectedProject.problem} onChange={(problem) => updateProject({ problem })} placeholder="What problem or need does this project address?" />
                      <TextAreaField label="Solution / contribution" value={selectedProject.solution} onChange={(solution) => updateProject({ solution })} placeholder="Describe your solution and contribution." />
                    </div>
                    <div className="pm-repeat-heading"><div><h3>Key statistics</h3><p>Optional factual metrics displayed in the public case study.</p></div><button type="button" className="pm-small-button" onClick={() => updateProject({ statistics: [...selectedProject.statistics, { id: createId("stat"), value: "", label: "" }] })}><Plus aria-hidden="true" />Add metric</button></div>
                    {selectedProject.statistics.map((stat, index) => (
                      <div className="pm-repeat-row pm-stat-row" key={stat.id}>
                        <span className="pm-row-index">{String(index + 1).padStart(2, "0")}</span>
                        <TextField label="Value" value={stat.value} onChange={(value) => updateProject({ statistics: selectedProject.statistics.map((item) => item.id === stat.id ? { ...item, value } : item) })} placeholder="Value" />
                        <TextField label="Label" value={stat.label} onChange={(label) => updateProject({ statistics: selectedProject.statistics.map((item) => item.id === stat.id ? { ...item, label } : item) })} placeholder="What it measures" />
                        <button type="button" className="pm-delete-button" onClick={() => updateProject({ statistics: selectedProject.statistics.filter((item) => item.id !== stat.id) })} aria-label="Remove statistic"><Trash2 aria-hidden="true" /></button>
                      </div>
                    ))}
                    {selectedProject.statistics.length === 0 && <p className="pm-empty-inline">No statistics added. Existing project details remain available.</p>}
                  </EditorSection>

                  <EditorSection number="03" title="Architecture & workflow" description="Document system stages, important components and implementation details.">
                    <div className="pm-form-grid">
                      <CloudinaryUrlField className="pm-field" label="Architecture image URL" value={selectedProject.architectureImageUrl} onChange={(architectureImageUrl) => updateProject({ architectureImageUrl })} kind="image" placeholder="https://… or /images/diagram.png" type="url" />
                      <TextField label="Image alt text" value={selectedProject.architectureAlt} onChange={(architectureAlt) => updateProject({ architectureAlt })} placeholder="Describe the diagram" />
                    </div>
                    <TextField label="Architecture image caption" value={selectedProject.architectureCaption} onChange={(architectureCaption) => updateProject({ architectureCaption })} placeholder="Optional caption" />
                    <div className="pm-media-note"><ImageIcon aria-hidden="true" /><span>Upload an image here or choose a saved URL from the Global Media Vault.</span></div>
                    <div className="pm-form-grid">
                      <ListField label="Architecture / workflow stages" values={selectedProject.architecture} onChange={(architecture) => updateProject({ architecture })} placeholder={"Planning\nImplementation\nTesting"} />
                      <ListField label="Core components" values={selectedProject.components} onChange={(components) => updateProject({ components })} placeholder={"Frontend application\nAPI and services\nData storage"} />
                    </div>
                    <ListField label="Technical highlights" values={selectedProject.highlights} onChange={(highlights) => updateProject({ highlights })} placeholder={"One implementation highlight per line"} />
                    <div className="pm-repeat-heading"><div><h3>Project documents</h3><p>Optional reports, documentation or downloadable resources.</p></div><button type="button" className="pm-small-button" onClick={() => updateProject({ documents: [...selectedProject.documents, { id: createId("document"), name: "", format: "PDF", url: "" }] })}><Plus aria-hidden="true" />Add document</button></div>
                    {selectedProject.documents.map((document, index) => (
                      <div className="pm-document-row" key={document.id}>
                        <span className="pm-row-index">{String(index + 1).padStart(2, "0")}</span>
                        <TextField label="Document name" value={document.name} onChange={(name) => updateProject({ documents: selectedProject.documents.map((item) => item.id === document.id ? { ...item, name } : item) })} placeholder="Project report" />
                        <TextField label="Format" value={document.format} onChange={(format) => updateProject({ documents: selectedProject.documents.map((item) => item.id === document.id ? { ...item, format } : item) })} placeholder="PDF" />
                        <CloudinaryUrlField className="pm-field" label="Document URL" value={document.url} onChange={(url) => updateProject({ documents: selectedProject.documents.map((item) => item.id === document.id ? { ...item, url } : item) })} kind="document" placeholder="https://… or /documents/report.pdf" type="url" />
                        <button type="button" className="pm-delete-button" onClick={() => updateProject({ documents: selectedProject.documents.filter((item) => item.id !== document.id) })} aria-label="Remove document"><Trash2 aria-hidden="true" /></button>
                      </div>
                    ))}
                  </EditorSection>

                  <EditorSection number="04" title="Challenges & breakthroughs" description="Pair each project challenge with the approach used to address it.">
                    <div className="pm-repeat-heading"><div><h3>Challenge cards</h3><p>These will be shown as context and contribution on the public page.</p></div><button type="button" className="pm-small-button" onClick={() => updateProject({ challenges: [...selectedProject.challenges, { id: createId("challenge"), title: "", solution: "" }] })}><Plus aria-hidden="true" />Add challenge</button></div>
                    {selectedProject.challenges.map((challenge, index) => (
                      <div className="pm-challenge-card" key={challenge.id}>
                        <div className="pm-repeat-card-heading"><span>CHALLENGE {String(index + 1).padStart(2, "0")}</span><button type="button" className="pm-delete-button" onClick={() => updateProject({ challenges: selectedProject.challenges.filter((item) => item.id !== challenge.id) })} aria-label="Remove challenge"><Trash2 aria-hidden="true" /></button></div>
                        <TextField label="Challenge title" value={challenge.title} onChange={(title) => updateProject({ challenges: selectedProject.challenges.map((item) => item.id === challenge.id ? { ...item, title } : item) })} placeholder="Describe the challenge" />
                        <TextAreaField label="Approach / breakthrough" value={challenge.solution} onChange={(solution) => updateProject({ challenges: selectedProject.challenges.map((item) => item.id === challenge.id ? { ...item, solution } : item) })} placeholder="Explain how you addressed it." rows={3} />
                      </div>
                    ))}
                    {selectedProject.challenges.length === 0 && <p className="pm-empty-inline">No challenge cards added.</p>}
                  </EditorSection>

                  <EditorSection number="05" title="Interactive tour & gallery" description="Add screenshots or images that illustrate the project.">
                    <div className="pm-repeat-heading"><div><h3>Gallery images</h3><p>Use meaningful alt text for accessibility.</p></div><button type="button" className="pm-small-button" onClick={() => updateProject({ gallery: [...selectedProject.gallery, { id: createId("gallery"), imageUrl: "", alt: "", caption: "" }] })}><Plus aria-hidden="true" />Add image</button></div>
                    {selectedProject.gallery.map((item, index) => (
                      <div className="pm-gallery-item" key={item.id}>
                        <div className="pm-gallery-preview">{item.imageUrl ? <Image src={item.imageUrl} alt="" width={360} height={240} unoptimized /> : <ImageIcon aria-hidden="true" />}</div>
                        <div className="pm-gallery-fields">
                          <div className="pm-repeat-card-heading"><span>GALLERY IMAGE {String(index + 1).padStart(2, "0")}</span><button type="button" className="pm-delete-button" onClick={() => updateProject({ gallery: selectedProject.gallery.filter((image) => image.id !== item.id) })} aria-label="Remove gallery image"><Trash2 aria-hidden="true" /></button></div>
                          <CloudinaryUrlField className="pm-field" label="Image URL" value={item.imageUrl} onChange={(imageUrl) => updateProject({ gallery: selectedProject.gallery.map((image) => image.id === item.id ? { ...image, imageUrl } : image) })} kind="image" placeholder="https://… or /images/gallery.webp" type="url" />
                          <TextField label="Alt text" value={item.alt} onChange={(alt) => updateProject({ gallery: selectedProject.gallery.map((image) => image.id === item.id ? { ...image, alt } : image) })} placeholder="Describe the image" />
                          <TextField label="Caption" value={item.caption} onChange={(caption) => updateProject({ gallery: selectedProject.gallery.map((image) => image.id === item.id ? { ...image, caption } : image) })} placeholder="Optional caption" />
                        </div>
                      </div>
                    ))}
                    {selectedProject.gallery.length === 0 && <p className="pm-empty-inline">No gallery images added. Add image URLs from the media library.</p>}
                  </EditorSection>

                  <EditorSection number="06" title="Previous & next project navigation" description="Choose which case studies appear as related links.">
                    <div className="pm-form-grid pm-navigation-grid">
                      <Toggle label="Show previous project" description="Display the previous project card." checked={selectedProject.showPreviousProject} onChange={(showPreviousProject) => updateProject({ showPreviousProject })} />
                      <label className="pm-field"><span>Previous project</span><select value={selectedProject.previousProjectSlug} onChange={(event) => updateProject({ previousProjectSlug: event.target.value })}><option value="">Automatic order</option>{projects.filter((project) => project.id !== selectedId).map((project) => <option value={project.slug} key={project.id}>{project.title || project.slug}</option>)}</select></label>
                      <Toggle label="Show next project" description="Display the next project card." checked={selectedProject.showNextProject} onChange={(showNextProject) => updateProject({ showNextProject })} />
                      <label className="pm-field"><span>Next project</span><select value={selectedProject.nextProjectSlug} onChange={(event) => updateProject({ nextProjectSlug: event.target.value })}><option value="">Automatic order</option>{projects.filter((project) => project.id !== selectedId).map((project) => <option value={project.slug} key={project.id}>{project.title || project.slug}</option>)}</select></label>
                    </div>
                    <div className="pm-order-row"><span><ListChecks aria-hidden="true" />Portfolio ordering</span><label className="pm-field"><span>Sort order</span><input type="number" min="0" max="10000" value={selectedProject.sortOrder} onChange={(event) => updateProject({ sortOrder: Number(event.target.value) })} /></label></div>
                  </EditorSection>

                  <section className="pm-save-panel">
                    <div className="pm-save-panel-copy">
                      <span className={`pm-save-indicator${hasChanges ? " is-dirty" : ""}`}><i />{hasChanges ? "Unsaved changes" : "All changes saved"}</span>
                      <h2>Revision history &amp; save operations</h2>
                      <p>{lastSaved ? `Last saved in this session: ${lastSaved}` : "Your edits are not public until you save them. Publishing controls visibility."}</p>
                      <div className="pm-history-note">
                        <Clock3 aria-hidden="true" />
                        <span><strong>Revision history</strong><small>Previous snapshots aren&apos;t stored; the CMS keeps the latest saved project record.</small></span>
                      </div>
                    </div>
                    <div className="pm-save-panel-actions">
                      <button type="button" className="pm-button pm-button-danger" onClick={removeProject} disabled={!selectedProject}><Trash2 aria-hidden="true" />Remove project</button>
                      <button type="button" className="pm-button pm-button-secondary" onClick={discardChanges} disabled={!hasChanges}>Discard edits</button>
                      <button type="submit" className="pm-button pm-button-primary" disabled={saving || !hasChanges}><Save aria-hidden="true" />{saving ? "Saving…" : "Save project changes"}</button>
                    </div>
                  </section>
                </form>
              ) : (
                <section className="pm-empty-editor">
                  <FolderKanban aria-hidden="true" />
                  <h2>No project selected</h2>
                  <p>Add a project to begin creating a case study.</p>
                  <div className="pm-empty-actions">
                    <button type="button" className="pm-button pm-button-primary" onClick={addProject}><Plus aria-hidden="true" />Create project</button>
                    {hasChanges && (
                      <>
                        <button type="button" className="pm-button pm-button-secondary" onClick={discardChanges}>Discard edits</button>
                        <button type="button" className="pm-button pm-button-primary" onClick={() => void persistProjects()} disabled={saving}><Save aria-hidden="true" />{saving ? "Saving…" : "Save project list"}</button>
                      </>
                    )}
                  </div>
                </section>
              )}
            </div>
          )}

          <footer className="pm-footer"><span><ShieldCheck aria-hidden="true" />Authenticated content studio</span><span><Clock3 aria-hidden="true" />Autosave is off — save changes explicitly</span></footer>
        </div>
      </main>
    </div>
  );
}
