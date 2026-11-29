"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  Eye,
  FileText,
  Image as ImageIcon,
  Plus,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import "@/app/admin/skills/skills-manager.css";
import AdminWorkspaceSidebar from "@/components/admin/AdminWorkspaceSidebar";
import CloudinaryUrlField from "@/components/admin/CloudinaryUrlField";
import { isUnmodifiedNavigationClick, useUnsavedChanges } from "@/components/admin/UnsavedChangesProvider";
import {
  clearAdminInternalNavigation,
  markAdminInternalNavigation,
} from "@/components/admin/AdminSessionLifecycle";

interface SkillItem {
  id: string;
  name: string;
  level: string;
  description: string;
  logoUrl: string;
}

interface SkillResource {
  id: string;
  title: string;
  format: string;
  url: string;
}

interface SkillCategory {
  id: string;
  title: string;
  skills: string[];
  items: SkillItem[];
  attachments: SkillResource[];
}

interface SkillMetric {
  id: string;
  value: string;
  label: string;
  detail: string;
}

interface RadarAxis {
  id: string;
  label: string;
  value: number | null;
}

interface SkillStudio {
  metrics: SkillMetric[];
  radar: RadarAxis[];
  resources: SkillResource[];
}

interface SkillResponse {
  ok?: boolean;
  error?: string;
  content?: {
    skills?: SkillCategory[];
    skillStudio?: SkillStudio;
  };
}

const EMPTY_STUDIO: SkillStudio = {
  metrics: [],
  radar: [],
  resources: [],
};

const LEVELS = ["", "Learning", "Familiar", "Working knowledge", "Proficient", "Advanced", "Expert"];

function createId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function cloneStudio(studio: SkillStudio): SkillStudio {
  return {
    metrics: studio.metrics.map((metric) => ({ ...metric })),
    radar: studio.radar.map((axis) => ({ ...axis })),
    resources: studio.resources.map((resource) => ({ ...resource })),
  };
}

function hydrateCategories(categories: SkillCategory[]): SkillCategory[] {
  return categories.map((category) => {
    const items = category.items.map((item) => ({ ...item }));
    const knownNames = new Set(items.map((item) => item.name.toLowerCase()));
    category.skills.forEach((name, index) => {
      if (name.trim() && !knownNames.has(name.toLowerCase())) {
        items.push({
          id: `${category.id}-legacy-${index + 1}`,
          name,
          level: "",
          description: "",
          logoUrl: "",
        });
      }
    });
    return {
      ...category,
      skills: [...category.skills],
      items,
      attachments: category.attachments.map((resource) => ({ ...resource })),
    };
  });
}

function MetricInput({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <label className="sm-field">
      <span>{label}</span>
      <input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
    </label>
  );
}

function ResourceFields({
  resource,
  onChange,
  onRemove,
}: {
  resource: SkillResource;
  onChange: (patch: Partial<SkillResource>) => void;
  onRemove: () => void;
}) {
  return (
    <div className="sm-resource-edit">
      <span className="sm-resource-icon"><FileText aria-hidden="true" /></span>
      <label className="sm-field"><span>Resource title</span><input value={resource.title} onChange={(event) => onChange({ title: event.target.value })} placeholder="Course certificate or reference" /></label>
      <label className="sm-field"><span>Format</span><input value={resource.format} onChange={(event) => onChange({ format: event.target.value })} placeholder="PDF" /></label>
      <CloudinaryUrlField className="sm-field" label="Resource URL" value={resource.url} onChange={(url) => onChange({ url })} kind="document" type="url" />
      <button type="button" className="sm-icon-button is-danger" onClick={onRemove} aria-label={`Remove ${resource.title || "resource"}`}><Trash2 aria-hidden="true" /></button>
    </div>
  );
}

