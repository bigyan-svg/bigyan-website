"use client";

import { useState, type MouseEvent } from "react";
import Link from "next/link";
import {
  Award,
  BookOpen,
  Briefcase,
  FileText,
  FolderKanban,
  GraduationCap,
  Image,
  LayoutDashboard,
  LogOut,
  MessageSquareText,
  Settings,
  Sparkles,
  UserRound,
  Wrench,
  ArrowUpRight,
} from "lucide-react";
import "@/app/admin/workspace-sidebar.css";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { isUnmodifiedNavigationClick, useUnsavedChanges } from "@/components/admin/UnsavedChangesProvider";
import {
  clearAdminInternalNavigation,
  markAdminInternalNavigation,
} from "@/components/admin/AdminSessionLifecycle";

export type AdminNavItem =
  | "overview"
  | "content"
  | "profile"
  | "hero"
  | "about"
  | "projects"
  | "skills"
  | "experience"
  | "education"
  | "publications"
  | "endorsements"
  | "blog"
  | "cv"
  | "inbox"
  | "media"
  | "settings";

const NAV_ITEMS: {
  id: AdminNavItem;
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: "overview", label: "Dashboard Overview", href: "/admin", icon: LayoutDashboard },
  { id: "content", label: "Site Content", href: "/admin?tab=content&section=profile", icon: FileText },
  { id: "profile", label: "Profile Editor", href: "/admin?tab=content&section=profile", icon: UserRound },
  { id: "hero", label: "Hero Editor", href: "/admin?tab=content&section=hero", icon: Sparkles },
  { id: "about", label: "About Me Editor", href: "/admin?tab=content&section=about", icon: FileText },
  { id: "projects", label: "Projects CMS", href: "/admin/projects", icon: FolderKanban },
  { id: "skills", label: "Skills Manager", href: "/admin/skills", icon: Wrench },
  { id: "experience", label: "Experience Timeline", href: "/admin/experience", icon: Briefcase },
  { id: "education", label: "Education Timeline", href: "/admin/education", icon: GraduationCap },
  { id: "publications", label: "Publications", href: "/admin?tab=content&section=publications", icon: BookOpen },
  { id: "endorsements", label: "Endorsements", href: "/admin?tab=content&section=endorsements", icon: Award },
  { id: "blog", label: "Blog Creator", href: "/admin/blog", icon: BookOpen },
  { id: "cv", label: "CV Controller", href: "/admin?tab=content&section=cv", icon: FileText },
  { id: "inbox", label: "Inbox & Active Feed", href: "/admin/contact", icon: MessageSquareText },
  { id: "media", label: "Global Media Vault", href: "/admin?tab=media", icon: Image },
  { id: "settings", label: "Settings", href: "/admin/settings", icon: Settings },
];

export default function AdminWorkspaceSidebar({
  activeItem,
  name = "Bigyan Sanjyal",
  unreadCount = 0,
}: {
  activeItem: AdminNavItem;
  name?: string;
  unreadCount?: number;
}) {
  const { confirmNavigation, allowNextUnload } = useUnsavedChanges(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  async function signOut() {
    if (isSigningOut) return;
    if (!confirmNavigation()) return;
    setIsSigningOut(true);
    setLogoutError("");
    try {
      const response = await fetch("/api/admin/logout", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: "{}",
        cache: "no-store",
      });
      const result = (await response.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!response.ok || !result?.ok) {
        throw new Error(result?.error ?? "Sign out could not be completed.");
      }
      allowNextUnload();
      window.location.replace("/admin/login");
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : "Sign out could not be completed.");
      setIsSigningOut(false);
    }
  }

  function protectNavigation(event: MouseEvent<HTMLAnchorElement>) {
    if (!isUnmodifiedNavigationClick(event)) return;
    if (!confirmNavigation()) {
      clearAdminInternalNavigation();
      event.preventDefault();
      return;
    }
    markAdminInternalNavigation(event.currentTarget.href);
  }

  return (
    <>
      <div className="aws-status-strip">
        <span><i /> Portfolio management workspace</span>
        <a href="/" target="_blank" rel="noreferrer">View live portfolio<ArrowUpRight aria-hidden="true" /></a>
      </div>
      <aside className="admin-workspace-sidebar">
        <Link href="/admin" className="aws-brand" onClick={protectNavigation}>
          <span className="aws-brand-mark">BS</span>
          <span><strong>Admin Control Center</strong><small>Portfolio CMS</small></span>
        </Link>
        <p className="aws-nav-label">WORKSPACE</p>
        <nav className="aws-nav" aria-label="Admin workspace">
          {NAV_ITEMS.map(({ id, label, href, icon: Icon }) => (
            <Link href={href} key={id} aria-current={activeItem === id ? "page" : undefined} onClick={protectNavigation}>
              <Icon aria-hidden="true" />
              <span>{label}</span>
              {id === "inbox" && unreadCount > 0 && <span className="aws-nav-count">{unreadCount}</span>}
              {activeItem === id && <span className="aws-active-dot" aria-hidden="true" />}
            </Link>
          ))}
        </nav>
        <div className="aws-sidebar-bottom">
          <span className="aws-avatar" aria-hidden="true">{name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "BS"}</span>
          <span className="aws-admin-name"><strong>{name}</strong><small>Administrator</small></span>
          <i className="aws-online-dot" aria-label="Admin session active" />
          <ThemeToggle className="aws-theme-toggle" />
          <a href="/" target="_blank" rel="noreferrer" className="aws-view-site">View Site<ArrowUpRight aria-hidden="true" /></a>
          <button type="button" className="aws-sign-out" onClick={() => void signOut()} disabled={isSigningOut}>
            <LogOut aria-hidden="true" />{isSigningOut ? "Signing out…" : "Sign out"}
          </button>
          {logoutError && <p className="aws-logout-error" role="alert">{logoutError}</p>}
        </div>
      </aside>
    </>
  );
}
