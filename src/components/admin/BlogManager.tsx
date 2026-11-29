"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import {
  ArrowUpRight,
  BookOpen,
  Check,
  CircleHelp,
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
import "@/app/admin/blog/blog-manager.css";
import AdminWorkspaceSidebar from "@/components/admin/AdminWorkspaceSidebar";
import CloudinaryUrlField, { type UploadedMediaAsset } from "@/components/admin/CloudinaryUrlField";
import { useUnsavedChanges } from "@/components/admin/UnsavedChangesProvider";

interface BlogPost {
  id: string;
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  content: string;
  readTime: string;
  featured: boolean;
  published: boolean;
  publishedAt: string;
  tags: string[];
  takeaways: string[];
  createdAt: string;
  updatedAt?: string;
}

interface BlogResource {
  id: string;
  title: string;
  format: string;
  url: string;
}

interface BlogPostMetadata {
  postId: string;
  coverImageUrl: string;
  attachments: BlogResource[];
}

interface BlogStudio {
  posts: BlogPostMetadata[];
  resources: BlogResource[];
}

interface MediaAsset {
  id: string;
  publicId: string;
  secureUrl: string;
  originalFilename: string;
  resourceType: string;
  format: string;
  bytes: number;
  createdAt: string;
}

interface BlogForm {
  id?: string;
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  content: string;
  readTime: string;
  featured: boolean;
  published: boolean;
  publishedAt: string;
  tags: string;
  takeaways: string;
  coverImageUrl: string;
  attachments: BlogResource[];
}

interface BlogResponse {
  ok?: boolean;
  error?: string;
  content?: { blogStudio?: BlogStudio };
  blogPosts?: BlogPost[];
  media?: MediaAsset[];
  post?: BlogPost;
  asset?: MediaAsset;
}

const EMPTY_FORM: BlogForm = {
  slug: "",
  title: "",
  category: "",
  excerpt: "",
  content: "",
  readTime: "5 min read",
  featured: false,
  published: false,
  publishedAt: "",
  tags: "",
  takeaways: "",
  coverImageUrl: "",
  attachments: [],
};

const EMPTY_STUDIO: BlogStudio = { posts: [], resources: [] };

function createId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(date);
}

function cloneStudio(studio: BlogStudio): BlogStudio {
  return {
    posts: studio.posts.map((post) => ({ ...post, attachments: post.attachments.map((item) => ({ ...item })) })),
    resources: studio.resources.map((item) => ({ ...item })),
  };
}

function blogFormFromPost(post: BlogPost, metadata?: BlogPostMetadata): BlogForm {
  return {
    id: post.id,
    slug: post.slug,
    title: post.title,
    category: post.category,
    excerpt: post.excerpt,
    content: post.content,
    readTime: post.readTime,
    featured: post.featured,
    published: post.published,
    publishedAt: post.publishedAt,
    tags: post.tags.join(", "),
    takeaways: post.takeaways.join("\n"),
    coverImageUrl: metadata?.coverImageUrl ?? "",
    attachments: metadata?.attachments.map((item) => ({ ...item })) ?? [],
  };
}

