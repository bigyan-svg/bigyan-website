"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Archive,
  CalendarDays,
  Check,
  ExternalLink,
  FileText,
  Mail,
  MapPin,
  MessageSquareText,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from "lucide-react";
import "@/app/admin/contact/contact-manager.css";
import AdminWorkspaceSidebar from "@/components/admin/AdminWorkspaceSidebar";
import CloudinaryUrlField from "@/components/admin/CloudinaryUrlField";
import { isUnmodifiedNavigationClick, useUnsavedChanges } from "@/components/admin/UnsavedChangesProvider";
import {
  clearAdminInternalNavigation,
  markAdminInternalNavigation,
} from "@/components/admin/AdminSessionLifecycle";

type InquiryStatus = "UNREAD" | "READ" | "ARCHIVED";
type FeedFilter = "ALL" | InquiryStatus;

interface Inquiry {
  id: string;
  topic: string;
  name: string;
  email: string;
  organization: string | null;
  subject: string;
  message: string;
  status: InquiryStatus;
  createdAt: string;
}

interface ContactProfile {
  name: string;
  title: string;
  email: string;
  phone: string;
  address: string;
  website: string;
  github: string;
  linkedin: string;
  summary: string;
}

interface ContactHero {
  availability: string;
  [key: string]: unknown;
}

interface BookingSlot {
  id: string;
  label: string;
  enabled: boolean;
}

interface WorkflowStep {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  assetTitle: string;
  assetFormat: string;
  assetUrl: string;
}

interface PlatformLink {
  id: string;
  platform: string;
  title: string;
  url: string;
  category: string;
}

interface ContactAsset {
  id: string;
  title: string;
  format: string;
  url: string;
}

interface ContactStudio {
  responseTime: string;
  officeHours: string;
  timeZone: string;
  showLocalTime: boolean;
  calendar: { provider: string; bookingUrl: string };
  bookingSlots: BookingSlot[];
  workflow: WorkflowStep[];
  links: PlatformLink[];
  assets: ContactAsset[];
}

interface CmsContent {
  profile: ContactProfile;
  hero: ContactHero;
  contactStudio: ContactStudio;
}

interface ContactData {
  content: CmsContent;
  inquiries: Inquiry[];
}

interface ApiResponse {
  ok?: boolean;
  error?: string;
  content?: CmsContent;
  inquiries?: Inquiry[];
  inquiry?: Inquiry;
}

