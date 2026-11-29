"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  CloudUpload,
  Code2,
  Copy,
  FileText,
  FolderKanban,
  GraduationCap,
  Image as ImageIcon,
  LayoutDashboard,
  Mail,
  Plus,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import NextImage from "next/image";
import { useRouter } from "next/navigation";
import AdminWorkspaceSidebar, { type AdminNavItem } from "@/components/admin/AdminWorkspaceSidebar";
import CloudinaryUrlField, { type UploadedMediaAsset } from "@/components/admin/CloudinaryUrlField";
import { useUnsavedChanges } from "@/components/admin/UnsavedChangesProvider";
import { markAdminInternalNavigation } from "@/components/admin/AdminSessionLifecycle";
import "@/app/admin/dashboard.css";

const CMS_SECTIONS = [
  { id: "profile", label: "Profile", description: "Contact details and professional summary" },
  { id: "hero", label: "Homepage hero", description: "Headline, availability, links, and imagery" },
  { id: "about", label: "About", description: "Biography, metrics, and principles" },
  { id: "projects", label: "Projects", description: "Project descriptions, links, and visibility" },
  { id: "skills", label: "Skills", description: "Skill groups, individual items, and attachments" },
  { id: "skillStudio", label: "Skills metrics & resources", description: "Public skill highlights, radar ratings, and resource links" },
  { id: "experience", label: "Experience", description: "Timeline entries, role details, skills, and documents" },
  { id: "experienceStudio", label: "Experience highlights & resources", description: "Public experience metrics and credentials" },
  { id: "education", label: "Education", description: "Academic timeline, coursework, and credentials" },
  { id: "educationStudio", label: "Education highlights & records", description: "Research, certifications, awards, and academic performance" },
  { id: "blogStudio", label: "Blog artwork & resources", description: "Article cover art, attachments, and public resource links" },
  { id: "contactStudio", label: "Contact & collaboration", description: "Availability, scheduling, collaboration workflow, and public resources" },
  { id: "publications", label: "Publications", description: "Articles, papers, and supporting files" },
  { id: "endorsements", label: "Endorsements", description: "Recommendations and testimonials" },
  { id: "cv", label: "CV versions", description: "Current CV file and alternate versions" },
] as const;

type CmsSection = (typeof CMS_SECTIONS)[number]["id"];
type DashboardTab = "overview" | "content" | "projects" | "skills" | "experience" | "education" | "media" | "blog" | "inbox";
type RecordStatus = "UNREAD" | "READ" | "ARCHIVED";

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
}