function isValidMediaUrl(value: string) {
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

function ResourceEditor({
  resource,
  onChange,
  onRemove,
  onUploaded,
}: {
  resource: BlogResource;
  onChange: (patch: Partial<BlogResource>) => void;
  onRemove: () => void;
  onUploaded: (asset: UploadedMediaAsset) => void;
}) {
  function handleUploaded(asset: UploadedMediaAsset) {
    onUploaded(asset);
    const patch: Partial<BlogResource> = {};
    if (!resource.title.trim()) patch.title = asset.originalFilename;
    if (!resource.format.trim()) {
      patch.format = asset.format.replace(/^\./, "").toUpperCase() || "FILE";
    }
    if (Object.keys(patch).length > 0) onChange(patch);
  }

  return (
    <div className="bm-resource-row">
      <FileText aria-hidden="true" />
      <label className="bm-field"><span>Resource title</span><input value={resource.title} onChange={(event) => onChange({ title: event.target.value })} placeholder="Supplementary file or reference" /></label>
      <label className="bm-field"><span>Format</span><input value={resource.format} onChange={(event) => onChange({ format: event.target.value })} placeholder="PDF" /></label>
      <CloudinaryUrlField className="bm-field" label="Resource URL" value={resource.url} onChange={(url) => onChange({ url })} onUploaded={handleUploaded} kind="document" />
      <button type="button" className="sm-icon-button is-danger" onClick={onRemove} aria-label={`Remove ${resource.title || "resource"}`}><Trash2 aria-hidden="true" /></button>
    </div>
  );
}

export default function BlogManager() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [studio, setStudio] = useState<BlogStudio>(EMPTY_STUDIO);
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [form, setForm] = useState<BlogForm>(EMPTY_FORM);
  const [formBaseline, setFormBaseline] = useState<BlogForm>(EMPTY_FORM);
  const [featuredSelection, setFeaturedSelection] = useState("");
  const [savedFeaturedSelection, setSavedFeaturedSelection] = useState("");
  const [savedResources, setSavedResources] = useState<BlogResource[]>([]);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [lastSaved, setLastSaved] = useState("");
  const formRef = useRef(form);
  const studioRef = useRef(studio);
  const savedResourcesRef = useRef(savedResources);
  const featuredSelectionRef = useRef(featuredSelection);
  const savedFeaturedSelectionRef = useRef(savedFeaturedSelection);

  const articleIsDirty = loaded && JSON.stringify(form) !== JSON.stringify(formBaseline);
  const featuredIsDirty = loaded && featuredSelection !== savedFeaturedSelection;
  const resourcesAreDirty = loaded && JSON.stringify(studio.resources) !== JSON.stringify(savedResources);
  const { confirmNavigation } = useUnsavedChanges(articleIsDirty || featuredIsDirty || resourcesAreDirty);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/cms", { cache: "no-store" });
      const result = (await response.json().catch(() => null)) as BlogResponse | null;
      if (response.status === 401) {
        window.location.replace("/admin/login");
        return;
      }
      if (!response.ok || !Array.isArray(result?.blogPosts) || !Array.isArray(result.media) || !result.content?.blogStudio) {
        throw new Error(result?.error ?? "Blog content could not be loaded.");
      }
      const nextPosts = result.blogPosts;
      const nextStudio = cloneStudio(result.content.blogStudio);
      setPosts(nextPosts);
      const currentResources = studioRef.current.resources.map((item) => ({ ...item }));
      const preserveResourceDraft = JSON.stringify(currentResources) !== JSON.stringify(savedResourcesRef.current);
      const displayedStudio = preserveResourceDraft ? { ...nextStudio, resources: currentResources } : nextStudio;
      setStudio(displayedStudio);
      studioRef.current = displayedStudio;
      const nextSavedResources = nextStudio.resources.map((item) => ({ ...item }));
      setSavedResources(nextSavedResources);
      savedResourcesRef.current = nextSavedResources;
      setMedia(result.media);
      const nextFeaturedSelection = nextPosts.find((post) => post.featured)?.id ?? "";
      const currentFeaturedSelection = featuredSelectionRef.current;
      const preserveFeaturedDraft = currentFeaturedSelection !== savedFeaturedSelectionRef.current;
      const displayedFeaturedSelection = preserveFeaturedDraft ? currentFeaturedSelection : nextFeaturedSelection;
      setFeaturedSelection(displayedFeaturedSelection);
      featuredSelectionRef.current = displayedFeaturedSelection;
      setSavedFeaturedSelection(nextFeaturedSelection);
      savedFeaturedSelectionRef.current = nextFeaturedSelection;
      setLoaded(true);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Blog content could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    formRef.current = form;
    studioRef.current = studio;
    savedResourcesRef.current = savedResources;
    featuredSelectionRef.current = featuredSelection;
    savedFeaturedSelectionRef.current = savedFeaturedSelection;
  }, [form, studio, savedResources, featuredSelection, savedFeaturedSelection]);

  useEffect(() => {
    queueMicrotask(() => void loadData());
  }, [loadData]);

  const publishedCount = posts.filter((post) => post.published).length;
  const draftCount = posts.length - publishedCount;
  const featuredPost = posts.find((post) => post.id === featuredSelection) ?? null;
  const categories = useMemo(
    () => ["All", ...Array.from(new Set(posts.map((post) => post.category.trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b))],
    [posts]
  );
  const filteredPosts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return posts.filter((post) => {
      const matchesCategory = categoryFilter === "All" || post.category.toLowerCase() === categoryFilter.toLowerCase();
      const matchesSearch = !query || `${post.title} ${post.category} ${post.slug} ${post.tags.join(" ")}`.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [posts, search, categoryFilter]);
  const featuredMetadata = featuredPost ? studio.posts.find((metadata) => metadata.postId === featuredPost.id) : undefined;

  function updateForm(patch: Partial<BlogForm>) {
    const nextForm = { ...formRef.current, ...patch };
    formRef.current = nextForm;
    setForm(nextForm);
    setNotice("");
  }

  function updateCurrentForm(update: (current: BlogForm) => BlogForm) {
    const nextForm = update(formRef.current);
    formRef.current = nextForm;
    setForm(nextForm);
  }

  function setCurrentForm(nextForm: BlogForm) {
    formRef.current = nextForm;
    setForm(nextForm);
  }

  function changeForm(nextForm: BlogForm) {
    if (saving || !confirmNavigation()) return false;
    setCurrentForm(nextForm);
    setFormBaseline(nextForm);
    setNotice("");
    return true;
  }

  function trackUploadedMedia(asset: UploadedMediaAsset) {
    setMedia((current) => [asset, ...current.filter((item) => item.id !== asset.id)]);
  }

  function updateFeaturedSelection(selection: string) {
    featuredSelectionRef.current = selection;
    setFeaturedSelection(selection);
  }

  function startNewPost() {
    if (!changeForm(EMPTY_FORM)) return;
    setNotice("");
    document.getElementById("blog-post-editor")?.scrollIntoView({ behavior: "smooth" });
  }

  function editPost(post: BlogPost) {
    const metadata = studio.posts.find((item) => item.postId === post.id);
    const nextForm = blogFormFromPost(post, metadata);
    if (!changeForm(nextForm)) return;
    setNotice("");
    document.getElementById("blog-post-editor")?.scrollIntoView({ behavior: "smooth" });
  }

  async function saveStudio(nextStudio: BlogStudio) {
    const response = await fetch("/api/admin/cms", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ section: "blogStudio", data: nextStudio }),
    });
    const result = (await response.json().catch(() => null)) as BlogResponse | null;
    if (response.status === 401) {
      window.location.replace("/admin/login");
      throw new Error("Your admin session expired. Sign in again to continue.");
    }
    if (!response.ok || !result?.ok) throw new Error(result?.error ?? "Blog artwork and resources could not be saved.");
    const savedStudio = cloneStudio(nextStudio);
    const currentResources = studioRef.current.resources.map((item) => ({ ...item }));
    const preserveNewerResources = JSON.stringify(currentResources) !== JSON.stringify(nextStudio.resources);
    const displayedStudio = preserveNewerResources
      ? { ...savedStudio, resources: currentResources }
      : savedStudio;
    setStudio(displayedStudio);
    studioRef.current = displayedStudio;
    const nextSavedResources = savedStudio.resources.map((item) => ({ ...item }));
    setSavedResources(nextSavedResources);
    savedResourcesRef.current = nextSavedResources;
  }

  function toPostPayload(postForm: BlogForm) {
    return {
      slug: postForm.slug.trim(),
      title: postForm.title.trim(),
      category: postForm.category.trim(),
      excerpt: postForm.excerpt.trim(),
      content: postForm.content.trim(),
      readTime: postForm.readTime.trim(),
      featured: postForm.featured,
      published: postForm.published,
      publishedAt: postForm.publishedAt.trim() || new Date().toISOString(),
      tags: postForm.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
      takeaways: postForm.takeaways.split(/\r?\n/).map((item) => item.trim()).filter(Boolean),
    };
  }

  function validateResources(resources: BlogResource[]) {
    const filledResources = resources.filter((resource) => resource.title.trim() || resource.url.trim());
    if (filledResources.some((resource) => !resource.title.trim() || !resource.format.trim() || !resource.url.trim())) {
      throw new Error("Complete the title, format, and URL for each resource, or remove empty resource rows.");
    }
    if (filledResources.some((resource) => !isValidMediaUrl(resource.url.trim()))) {
      throw new Error("Use an HTTP(S) URL or a root-relative path for every resource.");
    }
    return filledResources.map((resource) => ({ ...resource, title: resource.title.trim(), format: resource.format.trim(), url: resource.url.trim() }));
  }

  async function savePost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const submittedForm = {
      ...formRef.current,
      attachments: formRef.current.attachments.map((item) => ({ ...item })),
    };
    const submittedStudio = cloneStudio(studioRef.current);
    submittedStudio.resources = savedResourcesRef.current.map((item) => ({ ...item }));
    setSaving(true);
    setError("");
    setNotice("");
    let postSaved = false;
    let savedPost: BlogPost | undefined;
    try {
      const attachments = validateResources(submittedForm.attachments);
      if (submittedForm.coverImageUrl.trim() && !isValidMediaUrl(submittedForm.coverImageUrl.trim())) {
        throw new Error("Use an HTTP(S) URL or a root-relative path for cover artwork.");
      }
      const payload = toPostPayload(submittedForm);
      const editing = Boolean(submittedForm.id);
      const response = await fetch("/api/admin/cms", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing ? { kind: "blog", id: submittedForm.id, data: payload } : payload),
      });
      const result = (await response.json().catch(() => null)) as BlogResponse | null;
      if (response.status === 401) {
        window.location.replace("/admin/login");
        throw new Error("Your admin session expired. Sign in again to continue.");
      }
      if (!response.ok || !result?.ok || !result.post) throw new Error(result?.error ?? "Blog post could not be saved.");
      savedPost = result.post;
      postSaved = true;

      const existing = submittedStudio.posts.filter((item) => item.postId !== savedPost?.id);
      const metadata: BlogPostMetadata = {
        postId: savedPost.id,
        coverImageUrl: submittedForm.coverImageUrl.trim(),
        attachments,
      };
      const nextStudio = {
        ...submittedStudio,
        posts: metadata.coverImageUrl || attachments.length ? [...existing, metadata] : existing,
      };
      await saveStudio(nextStudio);
      const savedForm = blogFormFromPost(savedPost, metadata);
      if (JSON.stringify(formRef.current) === JSON.stringify(submittedForm)) {
        setCurrentForm(EMPTY_FORM);
        setFormBaseline(EMPTY_FORM);
      } else {
        const latestForm = formRef.current.id ? formRef.current : { ...formRef.current, id: savedPost.id };
        setCurrentForm(latestForm);
        setFormBaseline(savedForm);
      }
      await loadData();
      setNotice(editing ? "Article and supporting assets updated." : "Article created with its supporting assets.");
      setLastSaved(new Date().toLocaleString());
    } catch (saveError) {
      const reason = saveError instanceof Error ? saveError.message : "Blog post could not be saved.";
      if (postSaved && savedPost) {
        await loadData();
        const previousMetadata = submittedStudio.posts.find((item) => item.postId === savedPost?.id);
        const savedArticleBaseline = blogFormFromPost(savedPost, previousMetadata);
        const latestForm = formRef.current.id ? formRef.current : { ...formRef.current, id: savedPost.id };
        setCurrentForm(latestForm);
        setFormBaseline(savedArticleBaseline);
        setError(`The article was saved, but its artwork or resources were not. ${reason}`);
      } else {
        setError(reason);
      }
    } finally {
      setSaving(false);
    }
  }

  async function setFeaturedPost() {
    if (saving) return;
    const requestedSelection = featuredSelectionRef.current;
    const postSnapshot = posts;
    setSaving(true);
    setError("");
    setNotice("");
    const changes = postSnapshot.filter((post) => post.featured !== (post.id === requestedSelection));
    let completed = 0;
    try {
      for (const post of changes) {
        const response = await fetch("/api/admin/cms", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kind: "blog", id: post.id, data: { featured: post.id === requestedSelection } }),
        });
        const result = (await response.json().catch(() => null)) as BlogResponse | null;
        if (response.status === 401) {
          window.location.replace("/admin/login");
          throw new Error("Your admin session expired. Sign in again to continue.");
        }
        if (!response.ok || !result?.ok) throw new Error(result?.error ?? `Featured state for "${post.title}" could not be updated.`);
        completed += 1;
      }
      setSavedFeaturedSelection(requestedSelection);
      savedFeaturedSelectionRef.current = requestedSelection;
      await loadData();
      updateCurrentForm((current) => current.id ? { ...current, featured: current.id === requestedSelection } : current);
      setFormBaseline((current) => current.id ? { ...current, featured: current.id === requestedSelection } : current);
      setNotice(requestedSelection ? "Featured article updated." : "Featured article cleared.");
      setLastSaved(new Date().toLocaleString());
    } catch (updateError) {
      const reason = updateError instanceof Error ? updateError.message : "Featured article could not be updated.";
      await loadData();
      setError(completed ? `${completed} featured state change(s) saved before an error. ${reason}` : reason);
    } finally {
      setSaving(false);
    }
  }

  async function updatePost(post: BlogPost, patch: Partial<BlogPost>) {
    if (saving) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/cms", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "blog", id: post.id, data: patch }),
      });
      const result = (await response.json().catch(() => null)) as BlogResponse | null;
      if (response.status === 401) {
        window.location.replace("/admin/login");
        throw new Error("Your admin session expired. Sign in again to continue.");
      }
      if (!response.ok || !result?.ok) throw new Error(result?.error ?? "Article status could not be updated.");
      await loadData();
      if (patch.published !== undefined) {
        const published = patch.published;
        if (published !== undefined) {
          updateCurrentForm((current) => current.id === post.id ? { ...current, published } : current);
          setFormBaseline((current) => current.id === post.id ? { ...current, published } : current);
        }
      }
      setNotice(patch.published === undefined ? "Article status updated." : patch.published ? "Article published." : "Article moved to drafts.");
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Article status could not be updated.");
    } finally {
      setSaving(false);
    }
  }

  async function deletePost(post: BlogPost) {
    if (saving) return;
    const openForm = formRef.current;
    const openArticleIsDirty = openForm.id === post.id
      && JSON.stringify(openForm) !== JSON.stringify(formBaseline);
    const confirmed = openArticleIsDirty
      ? window.confirm(`Permanently delete "${post.title}"? This will also discard your unsaved edits in the open article. This cannot be undone.`)
      : window.confirm(`Permanently delete "${post.title}"? This cannot be undone.`);
    if (!confirmed) return;

    const submittedOpenForm = {
      ...openForm,
      attachments: openForm.attachments.map((item) => ({ ...item })),
    };
    setSaving(true);
    setError("");
    setNotice("");
    let postDeleted = false;
    try {
      const response = await fetch("/api/admin/cms", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "blog", id: post.id }),
      });
      const result = (await response.json().catch(() => null)) as BlogResponse | null;
      if (!response.ok || !result?.ok) throw new Error(result?.error ?? "Article could not be deleted.");
      postDeleted = true;
      const nextStudio = {
        ...studio,
        posts: studio.posts.filter((item) => item.postId !== post.id),
        resources: savedResourcesRef.current.map((item) => ({ ...item })),
      };
      await saveStudio(nextStudio);
      await loadData();
      if (formRef.current.id === post.id) {
        if (JSON.stringify(formRef.current) === JSON.stringify(submittedOpenForm)) {
          setCurrentForm(EMPTY_FORM);
          setFormBaseline(EMPTY_FORM);
        } else {
          const newerForm = { ...formRef.current, id: undefined };
          setCurrentForm(newerForm);
          setFormBaseline(EMPTY_FORM);
        }
      }
      setNotice("Article and its saved references were removed.");
    } catch (deleteError) {
      const reason = deleteError instanceof Error ? deleteError.message : "Article could not be deleted.";
      await loadData();
      setError(postDeleted ? `The article was deleted, but its saved media references could not be cleaned up. ${reason}` : reason);
    } finally {
      setSaving(false);
    }
  }

  async function saveResources() {
    if (saving) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const resources = validateResources(studio.resources);
      const nextStudio = { ...studio, resources };
      await saveStudio(nextStudio);
      setNotice("Resource vault saved.");
      setLastSaved(new Date().toLocaleString());
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Resource vault could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  const attachedResourceCount = studio.resources.filter((resource) => resource.title && resource.url).length
    + studio.posts.reduce((total, item) => total + item.attachments.filter((resource) => resource.title && resource.url).length, 0);

  return (
    <div className="skills-manager-theme blog-manager-theme">
      <div className="sm-status-strip"><span><i />Technical writing workspace · content saved securely</span><a href="/blog" target="_blank" rel="noreferrer">Preview live blog<ArrowUpRight aria-hidden="true" /></a></div>
      <AdminWorkspaceSidebar activeItem="blog" />

      <main className="sm-main">
        <header className="sm-topbar">
          <div className="sm-breadcrumb"><span>Admin</span><span>/</span><strong>Blog Creator</strong></div>
          <label className="sm-search"><Search aria-hidden="true" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title, category, or topic" /><span>⌕</span></label>
          <span className="sm-session"><i />Admin session active</span>
        </header>

        <div className="sm-content">
          <div className="sm-page-heading">
            <div><p className="sm-eyebrow">PORTFOLIO MANAGEMENT</p><h1>Insights &amp; Technical Writing CMS</h1></div>
            <div className="sm-heading-actions">
              <a className="sm-button sm-button-secondary" href="/blog" target="_blank" rel="noreferrer"><Eye aria-hidden="true" />Preview Blog Page</a>
              <button type="button" className="sm-button sm-button-primary" onClick={startNewPost} disabled={!loaded}><Plus aria-hidden="true" />Create New Post</button>
            </div>
          </div>

          {error && <div className="sm-alert is-error" role="alert"><CircleHelp aria-hidden="true" /><span>{error}</span><button type="button" onClick={() => setError("")} aria-label="Dismiss error"><X aria-hidden="true" /></button></div>}
          {notice && <div className="sm-alert is-success" role="status"><Check aria-hidden="true" /><span>{notice}</span><button type="button" onClick={() => setNotice("")} aria-label="Dismiss message"><X aria-hidden="true" /></button></div>}

          {loading ? (
            <div className="sm-loading" role="status">Loading blog content…</div>
          ) : !loaded ? (
            <div className="sm-empty-state"><h2>Blog content is unavailable</h2><p>Retry loading before editing so existing articles are not overwritten.</p><button type="button" className="sm-button sm-button-secondary" onClick={() => void loadData()}>Retry loading</button></div>
          ) : (
            <>
              <section className="sm-section" aria-labelledby="bm-featured-heading">
                <div className="sm-section-title"><span>01 /</span><h2 id="bm-featured-heading">Featured Post Manager</h2></div>
                <div className="sm-live-metrics">
                  <article><strong>{posts.length}</strong><span>Total articles</span></article>
                  <article><strong>{publishedCount}</strong><span>Published</span></article>
                  <article><strong>{draftCount}</strong><span>Drafts</span></article>
                  <article><strong>{attachedResourceCount}</strong><span>Linked resources</span></article>
                </div>
                <div className="bm-featured-panel">
                  <div className="bm-featured-control">
                    <label className="bm-field"><span>Featured post on live site</span>
                      <select value={featuredSelection} onChange={(event) => updateFeaturedSelection(event.target.value)}>
                        <option value="">No selected feature</option>
                        {posts.map((post) => <option value={post.id} key={post.id}>{post.title}{post.published ? "" : " (draft)"}</option>)}
                      </select>
                    </label>
                    <button type="button" className="sm-button sm-button-primary" onClick={() => void setFeaturedPost()} disabled={saving || !loaded}><Save aria-hidden="true" />{saving ? "Saving…" : "Set Featured Post"}</button>
                  </div>
                  {featuredPost ? (
                    <div className="bm-featured-summary">
                      {featuredMetadata?.coverImageUrl && isValidMediaUrl(featuredMetadata.coverImageUrl) ? (
                        <div className="bm-featured-art"><Image src={featuredMetadata.coverImageUrl} alt="" fill sizes="320px" unoptimized /></div>
                      ) : <div className="bm-featured-art bm-art-placeholder"><ImageIcon aria-hidden="true" /></div>}
                      <div><span className={`bm-status${featuredPost.published ? " is-published" : ""}`}>{featuredPost.published ? "Published" : "Draft feature"}</span><h3>{featuredPost.title}</h3><p>{featuredPost.excerpt}</p><small>{featuredPost.category} · {featuredPost.readTime}</small></div>
                    </div>
                  ) : <p className="sm-empty-inline">No article is currently featured on the public blog.</p>}
                </div>
              </section>

              <section className="sm-section" id="blog-post-editor" aria-labelledby="bm-editor-heading">
                <div className="sm-section-title"><span>02 /</span><h2 id="bm-editor-heading">{form.id ? "Edit Article" : "Article Editor"}</h2></div>
                <form className="bm-editor-card" onSubmit={(event) => void savePost(event)}>
                  <div className="bm-editor-heading">
                    <div><p className="sm-eyebrow">ARTICLE CONTENT</p><h3>{form.title || "New technical article"}</h3><p>Write and manage the article that appears on the public blog.</p></div>
                    <div className="bm-editor-actions">
                      {form.id && <button type="button" className="sm-button sm-button-secondary" onClick={() => changeForm(EMPTY_FORM)}>Cancel editing</button>}
                      <button type="submit" className="sm-button sm-button-primary" disabled={saving}><Save aria-hidden="true" />{saving ? "Saving…" : form.id ? "Save Article" : "Create Article"}</button>
                    </div>
                  </div>
                  <div className="bm-form-grid">
                    <label className="bm-field"><span>Article title</span><input required maxLength={300} value={form.title} onChange={(event) => updateForm({ title: event.target.value })} placeholder="Technical article title" /></label>
                    <label className="bm-field"><span>URL slug</span><input required maxLength={120} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={form.slug} onChange={(event) => updateForm({ slug: event.target.value })} placeholder="lowercase-hyphenated-slug" /></label>
                    <label className="bm-field"><span>Category</span><input required maxLength={120} list="blog-categories" value={form.category} onChange={(event) => updateForm({ category: event.target.value })} placeholder="Machine Learning, Web Development…" /><datalist id="blog-categories">{categories.filter((category) => category !== "All").map((category) => <option key={category} value={category} />)}</datalist></label>
                    <label className="bm-field"><span>Reading time</span><input required maxLength={40} value={form.readTime} onChange={(event) => updateForm({ readTime: event.target.value })} placeholder="8 min read" /></label>
                    <label className="bm-field"><span>Published date</span><input maxLength={80} value={form.publishedAt} onChange={(event) => updateForm({ publishedAt: event.target.value })} placeholder="Nov 28, 2026" /></label>
                    <label className="bm-field bm-field-wide"><span>Excerpt / executive summary</span><textarea rows={3} required maxLength={3000} value={form.excerpt} onChange={(event) => updateForm({ excerpt: event.target.value })} placeholder="Short overview used in featured and article cards" /></label>
                    <label className="bm-field bm-field-wide"><span>Article content</span><textarea rows={12} required maxLength={50000} value={form.content} onChange={(event) => updateForm({ content: event.target.value })} placeholder={"## Introduction\n\nWrite article content using the supported heading, list, quote, and code block syntax."} /></label>
                    <label className="bm-field bm-field-wide"><span>Tags / topic categories (comma separated)</span><input value={form.tags} onChange={(event) => updateForm({ tags: event.target.value })} placeholder="Machine Learning, Python, Data Engineering" /></label>
                    <label className="bm-field bm-field-wide"><span>Key takeaways (one per line)</span><textarea rows={3} value={form.takeaways} onChange={(event) => updateForm({ takeaways: event.target.value })} placeholder="Add one verifiable takeaway per line" /></label>
                  </div>
                  <div className="bm-state-controls">
                    <label><input type="checkbox" checked={form.published} onChange={(event) => updateForm({ published: event.target.checked })} /><span><strong>Publish on live site</strong><small>Unpublished posts remain private drafts.</small></span></label>
                  </div>

                  <div className="bm-assets-layout">
                    <div>
                      <CloudinaryUrlField className="bm-field" label="Visual banner / cover artwork URL" value={form.coverImageUrl} onChange={(coverImageUrl) => updateForm({ coverImageUrl })} onUploaded={trackUploadedMedia} kind="image" placeholder="https://… or /media/cover.webp" />
                      <label className="bm-field bm-media-picker"><span>Choose an image already in the media library</span><select value={form.coverImageUrl} onChange={(event) => updateForm({ coverImageUrl: event.target.value })}><option value="">Select an uploaded image</option>{media.filter((asset) => asset.resourceType === "image").map((asset) => <option value={asset.secureUrl} key={asset.id}>{asset.originalFilename}</option>)}</select></label>
                    </div>
                    {form.coverImageUrl && isValidMediaUrl(form.coverImageUrl) && <div className="bm-cover-preview"><Image src={form.coverImageUrl} alt="Article cover preview" fill sizes="(max-width: 700px) 100vw, 40vw" unoptimized /></div>}
                  </div>

                  <div className="bm-attachments">
                    <div className="sm-subsection-heading"><div><h3>Supplementary files</h3><p>Downloads are linked to the article; click counts are not tracked.</p></div><button type="button" className="sm-small-button" onClick={() => updateForm({ attachments: [...form.attachments, { id: createId("article-file"), title: "", format: "PDF", url: "" }] })}><Plus aria-hidden="true" />Add attachment card</button></div>
                    {form.attachments.map((resource) => <ResourceEditor key={resource.id} resource={resource} onChange={(patch) => updateForm({ attachments: form.attachments.map((item) => item.id === resource.id ? { ...item, ...patch } : item) })} onRemove={() => updateForm({ attachments: form.attachments.filter((item) => item.id !== resource.id) })} onUploaded={trackUploadedMedia} />)}
                    {form.attachments.length === 0 && <p className="sm-empty-inline">No article downloads have been added.</p>}
                  </div>
                </form>
              </section>

              <section className="sm-section" aria-labelledby="bm-posts-heading">
                <div className="sm-section-title"><span>03 /</span><h2 id="bm-posts-heading">Blog Posts &amp; Content Grid</h2></div>
                <div className="bm-post-toolbar">
                  <label className="bm-search"><Search aria-hidden="true" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search articles…" /></label>
                  <div className="bm-category-filters" aria-label="Filter by category">{categories.map((category) => <button type="button" key={category} className={categoryFilter === category ? "is-active" : ""} onClick={() => setCategoryFilter(category)}>{category}</button>)}</div>
                </div>
                <div className="bm-post-grid">
                  {filteredPosts.map((post) => {
                    const metadata = studio.posts.find((item) => item.postId === post.id);
                    return (
                      <article className={`bm-post-card${post.featured ? " is-featured" : ""}`} key={post.id}>
                        <div className="bm-post-cover">
                          {metadata?.coverImageUrl && isValidMediaUrl(metadata.coverImageUrl) ? <Image src={metadata.coverImageUrl} alt="" fill sizes="(max-width: 760px) 100vw, 40vw" unoptimized /> : <div className="bm-art-placeholder"><BookOpen aria-hidden="true" /></div>}
                          <span className={`bm-status${post.published ? " is-published" : ""}`}>{post.published ? "Published" : "Draft"}</span>
                          {post.featured && <span className="bm-featured-label">Featured</span>}
                          <div className="bm-card-icon-actions">
                            <button type="button" className="sm-icon-button" onClick={() => editPost(post)} aria-label={`Edit ${post.title}`}><FileText aria-hidden="true" /></button>
                            <button type="button" className="sm-icon-button is-danger" onClick={() => void deletePost(post)} disabled={saving} aria-label={`Delete ${post.title}`}><Trash2 aria-hidden="true" /></button>
                          </div>
                        </div>
                        <div className="bm-post-card-body">
                          <div className="bm-post-meta"><span>{post.category}</span><time>{formatDate(post.publishedAt || post.createdAt)}</time></div>
                          <h3>{post.title}</h3>
                          <p className="bm-post-excerpt">{post.excerpt}</p>
                          <div className="bm-tags">{post.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
                          <div className="bm-post-card-footer"><span>{post.readTime}</span><div><button type="button" onClick={() => void updatePost(post, { published: !post.published })} disabled={saving}>{post.published ? "Unpublish" : "Publish"}</button><button type="button" onClick={() => editPost(post)}>Edit</button></div></div>
                        </div>
                      </article>
                    );
                  })}
                  {filteredPosts.length === 0 && <div className="sm-empty-state bm-empty-grid">{posts.length ? "No posts match these filters." : "No articles yet. Create your first post above."}</div>}
                </div>
              </section>

              <section className="sm-section" aria-labelledby="bm-resource-heading">
                <div className="sm-section-title"><span>04 /</span><h2 id="bm-resource-heading">Downloads &amp; Resource Vault Manager</h2></div>
                <p className="sm-section-description">Add public resources for the blog. Actual download counts are not collected by this CMS.</p>
                <div className="bm-resource-vault">
                  {studio.resources.map((resource) => <ResourceEditor key={resource.id} resource={resource} onChange={(patch) => setStudio((current) => ({ ...current, resources: current.resources.map((item) => item.id === resource.id ? { ...item, ...patch } : item) }))} onRemove={() => setStudio((current) => ({ ...current, resources: current.resources.filter((item) => item.id !== resource.id) }))} onUploaded={trackUploadedMedia} />)}
                  <button type="button" className="sm-add-resource-card" onClick={() => setStudio((current) => ({ ...current, resources: [...current.resources, { id: createId("blog-resource"), title: "", format: "PDF", url: "" }] }))}><Plus aria-hidden="true" />Add blog resource</button>
                </div>
                <div className="bm-vault-actions"><span>{studio.resources.filter((resource) => resource.title && resource.url).length} resources ready to publish</span><button type="button" className="sm-button sm-button-primary" onClick={() => void saveResources()} disabled={saving}><Save aria-hidden="true" />{saving ? "Saving…" : "Save Resource Vault"}</button></div>
              </section>

              <section className="sm-save-panel">
                <div><span className="sm-save-state"><i />{lastSaved ? "Changes saved" : "Ready to publish"}</span><h2>Section 05. Save &amp; Operations</h2><p>{lastSaved ? `Last saved in this session: ${lastSaved}` : "Articles and assets are stored in the CMS; no GitHub push is performed."}</p></div>
                <div className="sm-save-actions"><button type="button" className="sm-button sm-button-secondary" onClick={() => void loadData()} disabled={saving}>Reload CMS data</button><button type="button" className="sm-button sm-button-primary" onClick={startNewPost} disabled={!loaded}><Plus aria-hidden="true" />Create New Post</button></div>
              </section>
              <p className="bm-footer-note"><ShieldCheck aria-hidden="true" />Published articles and saved media are served from the CMS.</p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