const EMPTY_INQUIRIES: Inquiry[] = [];
const FILTERS: { id: FeedFilter; label: string }[] = [
  { id: "ALL", label: "All messages" },
  { id: "UNREAD", label: "Unread" },
  { id: "READ", label: "Reviewed" },
  { id: "ARCHIVED", label: "Archived" },
];

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function ContactManager() {
  const [data, setData] = useState<ContactData | null>(null);
  const [draft, setDraft] = useState<ContactData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState<FeedFilter>("ALL");
  const [search, setSearch] = useState("");

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/cms", { cache: "no-store" });
      const result = (await response.json().catch(() => null)) as ApiResponse | null;
      if (response.status === 401) {
        window.location.replace("/admin/login");
        return;
      }
      if (!response.ok || !result?.content || !result.inquiries) {
        throw new Error(result?.error ?? "Contact workspace data could not be loaded.");
      }
      const next = { content: result.content, inquiries: result.inquiries };
      setData(next);
      setDraft(structuredClone(next));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Contact workspace data could not be loaded.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => void loadData());
  }, [loadData]);

  const inquiries = data?.inquiries ?? EMPTY_INQUIRIES;
  const unreadCount = inquiries.filter((item) => item.status === "UNREAD").length;
  const reviewedCount = inquiries.filter((item) => item.status === "READ").length;
  const archivedCount = inquiries.filter((item) => item.status === "ARCHIVED").length;
  const dirty = Boolean(data && draft && JSON.stringify(data.content) !== JSON.stringify(draft.content));
  const { confirmNavigation } = useUnsavedChanges(dirty);
  const visibleInquiries = useMemo(() => {
    const query = search.trim().toLowerCase();
    return inquiries.filter((inquiry) => {
      const matchesStatus = filter === "ALL" || inquiry.status === filter;
      const matchesQuery =
        !query ||
        `${inquiry.name} ${inquiry.email} ${inquiry.organization ?? ""} ${inquiry.subject} ${inquiry.topic} ${inquiry.message}`
          .toLowerCase()
          .includes(query);
      return matchesStatus && matchesQuery;
    });
  }, [filter, inquiries, search]);

  function updateStudio(update: (current: ContactStudio) => ContactStudio) {
    setDraft((current) => current
      ? { ...current, content: { ...current.content, contactStudio: update(current.content.contactStudio) } }
      : current);
  }

  function updateProfile<K extends keyof ContactProfile>(key: K, value: ContactProfile[K]) {
    setDraft((current) => current
      ? { ...current, content: { ...current.content, profile: { ...current.content.profile, [key]: value } } }
      : current);
  }

  function updateAvailability(value: string) {
    setDraft((current) => current
      ? { ...current, content: { ...current.content, hero: { ...current.content.hero, availability: value } } }
      : current);
  }

  async function saveSection(section: "profile" | "hero" | "contactStudio", sectionData: unknown) {
    const response = await fetch("/api/admin/cms", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ section, data: sectionData }),
    });
    const result = (await response.json().catch(() => null)) as ApiResponse | null;
    if (!response.ok || !result?.ok) {
      throw new Error(result?.error ?? `The ${section} settings could not be saved.`);
    }
  }

  async function saveSettings() {
    if (!draft) return;
    const submittedDraft = structuredClone(draft);
    setIsSaving(true);
    setError("");
    setNotice("");
    try {
      await saveSection("profile", submittedDraft.content.profile);
      setData((current) => current
        ? { ...current, content: { ...current.content, profile: structuredClone(submittedDraft.content.profile) } }
        : current);
      await saveSection("hero", submittedDraft.content.hero);
      setData((current) => current
        ? { ...current, content: { ...current.content, hero: structuredClone(submittedDraft.content.hero) } }
        : current);
      await saveSection("contactStudio", submittedDraft.content.contactStudio);
      setData((current) => current
        ? { ...current, content: { ...current.content, contactStudio: structuredClone(submittedDraft.content.contactStudio) } }
        : current);
      setNotice("Contact settings and collaboration content saved.");
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? `${saveError.message} Because these settings are saved separately, reload to verify which sections were updated.`
          : "Contact settings could not be saved. Reload to verify saved sections."
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function updateInquiry(inquiry: Inquiry, status: InquiryStatus) {
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/cms", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "inquiry", id: inquiry.id, status }),
      });
      const result = (await response.json().catch(() => null)) as ApiResponse | null;
      if (!response.ok || !result?.ok) throw new Error(result?.error ?? "Inquiry status could not be updated.");
      setData((current) => current
        ? { ...current, inquiries: current.inquiries.map((item) => item.id === inquiry.id ? { ...item, status } : item) }
        : current);
      setNotice(`Message marked ${status.toLowerCase()}.`);
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Inquiry status could not be updated.");
    }
  }

  async function deleteInquiry(inquiry: Inquiry) {
    if (!window.confirm(`Permanently delete the message from ${inquiry.name}?`)) return;
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/cms", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "inquiry", id: inquiry.id }),
      });
      const result = (await response.json().catch(() => null)) as ApiResponse | null;
      if (!response.ok || !result?.ok) throw new Error(result?.error ?? "Inquiry could not be deleted.");
      setData((current) => current
        ? { ...current, inquiries: current.inquiries.filter((item) => item.id !== inquiry.id) }
        : current);
      setNotice("Inquiry permanently deleted.");
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Inquiry could not be deleted.");
    }
  }

  function addBookingSlot() {
    updateStudio((current) => ({
      ...current,
      bookingSlots: [...current.bookingSlots, { id: makeId("slot"), label: "New consultation slot", enabled: true }],
    }));
  }

  function addWorkflowStep() {
    updateStudio((current) => ({
      ...current,
      workflow: [...current.workflow, {
        id: makeId("step"),
        title: "New collaboration stage",
        subtitle: "",
        description: "",
        assetTitle: "",
        assetFormat: "",
        assetUrl: "",
      }],
    }));
  }

  function addLink() {
    updateStudio((current) => ({
      ...current,
      links: [...current.links, { id: makeId("link"), platform: "Platform", title: "", url: "", category: "" }],
    }));
  }

  function addAsset() {
    updateStudio((current) => ({
      ...current,
      assets: [...current.assets, { id: makeId("asset"), title: "", format: "PDF", url: "" }],
    }));
  }

  if (isLoading) {
    return <div className="contact-admin-theme"><div className="ca-loading" role="status">Loading contact workspace…</div></div>;
  }
  if (!draft || !data) {
    return (
      <div className="contact-admin-theme">
        <div className="ca-load-error" role="alert">
          <h1>Contact workspace unavailable</h1>
          <p>{error || "The CMS did not return contact information."}</p>
          <button type="button" onClick={() => void loadData()}>Retry</button>
        </div>
      </div>
    );
  }

  const studio = draft.content.contactStudio;

  return (
    <div className="contact-admin-theme">
      <div className="ca-status-strip"><span><i /> Currently seeking <strong>{draft.content.hero.availability || "Opportunities"}</strong></span><Link href="/contact" target="_blank">Browse live contact page <ArrowUpRight /></Link></div>
      <AdminWorkspaceSidebar activeItem="inbox" name={draft.content.profile.name} unreadCount={unreadCount} />

      <main className="ca-main">
        <header className="ca-topbar">
          <div className="ca-crumb"><Link href="/admin" onClick={(event) => {
            if (!isUnmodifiedNavigationClick(event)) return;
            if (!confirmNavigation()) {
              clearAdminInternalNavigation();
              event.preventDefault();
              return;
            }
            markAdminInternalNavigation("/admin");
          }}>Admin</Link><span>/</span><strong>Inbox &amp; Active Feed</strong></div>
          <label className="ca-search"><Search /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search messages" aria-label="Search messages" /></label>
          <span className="ca-session"><i /> Active session</span>
        </header>

        <div className="ca-content">
          <div className="ca-page-heading">
            <div><p className="ca-eyebrow">PORTFOLIO MANAGEMENT / INBOX &amp; ACTIVE FEED</p><h1>Contact, Messages &amp;<br className="ca-heading-break" /> Collaboration Settings</h1></div>
            <button type="button" className="ca-button ca-button-primary" onClick={() => void saveSettings()} disabled={isSaving || !dirty}><Save />{isSaving ? "Saving…" : "Save Collaboration Settings"}</button>
          </div>
          {(notice || error) && <div className={`ca-notice${error ? " is-error" : ""}`} role={error ? "alert" : "status"}><span>{error || notice}</span><button type="button" onClick={() => { setError(""); setNotice(""); }} aria-label="Dismiss notification"><X /></button></div>}

          <section className="ca-stat-section">
            <div className="ca-section-intro"><div><p className="ca-eyebrow">PERFORMANCE / INBOX CARDS GRID</p><h2>Inbox overview</h2></div><p>Only received messages are counted.</p></div>
            <div className="ca-stat-grid">
              <StatCard icon={Mail} value={inquiries.length} label="Inquiries in feed" />
              <StatCard icon={MessageSquareText} value={unreadCount} label="Unread messages" />
              <StatCard icon={Check} value={reviewedCount} label="Reviewed" />
              <StatCard icon={Archive} value={archivedCount} label="Archived" />
            </div>
          </section>

          <section className="ca-section" aria-labelledby="ca-direct-title">
            <div className="ca-section-heading"><span>01 /</span><div><h2 id="ca-direct-title">Direct Contact &amp; Availability Manager</h2><p>Public contact information, office hours, response expectations, and scheduling.</p></div></div>
            <div className="ca-settings-card">
              <div className="ca-card-heading"><div><span className="ca-index">01. DIRECT CONTACT &amp; AVAILABILITY INFO</span><h3>Contact details</h3></div><MapPin /></div>
              <div className="ca-fields-grid">
                <Field label="Contact email" value={draft.content.profile.email} onChange={(value) => updateProfile("email", value)} type="email" />
                <Field label="Physical location" value={draft.content.profile.address} onChange={(value) => updateProfile("address", value)} />
                <Field label="Phone number" value={draft.content.profile.phone} onChange={(value) => updateProfile("phone", value)} type="tel" />
                <Field label="Availability label" value={draft.content.hero.availability} onChange={updateAvailability} />
                <Field label="Office hours label" value={studio.officeHours} onChange={(value) => updateStudio((current) => ({ ...current, officeHours: value }))} />
                <Field label="Response time" value={studio.responseTime} onChange={(value) => updateStudio((current) => ({ ...current, responseTime: value }))} />
                <Field label="Time zone" value={studio.timeZone} onChange={(value) => updateStudio((current) => ({ ...current, timeZone: value }))} />
                <label className="ca-show-time"><input type="checkbox" checked={studio.showLocalTime} onChange={(event) => updateStudio((current) => ({ ...current, showLocalTime: event.target.checked }))} /><span>Display local time on the public contact page</span></label>
              </div>
            </div>

            <div className="ca-settings-card ca-calendar-card">
              <div className="ca-card-heading"><div><span className="ca-index">CALENDAR / SCHEDULING INTEGRATION</span><h3>Consultation booking</h3></div><CalendarDays /></div>
              <div className="ca-fields-grid">
                <Field label="Platform selector" value={studio.calendar.provider} onChange={(value) => updateStudio((current) => ({ ...current, calendar: { ...current.calendar, provider: value } }))} placeholder="Calendly, Cal.com, or other" />
                <Field label="Public booking URL" value={studio.calendar.bookingUrl} onChange={(value) => updateStudio((current) => ({ ...current, calendar: { ...current.calendar, bookingUrl: value } }))} placeholder="https://…" type="url" />
              </div>
              <div className="ca-list-heading"><div><h4>Custom booking slots</h4><p>These are labels only; booking availability is managed by your calendar provider.</p></div><button type="button" className="ca-button ca-button-quiet" onClick={addBookingSlot}><Plus />Add slot</button></div>
              <div className="ca-slot-list">
                {studio.bookingSlots.map((slot, index) => (
                  <div className="ca-slot-row" key={slot.id}>
                    <Field label={`Slot ${index + 1}`} value={slot.label} onChange={(value) => updateStudio((current) => ({ ...current, bookingSlots: current.bookingSlots.map((item) => item.id === slot.id ? { ...item, label: value } : item) }))} />
                    <label className="ca-toggle"><input type="checkbox" checked={slot.enabled} onChange={(event) => updateStudio((current) => ({ ...current, bookingSlots: current.bookingSlots.map((item) => item.id === slot.id ? { ...item, enabled: event.target.checked } : item) }))} /><span>{slot.enabled ? "Enabled" : "Hidden"}</span></label>
                    <button className="ca-icon-button is-danger" type="button" onClick={() => updateStudio((current) => ({ ...current, bookingSlots: current.bookingSlots.filter((item) => item.id !== slot.id) }))} aria-label={`Remove ${slot.label}`}><Trash2 /></button>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="ca-section" aria-labelledby="ca-inbox-title">
            <div className="ca-section-heading"><span>02 /</span><div><h2 id="ca-inbox-title">Inbox Messages &amp; Inquiries Feed</h2><p>Review and manage contact form submissions. Replies open your configured email app.</p></div></div>
            <div className="ca-feed-tools">
              <label className="ca-sort"><span className="sr-only">Filter messages</span><select value={filter} onChange={(event) => setFilter(event.target.value as FeedFilter)}>{FILTERS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
              <span>{visibleInquiries.length} message{visibleInquiries.length === 1 ? "" : "s"} shown · newest first</span>
            </div>
            {visibleInquiries.length === 0 ? (
              <div className="ca-empty-feed"><Mail /><h3>{inquiries.length ? "No messages match these filters" : "Your inbox is clear"}</h3><p>{inquiries.length ? "Try a different status or search term." : "New contact form submissions will appear here."}</p></div>
            ) : (
              <div className="ca-feed-list">
                {visibleInquiries.map((inquiry) => (
                  <article className={`ca-inquiry-card${inquiry.status === "UNREAD" ? " is-unread" : ""}`} key={inquiry.id}>
                    <span className="ca-feed-node" aria-hidden="true" />
                    <div className="ca-inquiry-head">
                      <div><span className={`ca-status-pill is-${inquiry.status.toLowerCase()}`}>{inquiry.status === "READ" ? "Reviewed" : inquiry.status.toLowerCase()}</span><time>{formatDate(inquiry.createdAt)}</time></div>
                      <button className="ca-icon-button" type="button" onClick={() => void deleteInquiry(inquiry)} aria-label={`Delete message from ${inquiry.name}`}><Trash2 /></button>
                    </div>
                    <div className="ca-inquiry-content">
                      <div className="ca-inquiry-copy">
                        <div className="ca-inquiry-title"><span className="ca-inquiry-avatar">{inquiry.name.trim().slice(0, 1).toUpperCase()}</span><div><h3>{inquiry.name} <span>({inquiry.subject})</span></h3><p>{inquiry.topic}{inquiry.organization ? ` · ${inquiry.organization}` : ""} · <a href={`mailto:${inquiry.email}`}>{inquiry.email}</a></p></div></div>
                        <p className="ca-message-body">{inquiry.message}</p>
                        <small className="ca-attachment-note">Submitted through the website contact form</small>
                      </div>
                      <aside className="ca-reply-panel">
                        <span className="ca-reply-label"><Mail /> Reply by email</span>
                        <p>Opens your email app; replies are not sent or stored by this site.</p>
                        <a className="ca-button ca-button-primary" href={`mailto:${encodeURIComponent(inquiry.email)}?subject=${encodeURIComponent(`Re: ${inquiry.subject}`)}`}><Mail />Reply</a>
                        <div className="ca-inquiry-actions">
                          {inquiry.status !== "ARCHIVED" && <button type="button" onClick={() => void updateInquiry(inquiry, "ARCHIVED")}><Archive />Archive</button>}
                          {inquiry.status !== "READ" && <button type="button" onClick={() => void updateInquiry(inquiry, "READ")}><Check />Mark reviewed</button>}
                          {inquiry.status !== "UNREAD" && <button type="button" onClick={() => void updateInquiry(inquiry, "UNREAD")}><Mail />Mark unread</button>}
                        </div>
                      </aside>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="ca-section" aria-labelledby="ca-workflow-title">
            <div className="ca-section-heading"><span>03 /</span><div><h2 id="ca-workflow-title">Collaboration Process Workflow Editor</h2><p>Editable stages and optional downloadable templates shown on the public contact page.</p></div></div>
            <div className="ca-workflow-grid">
              {studio.workflow.map((step, index) => (
                <article className="ca-workflow-card" key={step.id}>
                  <div className="ca-step-title"><span>{String(index + 1).padStart(2, "0")} /</span><div><Field label="Stage title" value={step.title} onChange={(value) => updateStudio((current) => ({ ...current, workflow: current.workflow.map((item) => item.id === step.id ? { ...item, title: value } : item) }))} /><Field label="Subtitle" value={step.subtitle} onChange={(value) => updateStudio((current) => ({ ...current, workflow: current.workflow.map((item) => item.id === step.id ? { ...item, subtitle: value } : item) }))} /></div></div>
                  <Field label="Stage description" value={step.description} onChange={(value) => updateStudio((current) => ({ ...current, workflow: current.workflow.map((item) => item.id === step.id ? { ...item, description: value } : item) }))} multiline />
                  <CloudinaryUrlField className="ca-field" label="Optional template URL" value={step.assetUrl} onChange={(assetUrl) => updateStudio((current) => ({ ...current, workflow: current.workflow.map((item) => item.id === step.id ? { ...item, assetUrl } : item) }))} kind="document" type="url" placeholder="https://…" />
                  {step.assetUrl && <div className="ca-template-preview"><FileText /><span>Template link configured</span><a href={step.assetUrl} target="_blank" rel="noreferrer" aria-label="Open template URL"><ExternalLink /></a></div>}
                  <div className="ca-card-actions"><button type="button" disabled={index === 0} onClick={() => updateStudio((current) => ({ ...current, workflow: swap(current.workflow, index, index - 1) }))} aria-label="Move stage up"><ArrowUp /></button><button type="button" disabled={index === studio.workflow.length - 1} onClick={() => updateStudio((current) => ({ ...current, workflow: swap(current.workflow, index, index + 1) }))} aria-label="Move stage down"><ArrowDown /></button><button type="button" className="is-danger" onClick={() => updateStudio((current) => ({ ...current, workflow: current.workflow.filter((item) => item.id !== step.id) }))} aria-label={`Remove ${step.title}`}><Trash2 /></button></div>
                </article>
              ))}
              <button type="button" className="ca-add-card" onClick={addWorkflowStep}><Plus /><span>Add workflow stage</span></button>
            </div>
          </section>

          <section className="ca-section ca-two-column">
            <div>
              <div className="ca-section-heading"><span>04 /</span><div><h2>Platforms &amp; Links</h2><p>Social, research, or collaboration profiles.</p></div></div>
              <div className="ca-manage-card">
                {studio.links.map((item) => (
                  <article className="ca-link-item" key={item.id}>
                    <Field label="Platform" value={item.platform} onChange={(value) => updateStudio((current) => ({ ...current, links: current.links.map((link) => link.id === item.id ? { ...link, platform: value } : link) }))} />
                    <Field label="Display title" value={item.title} onChange={(value) => updateStudio((current) => ({ ...current, links: current.links.map((link) => link.id === item.id ? { ...link, title: value } : link) }))} />
                    <Field label="URL" value={item.url} onChange={(value) => updateStudio((current) => ({ ...current, links: current.links.map((link) => link.id === item.id ? { ...link, url: value } : link) }))} type="url" />
                    <Field label="Category" value={item.category} onChange={(value) => updateStudio((current) => ({ ...current, links: current.links.map((link) => link.id === item.id ? { ...link, category: value } : link) }))} />
                    <button type="button" className="ca-icon-button is-danger" onClick={() => updateStudio((current) => ({ ...current, links: current.links.filter((link) => link.id !== item.id) }))} aria-label={`Remove ${item.platform}`}><Trash2 /></button>
                  </article>
                ))}
                <button type="button" className="ca-add-inline" onClick={addLink}><Plus />Add platform link</button>
              </div>
            </div>
            <div>
              <div className="ca-section-heading"><span>05 /</span><div><h2>Contact &amp; Collaboration Assets</h2><p>Publicly downloadable documents or project resources.</p></div></div>
              <div className="ca-manage-card">
                {studio.assets.map((asset) => (
                  <article className="ca-asset-item" key={asset.id}>
                    <FileText />
                    <div className="ca-asset-fields">
                      <Field label="Asset title" value={asset.title} onChange={(value) => updateStudio((current) => ({ ...current, assets: current.assets.map((item) => item.id === asset.id ? { ...item, title: value } : item) }))} />
                      <Field label="File format" value={asset.format} onChange={(value) => updateStudio((current) => ({ ...current, assets: current.assets.map((item) => item.id === asset.id ? { ...item, format: value } : item) }))} />
                      <CloudinaryUrlField className="ca-field" label="Download URL" value={asset.url} onChange={(url) => updateStudio((current) => ({ ...current, assets: current.assets.map((item) => item.id === asset.id ? { ...item, url } : item) }))} kind="document" type="url" />
                    </div>
                    <button type="button" className="ca-icon-button is-danger" onClick={() => updateStudio((current) => ({ ...current, assets: current.assets.filter((item) => item.id !== asset.id) }))} aria-label={`Remove ${asset.title || "asset"}`}><Trash2 /></button>
                  </article>
                ))}
                <button type="button" className="ca-add-inline" onClick={addAsset}><Plus />Add collaboration asset</button>
              </div>
            </div>
          </section>

          <section className="ca-save-panel">
            <div><p className="ca-eyebrow">SECTION 06. SAVE &amp; OPERATIONS ACTION CENTER</p><h2>Contact workspace settings</h2><p>{dirty ? "Unsaved changes are ready to publish." : "All contact settings are saved."} Messages are stored in the CMS database.</p></div>
            <div className="ca-save-actions"><button type="button" className="ca-button ca-button-quiet" onClick={() => setDraft(structuredClone(data))} disabled={!dirty || isSaving}>Discard changes</button><button type="button" className="ca-button ca-button-primary" onClick={() => void saveSettings()} disabled={!dirty || isSaving}><Save />{isSaving ? "Saving…" : "Save Collaboration Settings"}</button></div>
          </section>
          <footer className="ca-footer"><span>Admin Control Center</span><span>Inquiry replies are handled through your email application.</span></footer>
        </div>
      </main>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  multiline = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
  multiline?: boolean;
}) {
  return (
    <label className="ca-field">
      <span>{label}</span>
      {multiline
        ? <textarea value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} rows={4} />
        : <input type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />}
    </label>
  );
}

function StatCard({ icon: Icon, value, label }: { icon: typeof Mail; value: number; label: string }) {
  return <article className="ca-stat-card"><strong>{value}</strong><span>{label}</span><Icon /></article>;
}

function swap<T>(items: T[], from: number, to: number) {
  const next = [...items];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}