export default function SkillsManager() {
  const [categories, setCategories] = useState<SkillCategory[]>([]);
  const [savedCategories, setSavedCategories] = useState<SkillCategory[]>([]);
  const [studio, setStudio] = useState<SkillStudio>(EMPTY_STUDIO);
  const [savedStudio, setSavedStudio] = useState<SkillStudio>(EMPTY_STUDIO);
  const [loading, setLoading] = useState(true);
  const [isLoaded, setIsLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [lastSaved, setLastSaved] = useState("");

  const loadSkills = useCallback(async () => {
    setLoading(true);
    setIsLoaded(false);
    setError("");
    try {
      const response = await fetch("/api/admin/cms", { cache: "no-store" });
      const result = (await response.json().catch(() => null)) as SkillResponse | null;
      if (response.status === 401) {
        window.location.replace("/admin/login");
        return;
      }
      if (!response.ok || !Array.isArray(result?.content?.skills) || !result.content.skillStudio) {
        throw new Error(result?.error ?? "Skills content could not be loaded.");
      }
      const nextCategories = hydrateCategories(result.content.skills);
      const nextStudio = cloneStudio(result.content.skillStudio);
      setCategories(nextCategories);
      setSavedCategories(hydrateCategories(nextCategories));
      setStudio(nextStudio);
      setSavedStudio(cloneStudio(nextStudio));
      setIsLoaded(true);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Skills content could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => void loadSkills());
  }, [loadSkills]);

  const hasChanges = useMemo(
    () => JSON.stringify(categories) !== JSON.stringify(savedCategories)
      || JSON.stringify(studio) !== JSON.stringify(savedStudio),
    [categories, savedCategories, studio, savedStudio]
  );
  const { confirmNavigation } = useUnsavedChanges(isLoaded && hasChanges);
  const skillCount = categories.reduce((total, category) => total + category.items.length, 0);
  const ratedCount = studio.radar.filter((axis) => axis.value !== null).length;
  const filteredCategories = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return categories;
    return categories.filter((category) =>
      `${category.title} ${category.items.map((item) => item.name).join(" ")}`.toLowerCase().includes(query)
    );
  }, [categories, search]);

  function updateCategory(categoryId: string, patch: Partial<SkillCategory>) {
    setCategories((current) => current.map((category) =>
      category.id === categoryId ? { ...category, ...patch } : category
    ));
    setNotice("");
  }

  function updateCategoryTitle(categoryId: string, title: string) {
    const currentCategory = categories.find((category) => category.id === categoryId);
    updateCategory(categoryId, { title });
    if (currentCategory) {
      setStudio((current) => ({
        ...current,
        radar: current.radar.map((axis) =>
          axis.label === currentCategory.title ? { ...axis, label: title } : axis
        ),
      }));
    }
  }

  function updateSkillItem(categoryId: string, itemId: string, patch: Partial<SkillItem>) {
    const category = categories.find((item) => item.id === categoryId);
    if (!category) return;
    const items = category.items.map((item) => item.id === itemId ? { ...item, ...patch } : item);
    updateCategory(categoryId, { items, skills: items.map((item) => item.name) });
  }

  function moveSkillItem(categoryId: string, itemId: string, direction: -1 | 1) {
    const category = categories.find((item) => item.id === categoryId);
    if (!category) return;
    const index = category.items.findIndex((item) => item.id === itemId);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= category.items.length) return;
    const items = [...category.items];
    [items[index], items[target]] = [items[target], items[index]];
    updateCategory(categoryId, { items, skills: items.map((item) => item.name) });
  }

  function addCategory() {
    const id = createId("skill-category");
    const category: SkillCategory = { id, title: "New category", skills: [], items: [], attachments: [] };
    setCategories((current) => [...current, category]);
    setStudio((current) => ({ ...current, radar: [...current.radar, { id: createId("axis"), label: category.title, value: null }] }));
    setNotice("");
  }

  function addSkillItem() {
    const category = categories[0];
    if (!category) {
      const id = createId("skill-category");
      const item: SkillItem = { id: createId("skill"), name: "", level: "", description: "", logoUrl: "" };
      setCategories([{ id, title: "New category", skills: [""], items: [item], attachments: [] }]);
      setStudio((current) => ({ ...current, radar: [...current.radar, { id: createId("axis"), label: "New category", value: null }] }));
      return;
    }
    updateCategory(category.id, {
      items: [...category.items, { id: createId("skill"), name: "", level: "", description: "", logoUrl: "" }],
      skills: [...category.skills, ""],
    });
    document.getElementById("sm-skill-items")?.scrollIntoView({ behavior: "smooth" });
  }

  function removeCategory(categoryId: string) {
    const category = categories.find((item) => item.id === categoryId);
    if (!category) return;
    if (!window.confirm(`Remove "${category.title}" and its skill items from the pending changes? Save to confirm removal.`)) return;
    setCategories((current) => current.filter((item) => item.id !== categoryId));
    setStudio((current) => ({ ...current, radar: current.radar.filter((axis) => axis.label !== category.title) }));
    setNotice("");
  }

  function moveCategory(categoryId: string, direction: -1 | 1) {
    const index = categories.findIndex((category) => category.id === categoryId);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= categories.length) return;
    const next = [...categories];
    [next[index], next[target]] = [next[target], next[index]];
    setCategories(next);
  }

  function discardChanges() {
    setCategories(hydrateCategories(savedCategories));
    setStudio(cloneStudio(savedStudio));
    setNotice("Unsaved skill changes were discarded.");
    setError("");
  }

  async function saveAll() {
    if (saving || !isLoaded) return;
    setSaving(true);
    setNotice("");
    setError("");
    let categoriesSaved = false;
    try {
      const saveSection = async (section: "skills" | "skillStudio", data: unknown) => {
        const response = await fetch("/api/admin/cms", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ section, data }),
        });
        const result = (await response.json().catch(() => null)) as SkillResponse | null;
        if (response.status === 401) {
          window.location.replace("/admin/login");
          throw new Error("Your admin session expired. Sign in again to continue.");
        }
        if (!response.ok || !result?.ok) {
          throw new Error(result?.error ?? `The ${section} section could not be saved.`);
        }
      };

      const categoriesToSave = categories.map((category) => ({
        ...category,
        skills: category.items.map((item) => item.name),
      }));
      await saveSection("skills", categoriesToSave);
      categoriesSaved = true;
      setSavedCategories(hydrateCategories(categoriesToSave));
      await saveSection("skillStudio", studio);
      setSavedStudio(cloneStudio(studio));
      setNotice("Skills, metrics, and resources saved successfully.");
      setLastSaved(new Date().toLocaleString());
    } catch (saveError) {
      const reason = saveError instanceof Error ? saveError.message : "Skills content could not be saved.";
      setError(categoriesSaved ? `Categories saved, but skill metrics or resources did not save. ${reason}` : reason);
    } finally {
      setSaving(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void saveAll();
  }

  function updateMetric(metricId: string, patch: Partial<SkillMetric>) {
    setStudio((current) => ({
      ...current,
      metrics: current.metrics.map((metric) => metric.id === metricId ? { ...metric, ...patch } : metric),
    }));
  }

  function updateRadar(axisId: string, patch: Partial<RadarAxis>) {
    setStudio((current) => ({
      ...current,
      radar: current.radar.map((axis) => axis.id === axisId ? { ...axis, ...patch } : axis),
    }));
  }

  function updateResource(resourceId: string, patch: Partial<SkillResource>) {
    setStudio((current) => ({
      ...current,
      resources: current.resources.map((resource) => resource.id === resourceId ? { ...resource, ...patch } : resource),
    }));
  }

  return (
    <div className="skills-manager-theme">
      <div className="sm-status-strip"><span><i />Portfolio content workspace</span><a href="/" target="_blank" rel="noreferrer">View live site<ArrowUpRight aria-hidden="true" /></a></div>
      <AdminWorkspaceSidebar activeItem="skills" />

      <main className="sm-main">
        <header className="sm-topbar">
          <div className="sm-breadcrumb"><span>Admin</span><span>/</span><strong>Skills &amp; Tech Stack</strong></div>
          <label className="sm-search"><Search aria-hidden="true" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search skills or categories" /><span>⌕</span></label>
          <span className="sm-session"><i />Admin session active</span>
        </header>

        <div className="sm-content">
          <form onSubmit={handleSubmit}>
            <div className="sm-page-heading">
              <div><p className="sm-eyebrow">PORTFOLIO MANAGEMENT</p><h1>Skills Manager</h1></div>
              <div className="sm-heading-actions">
                <a className="sm-button sm-button-secondary" href="/skills" target="_blank" rel="noreferrer"><Eye aria-hidden="true" />Preview Skills Page</a>
                <button className="sm-button sm-button-primary" type="submit" disabled={!isLoaded || saving || !hasChanges}><Save aria-hidden="true" />{saving ? "Saving…" : "Save Changes"}</button>
              </div>
            </div>

            <div className="sm-toolbar">
              <div className="sm-mode-tabs">
                <button type="button" onClick={() => document.getElementById("sm-category-editor")?.scrollIntoView({ behavior: "smooth" })}>Manage Categories</button>
                <button type="button" className="is-active" onClick={() => document.getElementById("sm-skill-items")?.scrollIntoView({ behavior: "smooth" })}>Manage Skill Items</button>
              </div>
              <button type="button" className="sm-button sm-button-add" onClick={addSkillItem} disabled={!isLoaded}><Plus aria-hidden="true" />Add New Skill Item</button>
            </div>

            {error && <div className="sm-alert is-error" role="alert"><CircleHelp aria-hidden="true" /><span>{error}</span><button type="button" onClick={() => setError("")} aria-label="Dismiss error"><X aria-hidden="true" /></button></div>}
            {notice && <div className="sm-alert is-success" role="status"><Check aria-hidden="true" /><span>{notice}</span><button type="button" onClick={() => setNotice("")} aria-label="Dismiss message"><X aria-hidden="true" /></button></div>}

            {loading ? (
              <div className="sm-loading" role="status">Loading skills content…</div>
            ) : !isLoaded ? (
              <div className="sm-empty-state">
                <h2>Skills content is unavailable</h2>
                <p>Retry loading before editing so existing content is not overwritten.</p>
                <button type="button" className="sm-button sm-button-secondary" onClick={() => void loadSkills()}>Retry loading</button>
              </div>
            ) : (
              <>
                <section className="sm-section" aria-labelledby="sm-metrics-heading">
                  <div className="sm-section-title"><span>01 /</span><h2 id="sm-metrics-heading">Global Skill Metrics &amp; Highlights</h2></div>
                  <div className="sm-live-metrics">
                    <article><strong>{categories.length}</strong><span>Skill categories</span></article>
                    <article><strong>{skillCount}</strong><span>Skill items</span></article>
                    <article><strong>{ratedCount}</strong><span>Rated domains</span></article>
                    <article><strong>{studio.resources.filter((resource) => resource.url).length}</strong><span>Published resources</span></article>
                  </div>
                  <div className="sm-subsection-heading"><div><h3>Custom highlights</h3><p>Optional factual metrics displayed alongside the calculated totals.</p></div></div>
                  <div className="sm-metric-grid">
                    {studio.metrics.map((metric) => (
                      <article className="sm-metric-card" key={metric.id}>
                        <button type="button" className="sm-remove-quiet" onClick={() => setStudio((current) => ({ ...current, metrics: current.metrics.filter((item) => item.id !== metric.id) }))} aria-label={`Remove ${metric.label} metric`}><X aria-hidden="true" /></button>
                        <MetricInput label="Value" value={metric.value} onChange={(value) => updateMetric(metric.id, { value })} placeholder="Value" />
                        <MetricInput label="Label" value={metric.label} onChange={(label) => updateMetric(metric.id, { label })} placeholder="Metric label" />
                        <input className="sm-metric-detail" value={metric.detail} onChange={(event) => updateMetric(metric.id, { detail: event.target.value })} placeholder="Supporting detail" aria-label="Metric detail" />
                      </article>
                    ))}
                    <button type="button" className="sm-add-card" onClick={() => setStudio((current) => ({ ...current, metrics: [...current.metrics, { id: createId("metric"), value: "", label: "", detail: "" }] }))}><Plus aria-hidden="true" />Add custom highlight metric</button>
                  </div>
                </section>

                <section className="sm-section" id="sm-category-editor" aria-labelledby="sm-categories-heading">
                  <div className="sm-section-title"><span>02 /</span><h2 id="sm-categories-heading">Dynamic Category &amp; Skill Item Editor</h2></div>
                  <p className="sm-section-description">Edit category groups, individual skill cards, proficiency labels, and supporting attachments.</p>
                  <div className="sm-category-list">
                    {filteredCategories.map((category, categoryIndex) => (
                      <details className="sm-category-card" key={category.id} open>
                        <summary>
                          <ChevronDown aria-hidden="true" />
                          <span className="sm-category-number">{String(categoryIndex + 1).padStart(2, "0")} /</span>
                          <input
                            value={category.title}
                            onChange={(event) => updateCategoryTitle(category.id, event.target.value)}
                            onClick={(event) => event.stopPropagation()}
                            onKeyDown={(event) => event.stopPropagation()}
                            aria-label="Skill category title"
                          />
                          <span className="sm-category-count">{category.items.length} items</span>
                          <span className="sm-category-tools">
                            <button type="button" onClick={(event) => { event.preventDefault(); moveCategory(category.id, -1); }} disabled={categoryIndex === 0} aria-label="Move category up">↑</button>
                            <button type="button" onClick={(event) => { event.preventDefault(); moveCategory(category.id, 1); }} disabled={categoryIndex === categories.length - 1} aria-label="Move category down">↓</button>
                            <button type="button" onClick={(event) => { event.preventDefault(); removeCategory(category.id); }} aria-label="Remove category"><X aria-hidden="true" /></button>
                          </span>
                        </summary>
                        <div className="sm-category-body">
                          <div className="sm-skill-grid" id={categoryIndex === 0 ? "sm-skill-items" : undefined}>
                            {category.items.map((item, itemIndex) => (
                              <article className="sm-skill-card" key={item.id}>
                                <div className="sm-skill-art">
                                  {item.logoUrl ? <Image src={item.logoUrl} alt="" width={72} height={72} unoptimized /> : <span className="sm-skill-wordmark">{item.name.trim().slice(0, 2).toUpperCase() || "SK"}</span>}
                                  <span className="sm-item-reorder">
                                    <button type="button" onClick={() => moveSkillItem(category.id, item.id, -1)} disabled={itemIndex === 0} aria-label={`Move ${item.name || "skill"} up`}>↑</button>
                                    <button type="button" onClick={() => moveSkillItem(category.id, item.id, 1)} disabled={itemIndex === category.items.length - 1} aria-label={`Move ${item.name || "skill"} down`}>↓</button>
                                  </span>
                                  <label className="sm-level-select"><span className="sm-sr-only">Skill level</span><select value={item.level} onChange={(event) => updateSkillItem(category.id, item.id, { level: event.target.value })}>{LEVELS.map((level) => <option value={level} key={level}>{level || "Unrated"}</option>)}</select></label>
                                </div>
                                <label className="sm-field"><span>Skill name</span><input value={item.name} onChange={(event) => updateSkillItem(category.id, item.id, { name: event.target.value })} placeholder="Skill name" /></label>
                                <CloudinaryUrlField className="sm-field" label="Logo URL" value={item.logoUrl} onChange={(logoUrl) => updateSkillItem(category.id, item.id, { logoUrl })} kind="image" type="url" placeholder="Optional image URL" />
                                <label className="sm-field"><span>Short description</span><input value={item.description} onChange={(event) => updateSkillItem(category.id, item.id, { description: event.target.value })} placeholder="Optional, factual context" /></label>
                                <button type="button" className="sm-skill-remove" onClick={() => { const items = category.items.filter((skill) => skill.id !== item.id); updateCategory(category.id, { items, skills: items.map((skill) => skill.name) }); }}><Trash2 aria-hidden="true" />Remove skill</button>
                              </article>
                            ))}
                            <button type="button" className="sm-add-skill-card" onClick={() => updateCategory(category.id, { items: [...category.items, { id: createId("skill"), name: "", level: "", description: "", logoUrl: "" }] })}><Plus aria-hidden="true" /><span>Add skill to {category.title}</span></button>
                          </div>

                          <div className="sm-attachment-section">
                            <div className="sm-subsection-heading"><div><h3>Category attachments</h3><p>Optional schemas, reports, certificates, or reference files.</p></div><button type="button" className="sm-small-button" onClick={() => updateCategory(category.id, { attachments: [...category.attachments, { id: createId("attachment"), title: "", format: "PDF", url: "" }] })}><Plus aria-hidden="true" />Add attachment</button></div>
                            {category.attachments.map((resource) => (
                              <ResourceFields
                                key={resource.id}
                                resource={resource}
                                onChange={(patch) => updateCategory(category.id, { attachments: category.attachments.map((item) => item.id === resource.id ? { ...item, ...patch } : item) })}
                                onRemove={() => updateCategory(category.id, { attachments: category.attachments.filter((item) => item.id !== resource.id) })}
                              />
                            ))}
                            <div className="sm-upload-hint"><ImageIcon aria-hidden="true" /><span>Upload files inline or use the <Link href="/admin" onClick={(event) => {
                              if (!isUnmodifiedNavigationClick(event)) return;
                              if (!confirmNavigation()) {
                                clearAdminInternalNavigation();
                                event.preventDefault();
                                return;
                              }
                              markAdminInternalNavigation("/admin");
                            }}>Global Media Vault</Link>.</span></div>
                          </div>
                        </div>
                      </details>
                    ))}
                    {filteredCategories.length === 0 && <div className="sm-empty-state">{categories.length ? "No skill categories match your search." : "Create a category to start managing skills."}</div>}
                  </div>
                  <button type="button" className="sm-button sm-button-add sm-add-category-bottom" onClick={addCategory}><Plus aria-hidden="true" />Add skill category</button>
                </section>

                <section className="sm-section" aria-labelledby="sm-radar-heading">
                  <div className="sm-section-title"><span>03 /</span><h2 id="sm-radar-heading">Radar Skill Mapping Matrix Configuration</h2></div>
                  <p className="sm-section-description">Set only ratings you can accurately support. Unrated domains stay hidden from the public skills page.</p>
                  <div className="sm-radar-layout">
                    <div className="sm-radar-editor">
                      {studio.radar.map((axis) => (
                        <div className="sm-radar-row" key={axis.id}>
                          <input value={axis.label} onChange={(event) => updateRadar(axis.id, { label: event.target.value })} aria-label="Radar domain name" />
                          <span className="sm-radar-value">{axis.value === null ? "Unrated" : `${axis.value}%`}</span>
                          <input type="range" min="0" max="100" step="1" value={axis.value ?? 0} onChange={(event) => updateRadar(axis.id, { value: Number(event.target.value) })} aria-label={`Rating for ${axis.label}`} />
                          <button type="button" className="sm-icon-button is-danger" onClick={() => setStudio((current) => ({ ...current, radar: current.radar.filter((item) => item.id !== axis.id) }))} aria-label={`Remove ${axis.label} radar axis`}><X aria-hidden="true" /></button>
                        </div>
                      ))}
                      {studio.radar.length === 0 && <p className="sm-empty-inline">No radar axes configured.</p>}
                      <button type="button" className="sm-small-button" onClick={() => setStudio((current) => ({ ...current, radar: [...current.radar, { id: createId("axis"), label: "New domain", value: null }] }))}><Plus aria-hidden="true" />Add custom axis</button>
                    </div>
                    <div className="sm-radar-preview">
                      <RadarPreview axes={studio.radar} />
                    </div>
                  </div>
                </section>

                <section className="sm-section" aria-labelledby="sm-resources-heading">
                  <div className="sm-section-title"><span>04 /</span><h2 id="sm-resources-heading">Skills Credentials &amp; Resources Hub Manager</h2></div>
                  <p className="sm-section-description">Add downloadable skill-related resources. Download counts aren&apos;t tracked by the current CMS.</p>
                  <div className="sm-resources-grid">
                    {studio.resources.map((resource) => (
                      <ResourceFields key={resource.id} resource={resource} onChange={(patch) => updateResource(resource.id, patch)} onRemove={() => setStudio((current) => ({ ...current, resources: current.resources.filter((item) => item.id !== resource.id) }))} />
                    ))}
                    <button type="button" className="sm-add-resource-card" onClick={() => setStudio((current) => ({ ...current, resources: [...current.resources, { id: createId("resource"), title: "", format: "PDF", url: "" }] }))}><Plus aria-hidden="true" />Add skill resource</button>
                  </div>
                  {studio.resources.length === 0 && <div className="sm-empty-inline">No additional skill resources have been added.</div>}
                  <div className="sm-upload-hint"><FileText aria-hidden="true" /><span>Use files you have permission to publish. The current CV remains available on the <a href="/cv" target="_blank" rel="noreferrer">CV page</a>.</span></div>
                </section>

                <section className="sm-save-panel">
                  <div>
                    <span className={`sm-save-state${hasChanges ? " is-dirty" : ""}`}><i />{hasChanges ? "Unsaved changes" : "All changes saved"}</span>
                    <h2>Section 05. Save &amp; Operations Action Center</h2>
                    <p>{lastSaved ? `Last saved in this session: ${lastSaved}` : "Skill content is saved to the CMS and reflected on public pages."}</p>
                  </div>
                  <div className="sm-save-actions">
                    <button type="button" className="sm-button sm-button-secondary" onClick={discardChanges} disabled={!hasChanges}>Discard unsaved changes</button>
                    <button type="submit" className="sm-button sm-button-primary" disabled={saving || !hasChanges}><Save aria-hidden="true" />{saving ? "Saving…" : "Save Skills Changes"}</button>
                  </div>
                </section>
              </>
            )}
          </form>

          <footer className="sm-footer"><span><ShieldCheck aria-hidden="true" />Authenticated Skills CMS</span><span><Clock3 aria-hidden="true" />Save changes explicitly to publish</span></footer>
        </div>
      </main>
    </div>
  );
}