interface Inquiry {
  id: string;
  topic: string;
  name: string;
  email: string;
  organization: string | null;
  subject: string;
  message: string;
  status: RecordStatus;
  createdAt: string;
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

interface DashboardData {
  content: Record<CmsSection, unknown>;
  blogPosts: BlogPost[];
  inquiries: Inquiry[];
  media: MediaAsset[];
}

interface ApiResponse<T> {
  ok?: boolean;
  error?: string;
  data?: T;
  content?: DashboardData["content"];
  blogPosts?: BlogPost[];
  inquiries?: Inquiry[];
  media?: MediaAsset[];
  asset?: MediaAsset;
  post?: BlogPost;
  inquiry?: Inquiry;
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
}

const EMPTY_BLOG_FORM: BlogForm = {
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
};

const NAV_ITEMS: { id: DashboardTab; label: string }[] = [
  { id: "overview", label: "Dashboard Overview" },
  { id: "content", label: "Site Content" },
  { id: "projects", label: "Projects CMS" },
  { id: "skills", label: "Skills Manager" },
  { id: "experience", label: "Experience Timeline" },
  { id: "education", label: "Education Timeline" },
  { id: "media", label: "Global Media Vault" },
  { id: "blog", label: "Blog Creator" },
  { id: "inbox", label: "Inbox & Active Feed" },
];

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function toBlogPayload(form: BlogForm) {
  return {
    slug: form.slug.trim(),
    title: form.title.trim(),
    category: form.category.trim(),
    excerpt: form.excerpt.trim(),
    content: form.content.trim(),
    readTime: form.readTime.trim(),
    featured: form.featured,
    published: form.published,
    publishedAt: form.publishedAt.trim() || new Date().toISOString(),
    tags: form.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
    takeaways: form.takeaways.split(/\r?\n/).map((item) => item.trim()).filter(Boolean),
  };
}

function blogFormFromPost(post: BlogPost): BlogForm {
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
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getActiveSidebarItem(tab: DashboardTab, section: CmsSection): AdminNavItem {
  if (tab !== "content") return tab;
  switch (section) {
    case "profile":
    case "hero":
    case "about":
    case "publications":
    case "endorsements":
    case "cv":
      return section;
    default:
      return "content";
  }
}

export default function AdminDashboard({
  initialTab,
  initialSection,
}: {
  initialTab: DashboardTab;
  initialSection: CmsSection;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<DashboardTab>(initialTab);
  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [activeSection, setActiveSection] = useState<CmsSection>(initialSection);
  const [sectionText, setSectionText] = useState("");
  const [mediaKind, setMediaKind] = useState<"image" | "video" | "document">("image");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [blogForm, setBlogForm] = useState<BlogForm>(EMPTY_BLOG_FORM);
  const [blogFormBaseline, setBlogFormBaseline] = useState<BlogForm>(EMPTY_BLOG_FORM);
  const [search, setSearch] = useState("");

  const dataRef = useRef(data);
  const activeSectionRef = useRef(activeSection);
  const sectionTextRef = useRef(sectionText);
  const selectedFileRef = useRef(selectedFile);
  const blogFormRef = useRef(blogForm);
  const selectedSection = CMS_SECTIONS.find((section) => section.id === activeSection);
  const savedSectionText = data ? JSON.stringify(data.content[activeSection], null, 2) : "";
  const sectionIsDirty = Boolean(data && sectionText !== savedSectionText);
  const blogFormIsDirty = JSON.stringify(blogForm) !== JSON.stringify(blogFormBaseline);
  const { confirmNavigation } = useUnsavedChanges(sectionIsDirty || selectedFile !== null || blogFormIsDirty);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/cms", { cache: "no-store" });
      const result = (await response.json().catch(() => null)) as ApiResponse<DashboardData> | null;
      if (response.status === 401) {
        window.location.replace("/admin/login");
        return;
      }
      if (!response.ok || !result?.content || !result.blogPosts || !result.inquiries || !result.media) {
        throw new Error(result?.error ?? "Dashboard data could not be loaded.");
      }
      const nextData = {
        content: result.content,
        blogPosts: result.blogPosts,
        inquiries: result.inquiries,
        media: result.media,
      };
      const currentSection = activeSectionRef.current;
      const currentSectionText = sectionTextRef.current;
      const currentData = dataRef.current;
      const previousSavedText = currentData
        ? JSON.stringify(currentData.content[currentSection], null, 2)
        : null;
      const nextSectionText = previousSavedText !== null && currentSectionText !== previousSavedText
        ? currentSectionText
        : JSON.stringify(nextData.content[currentSection], null, 2);
      dataRef.current = nextData;
      sectionTextRef.current = nextSectionText;
      setData(nextData);
      setSectionText(nextSectionText);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Dashboard data could not be loaded.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    dataRef.current = data;
    activeSectionRef.current = activeSection;
    sectionTextRef.current = sectionText;
    selectedFileRef.current = selectedFile;
    blogFormRef.current = blogForm;
  }, [data, activeSection, sectionText, selectedFile, blogForm]);

  useEffect(() => {
    queueMicrotask(() => {
      void loadData();
    });
  }, [loadData]);

  function selectSection(section: CmsSection) {
    const currentSection = activeSectionRef.current;
    const currentData = dataRef.current;
    if (section === currentSection || !confirmNavigation()) return;
    const nextText = currentData ? JSON.stringify(currentData.content[section], null, 2) : "";
    activeSectionRef.current = section;
    sectionTextRef.current = nextText;
    selectedFileRef.current = null;
    setActiveSection(section);
    setSectionText(nextText);
    setSelectedFile(null);
  }

  function updateSectionText(text: string) {
    sectionTextRef.current = text;
    setSectionText(text);
  }

  function getSectionUrl(field: string): string {
    try {
      const sectionData: unknown = JSON.parse(sectionText);
      if (!isRecord(sectionData)) return "";
      const value = sectionData[field];
      return typeof value === "string" ? value : "";
    } catch {
      return "";
    }
  }

  function updateSectionUrl(field: string, value: string) {
    let sectionData: unknown;
    try {
      sectionData = JSON.parse(sectionText);
    } catch {
      setError("Correct the section JSON before editing its image URL.");
      return;
    }
    if (!isRecord(sectionData)) {
      setError("The section JSON must be an object before editing its image URL.");
      return;
    }

    updateSectionText(JSON.stringify({ ...sectionData, [field]: value }, null, 2));
    setError("");
    setMessage("");
  }

  function trackUploadedMedia(asset: UploadedMediaAsset) {
    const current = dataRef.current;
    if (!current) return;
    const nextData = { ...current, media: [asset, ...current.media.filter((item) => item.id !== asset.id)] };
    dataRef.current = nextData;
    setData(nextData);
  }

  const publishedPosts = data?.blogPosts.filter((post) => post.published).length ?? 0;
  const unreadInquiries = data?.inquiries.filter((inquiry) => inquiry.status === "UNREAD").length ?? 0;
  const filteredPosts = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return data?.blogPosts ?? [];
    return (data?.blogPosts ?? []).filter((post) =>
      `${post.title} ${post.category} ${post.slug}`.toLowerCase().includes(query)
    );
  }, [data?.blogPosts, search]);

  function chooseTab(tab: DashboardTab) {
    if (tab === "projects") {
      if (!confirmNavigation()) return;
      markAdminInternalNavigation("/admin/projects");
      router.push("/admin/projects");
      return;
    }
    if (tab === "skills") {
      if (!confirmNavigation()) return;
      markAdminInternalNavigation("/admin/skills");
      router.push("/admin/skills");
      return;
    }
    if (tab === "experience") {
      if (!confirmNavigation()) return;
      markAdminInternalNavigation("/admin/experience");
      router.push("/admin/experience");
      return;
    }
    if (tab === "education") {
      if (!confirmNavigation()) return;
      markAdminInternalNavigation("/admin/education");
      router.push("/admin/education");
      return;
    }
    if (tab === "blog") {
      if (!confirmNavigation()) return;
      markAdminInternalNavigation("/admin/blog");
      router.push("/admin/blog");
      return;
    }
    if (tab === "inbox") {
      if (!confirmNavigation()) return;
      markAdminInternalNavigation("/admin/contact");
      router.push("/admin/contact");
      return;
    }
    setActiveTab(tab);
    setMessage("");
    setError("");
  }

  function setCurrentBlogForm(nextForm: BlogForm) {
    blogFormRef.current = nextForm;
    setBlogForm(nextForm);
  }

  function changeBlogForm(nextForm: BlogForm) {
    if (isSaving || !confirmNavigation()) return false;
    setCurrentBlogForm(nextForm);
    setBlogFormBaseline(nextForm);
    return true;
  }

  function updateBlogForm(patch: Partial<BlogForm>) {
    setCurrentBlogForm({ ...blogFormRef.current, ...patch });
  }

  async function saveSection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submittedSection = activeSectionRef.current;
    const submittedText = sectionTextRef.current;
    setIsSaving(true);
    setMessage("");
    setError("");
    try {
      let sectionData: unknown;
      try {
        sectionData = JSON.parse(submittedText);
      } catch {
        throw new Error("The editor contains invalid JSON. Correct it before saving.");
      }

      const response = await fetch("/api/admin/cms", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: submittedSection, data: sectionData }),
      });
      const result = (await response.json().catch(() => null)) as ApiResponse<unknown> | null;
      if (!response.ok || !result?.ok) throw new Error(result?.error ?? "Content could not be saved.");
      const currentData = dataRef.current;
      if (currentData) {
        const nextData = {
          ...currentData,
          content: { ...currentData.content, [submittedSection]: sectionData },
        };
        dataRef.current = nextData;
        setData(nextData);
        if (
          activeSectionRef.current === submittedSection
          && sectionTextRef.current === submittedText
        ) {
          const normalizedText = JSON.stringify(sectionData, null, 2);
          sectionTextRef.current = normalizedText;
          setSectionText(normalizedText);
        }
      }
      setMessage(`${CMS_SECTIONS.find((section) => section.id === submittedSection)?.label ?? "Content"} saved and published.`);
      await loadData();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Content could not be saved.");
    } finally {
      setIsSaving(false);
    }
  }

  async function uploadMedia(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const uploadedFile = selectedFileRef.current;
    if (!uploadedFile) {
      setError("Choose a file before uploading.");
      return;
    }
    setIsSaving(true);
    setError("");
    setMessage("");
    const formData = new FormData();
    formData.set("file", uploadedFile);
    formData.set("kind", mediaKind);
    try {
      const response = await fetch("/api/admin/media", { method: "POST", body: formData });
      const result = (await response.json().catch(() => null)) as ApiResponse<unknown> | null;
      if (!response.ok || !result?.ok) throw new Error(result?.error ?? "Upload failed.");
      if (selectedFileRef.current === uploadedFile) {
        selectedFileRef.current = null;
        setSelectedFile(null);
      }
      setMessage("File uploaded to the media library.");
      await loadData();
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Upload failed.");
    } finally {
      setIsSaving(false);
    }
  }

  async function deleteMedia(asset: MediaAsset) {
    if (!window.confirm(`Permanently delete "${asset.originalFilename}" from Cloudinary?`)) return;
    setIsSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/media", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: asset.id }),
      });
      const result = (await response.json().catch(() => null)) as ApiResponse<unknown> | null;
      if (!response.ok || !result?.ok) throw new Error(result?.error ?? "Media could not be deleted.");
      setMessage("Media asset deleted.");
      await loadData();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Media could not be deleted.");
    } finally {
      setIsSaving(false);
    }
  }

  async function copyMediaUrl(asset: MediaAsset) {
    try {
      await navigator.clipboard.writeText(asset.secureUrl);
      setMessage(`Copied URL for ${asset.originalFilename}.`);
      setError("");
    } catch (copyError) {
      console.error("[admin] Unable to copy media URL:", copyError);
      setError("The media URL could not be copied. Open the asset and copy its address.");
    }
  }

  async function saveBlogPost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submittedForm = { ...blogFormRef.current };
    setIsSaving(true);
    setError("");
    setMessage("");
    const payload = toBlogPayload(submittedForm);
    try {
      const editing = Boolean(submittedForm.id);
      const response = await fetch("/api/admin/cms", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          editing
            ? { kind: "blog", id: submittedForm.id, data: payload }
            : payload
        ),
      });
      const result = (await response.json().catch(() => null)) as ApiResponse<unknown> | null;
      if (!response.ok || !result?.ok || !result.post) throw new Error(result?.error ?? "Blog post could not be saved.");
      const savedForm = blogFormFromPost(result.post);
      if (JSON.stringify(blogFormRef.current) === JSON.stringify(submittedForm)) {
        setCurrentBlogForm(EMPTY_BLOG_FORM);
        setBlogFormBaseline(EMPTY_BLOG_FORM);
      } else {
        const latestForm = blogFormRef.current.id ? blogFormRef.current : { ...blogFormRef.current, id: result.post.id };
        setCurrentBlogForm(latestForm);
        setBlogFormBaseline(savedForm);
      }
      setMessage(editing ? "Blog post updated." : "Blog post created.");
      await loadData();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Blog post could not be saved.");
    } finally {
      setIsSaving(false);
    }
  }

  function editBlogPost(post: BlogPost) {
    if (!changeBlogForm(blogFormFromPost(post))) return;
    document.getElementById("admin-blog-editor")?.scrollIntoView({ behavior: "smooth" });
  }

  async function updateBlogPost(post: BlogPost, patch: Partial<BlogPost>) {
    setIsSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/cms", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "blog", id: post.id, data: patch }),
      });
      const result = (await response.json().catch(() => null)) as ApiResponse<unknown> | null;
      if (!response.ok || !result?.ok) throw new Error(result?.error ?? "Blog post could not be updated.");
      setMessage("Blog post status updated.");
      await loadData();
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Blog post could not be updated.");
    } finally {
      setIsSaving(false);
    }
  }

  async function deleteRecord(kind: "blog" | "inquiry", id: string) {
    if (!window.confirm(`Delete this ${kind === "blog" ? "blog post" : "contact inquiry"}? This cannot be undone.`)) return;
    setIsSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/cms", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, id }),
      });
      const result = (await response.json().catch(() => null)) as ApiResponse<unknown> | null;
      if (!response.ok || !result?.ok) throw new Error(result?.error ?? "Record could not be deleted.");
      setMessage(kind === "blog" ? "Blog post deleted." : "Inquiry deleted.");
      await loadData();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Record could not be deleted.");
    } finally {
      setIsSaving(false);
    }
  }

  async function updateInquiry(inquiry: Inquiry, status: RecordStatus) {
    setIsSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/cms", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "inquiry", id: inquiry.id, status }),
      });
      const result = (await response.json().catch(() => null)) as ApiResponse<unknown> | null;
      if (!response.ok || !result?.ok) throw new Error(result?.error ?? "Inquiry status could not be updated.");
      setMessage("Inquiry status updated.");
      await loadData();
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Inquiry status could not be updated.");
    } finally {
      setIsSaving(false);
    }
  }

  function updateFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    selectedFileRef.current = file;
    setSelectedFile(file);
  }

  const activeTitle =
    activeTab === "overview"
      ? "Dashboard overview"
      : NAV_ITEMS.find((item) => item.id === activeTab)?.label ?? "Dashboard";
  const activeSidebarItem = getActiveSidebarItem(activeTab, activeSection);
  const sectionImageFields =
    activeSection === "hero"
      ? [
          { key: "portraitUrl", label: "Homepage portrait" },
          { key: "heroVisualUrl", label: "Homepage hero image" },
        ]
      : activeSection === "about"
        ? [{ key: "spotlightMediaUrl", label: "About section image" }]
        : [];
  let canEditSectionImageUrls = false;
  try {
    canEditSectionImageUrls = isRecord(JSON.parse(sectionText));
  } catch {
    canEditSectionImageUrls = false;
  }

  return (
    <div className="admin-dashboard-theme">
      <AdminWorkspaceSidebar activeItem={activeSidebarItem} unreadCount={unreadInquiries} />

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-breadcrumb">
            <span>Workspace</span><ChevronRight aria-hidden="true" /><strong>{activeTitle}</strong>
          </div>
          <div className="admin-topbar-right">
            <span className="admin-live-indicator"><i /> Portfolio active</span>
            <span className="admin-avatar" aria-label="Bigyan Sanjyal">BS</span>
          </div>
        </header>

        <div className="admin-content">
          <div className="admin-page-heading">
            <div>
              <p className="admin-eyebrow">PORTFOLIO MANAGEMENT</p>
              <h1>{activeTitle}</h1>
              <p className="admin-page-subtitle">
                {activeTab === "overview"
                  ? "Manage your portfolio content, media, writing, and messages."
                  : activeTab === "content"
                    ? "Edit the information displayed across your public portfolio."
                    : activeTab === "media"
                      ? "Upload and organize image, video, and document assets."
                      : activeTab === "blog"
                        ? "Create, update, and publish portfolio articles."
                        : "Review and respond to messages from your contact form."}
              </p>
            </div>
            {activeTab === "overview" && (
              <button type="button" className="admin-button admin-button-secondary" onClick={() => void loadData()}>
                <Activity aria-hidden="true" /> Refresh data
              </button>
            )}
          </div>

          {message && <div className="admin-alert is-success" role="status"><Check aria-hidden="true" />{message}<button type="button" onClick={() => setMessage("")} aria-label="Dismiss message"><X aria-hidden="true" /></button></div>}
          {error && <div className="admin-alert is-error" role="alert"><CircleHelp aria-hidden="true" />{error}<button type="button" onClick={() => setError("")} aria-label="Dismiss error"><X aria-hidden="true" /></button></div>}

          {isLoading ? (
            <div className="admin-loading" role="status"><span className="admin-spinner" />Loading dashboard data…</div>
          ) : !data ? (
            <section className="admin-empty-state">
              <CircleHelp aria-hidden="true" />
              <h2>Dashboard data is unavailable</h2>
              <p>Check that the database is configured and the CMS migration has been applied.</p>
              <button type="button" className="admin-button admin-button-primary" onClick={() => void loadData()}>Try again</button>
            </section>
          ) : activeTab === "overview" ? (
            <Overview
              data={data}
              publishedPosts={publishedPosts}
              unreadInquiries={unreadInquiries}
              onSelect={chooseTab}
            />
          ) : activeTab === "content" ? (
            <section className="admin-content-grid">
              <div className="admin-card admin-section-picker">
                <div className="admin-card-heading"><div><h2>Content sections</h2><p>Choose an area to edit</p></div><FolderKanban aria-hidden="true" /></div>
                <div className="admin-section-list">
                  {CMS_SECTIONS.map((section) => (
                    <button
                      type="button"
                      key={section.id}
                      className={`admin-section-option${activeSection === section.id ? " is-active" : ""}`}
                      onClick={() => selectSection(section.id)}
                    >
                      <span><strong>{section.label}</strong><small>{section.description}</small></span>
                      <ChevronRight aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>
              <form className={`admin-card admin-json-editor${sectionImageFields.length ? " has-inline-media" : ""}`} onSubmit={saveSection}>
                <div className="admin-card-heading">
                  <div><h2>{selectedSection?.label}</h2><p>{selectedSection?.description}</p></div>
                  <span className="admin-edit-badge">JSON EDITOR</span>
                </div>
                {sectionImageFields.length > 0 && (
                  <div className="admin-inline-media-fields">
                    <p className="admin-field-help">{canEditSectionImageUrls ? "Uploads update this section's draft JSON only. Use Save and publish below to save the change." : "Correct the section JSON before using these upload fields."}</p>
                    <div>
                      {sectionImageFields.map((field) => (
                        <CloudinaryUrlField
                          key={field.key}
                          className="admin-field"
                          label={field.label}
                          value={getSectionUrl(field.key)}
                          onChange={(value) => updateSectionUrl(field.key, value)}
                          kind="image"
                          placeholder="https://… or /images/file.webp"
                          disabled={!canEditSectionImageUrls}
                          onUploaded={trackUploadedMedia}
                        />
                      ))}
                    </div>
                  </div>
                )}
                <label className="admin-field-label" htmlFor="cms-section-json">Section data</label>
                <textarea
                  id="cms-section-json"
                  className="admin-code-editor"
                  spellCheck={false}
                  value={sectionText}
                onChange={(event) => updateSectionText(event.target.value)}
                  aria-describedby="cms-editor-help"
                />
                <p id="cms-editor-help" className="admin-field-help">
                  Keep the JSON structure intact. Saving validates values before they appear on the public site.
                </p>
                <div className="admin-form-actions">
                  <button type="button" className="admin-button admin-button-secondary" onClick={() => updateSectionText(JSON.stringify(data.content[activeSection], null, 2))}>Discard changes</button>
                  <button type="submit" className="admin-button admin-button-primary" disabled={isSaving}><Save aria-hidden="true" />{isSaving ? "Saving…" : "Save and publish"}</button>
                </div>
              </form>
            </section>
          ) : activeTab === "media" ? (
            <section className="admin-stack">
              <form className="admin-card admin-upload-card" onSubmit={(event) => void uploadMedia(event)}>
                <div className="admin-card-heading"><div><h2>Add media</h2><p>Files are validated and uploaded to your Cloudinary account.</p></div><CloudUpload aria-hidden="true" /></div>
                <div className="admin-upload-controls">
                  <label className="admin-field">
                    <span>Asset type</span>
                    <select value={mediaKind} onChange={(event) => setMediaKind(event.target.value as typeof mediaKind)}>
                      <option value="image">Image</option><option value="video">Video</option><option value="document">Document / CV</option>
                    </select>
                  </label>
                  <label className="admin-file-picker">
                    <Upload aria-hidden="true" />
                    <span>{selectedFile ? selectedFile.name : "Choose a file"}</span>
                    <small>{selectedFile ? formatBytes(selectedFile.size) : "Maximum size depends on asset type"}</small>
                    <input type="file" accept={mediaKind === "image" ? "image/jpeg,image/png,image/webp,image/avif" : mediaKind === "video" ? "video/mp4,video/webm,video/quicktime" : ".pdf,.doc,.docx"} onChange={updateFile} />
                  </label>
                  <button type="submit" className="admin-button admin-button-primary" disabled={isSaving || !selectedFile}><CloudUpload aria-hidden="true" />{isSaving ? "Uploading…" : "Upload asset"}</button>
                </div>
              </form>

              <div className="admin-card">
                <div className="admin-card-heading"><div><h2>Media library</h2><p>{data.media.length} stored {data.media.length === 1 ? "asset" : "assets"}</p></div><ImageIcon aria-hidden="true" /></div>
                {data.media.length === 0 ? (
                  <div className="admin-inline-empty"><ImageIcon aria-hidden="true" /><p>Your uploaded assets will appear here.</p></div>
                ) : (
                  <div className="admin-media-grid">
                    {data.media.map((asset) => (
                      <article key={asset.id} className="admin-media-card">
                        <div className="admin-media-preview">
                          {asset.resourceType === "image" ? <NextImage src={asset.secureUrl} alt="" fill sizes="(max-width: 700px) 50vw, 25vw" unoptimized /> : <FileText aria-hidden="true" />}
                          <a href={asset.secureUrl} target="_blank" rel="noreferrer" aria-label={`Open ${asset.originalFilename}`}><ArrowUpRight aria-hidden="true" /></a>
                        </div>
                        <div className="admin-media-info"><strong title={asset.originalFilename}>{asset.originalFilename}</strong><span>{asset.format.toUpperCase()} · {formatBytes(asset.bytes)}</span><button type="button" onClick={() => void copyMediaUrl(asset)}><Copy aria-hidden="true" />Copy URL</button></div>
                        <button type="button" className="admin-icon-button is-danger" onClick={() => void deleteMedia(asset)} disabled={isSaving} aria-label={`Delete ${asset.originalFilename}`}><Trash2 aria-hidden="true" /></button>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </section>
          ) : activeTab === "blog" ? (
            <section className="admin-stack">
              <form id="admin-blog-editor" className="admin-card admin-blog-form" onSubmit={(event) => void saveBlogPost(event)}>
                <div className="admin-card-heading"><div><h2>{blogForm.id ? "Edit article" : "Create article"}</h2><p>Write and manage technical blog content.</p></div><BookOpen aria-hidden="true" /></div>
                <div className="admin-form-grid">
                  <label className="admin-field"><span>Title</span><input required maxLength={300} value={blogForm.title} onChange={(event) => updateBlogForm({ title: event.target.value })} /></label>
                  <label className="admin-field"><span>URL slug</span><input required maxLength={120} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={blogForm.slug} onChange={(event) => updateBlogForm({ slug: event.target.value })} /></label>
                  <label className="admin-field"><span>Category</span><input required maxLength={120} value={blogForm.category} onChange={(event) => updateBlogForm({ category: event.target.value })} /></label>
                  <label className="admin-field"><span>Reading time</span><input required maxLength={40} value={blogForm.readTime} onChange={(event) => updateBlogForm({ readTime: event.target.value })} /></label>
                  <label className="admin-field admin-field-wide"><span>Excerpt</span><textarea required maxLength={3000} rows={2} value={blogForm.excerpt} onChange={(event) => updateBlogForm({ excerpt: event.target.value })} /></label>
                  <label className="admin-field admin-field-wide"><span>Article content</span><textarea required maxLength={50000} rows={8} value={blogForm.content} onChange={(event) => updateBlogForm({ content: event.target.value })} /></label>
                  <label className="admin-field admin-field-wide"><span>Tags (comma-separated)</span><input value={blogForm.tags} onChange={(event) => updateBlogForm({ tags: event.target.value })} /></label>
                  <label className="admin-field admin-field-wide"><span>Takeaways (one per line)</span><textarea rows={3} value={blogForm.takeaways} onChange={(event) => updateBlogForm({ takeaways: event.target.value })} /></label>
                  <label className="admin-checkbox"><input type="checkbox" checked={blogForm.featured} onChange={(event) => updateBlogForm({ featured: event.target.checked })} /><span>Feature this article</span></label>
                  <label className="admin-checkbox"><input type="checkbox" checked={blogForm.published} onChange={(event) => updateBlogForm({ published: event.target.checked })} /><span>Publish immediately</span></label>
                </div>
                <div className="admin-form-actions">
                  {blogForm.id && <button type="button" className="admin-button admin-button-secondary" onClick={() => changeBlogForm(EMPTY_BLOG_FORM)}>Cancel editing</button>}
                  <button type="submit" className="admin-button admin-button-primary" disabled={isSaving}><Save aria-hidden="true" />{isSaving ? "Saving…" : blogForm.id ? "Save changes" : "Create article"}</button>
                </div>
              </form>
              <div className="admin-card">
                <div className="admin-card-heading"><div><h2>All articles</h2><p>{data.blogPosts.length} total · {publishedPosts} published</p></div><BookOpen aria-hidden="true" /></div>
                <label className="admin-search"><Search aria-hidden="true" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title, category, or slug" /></label>
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead><tr><th>Article</th><th>Status</th><th>Updated</th><th>Actions</th></tr></thead>
                    <tbody>{filteredPosts.map((post) => (
                      <tr key={post.id}>
                        <td><strong>{post.title}</strong><span>/{post.slug}</span></td>
                        <td><span className={`admin-status-pill${post.published ? " is-published" : ""}`}>{post.published ? "Published" : "Draft"}</span></td>
                        <td>{formatDate(post.createdAt)}</td>
                        <td><div className="admin-row-actions"><button type="button" onClick={() => editBlogPost(post)}>Edit</button><button type="button" onClick={() => void updateBlogPost(post, { published: !post.published })}>{post.published ? "Unpublish" : "Publish"}</button><button type="button" className="is-danger" onClick={() => void deleteRecord("blog", post.id)} aria-label={`Delete ${post.title}`}><Trash2 aria-hidden="true" /></button></div></td>
                      </tr>
                    ))}</tbody>
                  </table>
                  {filteredPosts.length === 0 && <p className="admin-table-empty">No blog posts match your search.</p>}
                </div>
              </div>
            </section>
          ) : (
            <section className="admin-card">
              <div className="admin-card-heading"><div><h2>Contact messages</h2><p>{data.inquiries.length} recent inquiries · {unreadInquiries} unread</p></div><Mail aria-hidden="true" /></div>
              {data.inquiries.length === 0 ? (
                <div className="admin-inline-empty"><Mail aria-hidden="true" /><p>New contact form submissions will appear here.</p></div>
              ) : (
                <div className="admin-inquiry-list">
                  {data.inquiries.map((inquiry) => (
                    <article key={inquiry.id} className={`admin-inquiry-card${inquiry.status === "UNREAD" ? " is-unread" : ""}`}>
                      <div className="admin-inquiry-head">
                        <div><span className={`admin-status-pill ${inquiry.status === "UNREAD" ? "is-unread-pill" : ""}`}>{inquiry.status.toLowerCase()}</span><time>{formatDate(inquiry.createdAt)}</time></div>
                        <label className="admin-status-select"><span className="sr-only">Inquiry status</span><select value={inquiry.status} onChange={(event) => void updateInquiry(inquiry, event.target.value as RecordStatus)} disabled={isSaving}><option value="UNREAD">Unread</option><option value="READ">Read</option><option value="ARCHIVED">Archived</option></select><ChevronDown aria-hidden="true" /></label>
                      </div>
                      <h3>{inquiry.subject}</h3>
                      <p className="admin-inquiry-topic">{inquiry.topic}{inquiry.organization ? ` · ${inquiry.organization}` : ""}</p>
                      <p className="admin-inquiry-message">{inquiry.message}</p>
                      <div className="admin-inquiry-foot"><span><strong>{inquiry.name}</strong> · <a href={`mailto:${inquiry.email}`}>{inquiry.email}</a></span><button type="button" className="admin-icon-button is-danger" onClick={() => void deleteRecord("inquiry", inquiry.id)} aria-label={`Delete inquiry from ${inquiry.name}`}><Trash2 aria-hidden="true" /></button></div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          <footer className="admin-footer"><span>Portfolio CMS</span><span>Changes are stored securely and served from your database.</span></footer>
        </div>
      </div>
    </div>
  );
}

function Overview({
  data,
  publishedPosts,
  unreadInquiries,
  onSelect,
}: {
  data: DashboardData;
  publishedPosts: number;
  unreadInquiries: number;
  onSelect: (tab: DashboardTab) => void;
}) {
  const projects = Array.isArray(data.content.projects) ? data.content.projects.length : 0;
  const skills = Array.isArray(data.content.skills) ? data.content.skills.length : 0;
  const recentInquiries = data.inquiries.slice(0, 4);

  return (
    <div className="admin-overview">
      <section className="admin-welcome-banner">
        <div>
          <span className="admin-welcome-kicker"><span /> CONTENT WORKSPACE</span>
          <h2>Your portfolio, <em>in your hands.</em></h2>
          <p>Make edits to your site and keep your professional story up to date.</p>
          <button type="button" className="admin-button admin-button-bright" onClick={() => onSelect("content")}><FolderKanban aria-hidden="true" />Edit portfolio content</button>
        </div>
        <div className="admin-welcome-art" aria-hidden="true">
          <div className="admin-art-ring admin-art-ring-one" /><div className="admin-art-ring admin-art-ring-two" />
          <span className="admin-art-center"><Code2 /></span><span className="admin-art-chip admin-art-chip-one">CMS</span><span className="admin-art-chip admin-art-chip-two">LIVE</span><span className="admin-art-chip admin-art-chip-three">01</span>
        </div>
      </section>

      <section className="admin-stat-grid" aria-label="Portfolio summary">
        <StatCard icon={FolderKanban} label="Project entries" value={projects} hint="Portfolio projects" tint="blue" />
        <StatCard icon={GraduationCap} label="Skill groups" value={skills} hint="Technical categories" tint="violet" />
        <StatCard icon={BookOpen} label="Published articles" value={publishedPosts} hint={`${data.blogPosts.length} total articles`} tint="orange" />
        <StatCard icon={Mail} label="Unread messages" value={unreadInquiries} hint={`${data.inquiries.length} recent inquiries`} tint="green" />
      </section>

      <div className="admin-overview-columns">
        <section className="admin-card admin-quick-actions">
          <div className="admin-card-heading"><div><h2>Quick actions</h2><p>Common workspace tasks</p></div><Activity aria-hidden="true" /></div>
          <div className="admin-action-grid">
            <button type="button" onClick={() => onSelect("content")}><span className="admin-action-icon is-blue"><FileText /></span><span><strong>Edit site content</strong><small>Manage homepage and sections</small></span><ChevronRight /></button>
            <button type="button" onClick={() => onSelect("media")}><span className="admin-action-icon is-violet"><ImageIcon /></span><span><strong>Upload media</strong><small>Add images and documents</small></span><ChevronRight /></button>
            <button type="button" onClick={() => onSelect("blog")}><span className="admin-action-icon is-orange"><Plus /></span><span><strong>Write an article</strong><small>Create or update a post</small></span><ChevronRight /></button>
            <button type="button" onClick={() => onSelect("inbox")}><span className="admin-action-icon is-green"><Mail /></span><span><strong>Review messages</strong><small>{unreadInquiries} unread inquiries</small></span><ChevronRight /></button>
          </div>
        </section>

        <section className="admin-card admin-recent-inquiries">
          <div className="admin-card-heading"><div><h2>Recent inquiries</h2><p>Latest contact form submissions</p></div><button type="button" className="admin-text-link" onClick={() => onSelect("inbox")}>Open inbox <ArrowUpRight aria-hidden="true" /></button></div>
          {recentInquiries.length === 0 ? <div className="admin-inline-empty"><Mail aria-hidden="true" /><p>No messages to review yet.</p></div> : (
            <div className="admin-recent-list">{recentInquiries.map((inquiry) => (
              <button type="button" key={inquiry.id} onClick={() => onSelect("inbox")} className="admin-recent-item">
                <span className={`admin-recent-avatar${inquiry.status === "UNREAD" ? " is-new" : ""}`}>{inquiry.name.trim().slice(0, 1).toUpperCase()}</span>
                <span className="admin-recent-copy"><strong>{inquiry.name}</strong><small>{inquiry.subject}</small></span>
                <time>{formatDate(inquiry.createdAt)}</time>
              </button>
            ))}</div>
          )}
        </section>
      </div>

      <section className="admin-card admin-site-health">
        <div className="admin-card-heading"><div><h2>Workspace status</h2><p>Portfolio content and services</p></div><ShieldCheck aria-hidden="true" /></div>
        <div className="admin-health-items">
          <div><span className="admin-health-check"><Check /></span><span><strong>Content storage</strong><small>Database connection available</small></span><b>Connected</b></div>
          <div><span className="admin-health-check"><Check /></span><span><strong>Public portfolio</strong><small>Content changes update public pages</small></span><b>Active</b></div>
          <div><span className="admin-health-neutral"><ImageIcon /></span><span><strong>Media storage</strong><small>Cloudinary credentials are configured separately</small></span><b className="is-optional">Optional</b></div>
        </div>
      </section>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  tint,
}: {
  icon: typeof LayoutDashboard;
  label: string;
  value: number;
  hint: string;
  tint: string;
}) {
  return (
    <article className="admin-stat-card">
      <div className={`admin-stat-icon is-${tint}`}><Icon aria-hidden="true" /></div>
      <span className="admin-stat-label">{label}</span>
      <strong className="admin-stat-value">{value}</strong>
      <span className="admin-stat-hint">{hint}</span>
    </article>
  );
}