function RadarPreview({ axes }: { axes: RadarAxis[] }) {
  const ratedAxes = axes.filter((axis) => axis.value !== null);
  if (ratedAxes.length < 3) {
    return (
      <div className="sm-radar-empty">
        <div className="sm-radar-grid" aria-hidden="true"><span /><span /><span /></div>
        <p>{ratedAxes.length < 3 ? "Rate at least three domains to preview the radar map." : "No rated domains yet."}</p>
      </div>
    );
  }
  const center = 110;
  const radius = 76;
  const points = ratedAxes.map((axis, index) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / ratedAxes.length;
    const distance = radius * ((axis.value ?? 0) / 100);
    return `${center + distance * Math.cos(angle)},${center + distance * Math.sin(angle)}`;
  }).join(" ");

  return (
    <div className="sm-radar-chart">
      <svg viewBox="0 0 220 220" role="img" aria-label="Configured skill ratings radar chart">
        {[0.25, 0.5, 0.75, 1].map((scale) => (
          <polygon
            key={scale}
            points={ratedAxes.map((_, index) => {
              const angle = -Math.PI / 2 + (index * 2 * Math.PI) / ratedAxes.length;
              return `${center + radius * scale * Math.cos(angle)},${center + radius * scale * Math.sin(angle)}`;
            }).join(" ")}
            className="sm-radar-ring"
          />
        ))}
        {ratedAxes.map((axis, index) => {
          const angle = -Math.PI / 2 + (index * 2 * Math.PI) / ratedAxes.length;
          return <line key={axis.id} x1={center} y1={center} x2={center + radius * Math.cos(angle)} y2={center + radius * Math.sin(angle)} className="sm-radar-spoke" />;
        })}
        <polygon points={points} className="sm-radar-area" />
        {ratedAxes.map((axis, index) => {
          const angle = -Math.PI / 2 + (index * 2 * Math.PI) / ratedAxes.length;
          const distance = radius * ((axis.value ?? 0) / 100);
          return <circle key={axis.id} cx={center + distance * Math.cos(angle)} cy={center + distance * Math.sin(angle)} r="3" className="sm-radar-point" />;
        })}
      </svg>
      <ul>{ratedAxes.map((axis) => <li key={axis.id}><span>{axis.label}</span><strong>{axis.value}%</strong></li>)}</ul>
    </div>
  );
}
