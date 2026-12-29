"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Bell, Bot, ChevronDown, LayoutDashboard, Menu, MessageSquare,
  FolderKanban, CreditCard, Settings, CheckSquare2, Building2, X,
} from "lucide-react";
import { api, getApiErrorMessage } from "../lib/api";
import { fetchCurrentProfile } from "../lib/tasks";
import { useOrganizationContext } from "./organization-context";

const nav = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/tasks", label: "Tasks", icon: CheckSquare2 },
  { href: "/chat", label: "Chat", icon: MessageSquare },
  { href: "/ai", label: "Nexus AI", icon: Bot },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const profile = useQuery({
    queryKey: ["profile"],
    queryFn: fetchCurrentProfile,
    retry: false,
    staleTime: 0,
    refetchOnMount: "always",
  });
  const {
    organizations,
    selectedOrganization,
    selectOrganization,
    isLoading: organizationsLoading,
  } = useOrganizationContext();

  async function logout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await api.post("/auth/logout");
      queryClient.clear();
      router.replace("/login");
      router.refresh();
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "Unable to sign out."));
    } finally {
      setLoggingOut(false);
    }
  }

  function changeOrganization(organizationId: string) {
    selectOrganization(organizationId);
    if (pathname.startsWith("/organization/") && pathname !== "/organization/new") {
      router.push(`/organization/${organizationId}`);
    }
  }

  if (profile.isFetching || profile.isPending) {
    return <main className="auth-main"><div className="auth-card">Checking your session...</div></main>;
  }
  if (profile.isError || !profile.data) {
    return (
      <main className="auth-main">
        <div className="auth-card">
          <p className="form-error" role="alert">
            {profile.isError
              ? getApiErrorMessage(profile.error, "Unable to verify your session.")
              : "Your session could not be verified."}
          </p>
          <button className="button button-secondary" onClick={() => void profile.refetch()} type="button">
            Try again
          </button>
        </div>
      </main>
    );
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Link className="brand" href="/dashboard"><span className="brand-mark">N</span><span>Nexus</span></Link>
          <button className="icon-button" style={{ display: open ? "grid" : undefined }} onClick={() => setOpen(false)} aria-label="Close navigation"><X /></button>
        </div>
        <nav className="nav-section" aria-label="Primary navigation">
          <span className="nav-label">Workspace</span>
          {nav.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link key={item.href} className={`nav-link ${active ? "active" : ""}`} href={item.href}>
                <Icon /><span>{item.label}</span>
              </Link>
            );
          })}
          <span className="nav-label">Manage</span>
          <Link className={`nav-link ${pathname.startsWith("/organization") ? "active" : ""}`} href="/organization">
            <Building2 /><span>Organization</span>
          </Link>
          <Link className={`nav-link ${pathname.startsWith("/billing") ? "active" : ""}`} href="/billing">
            <CreditCard /><span>Billing</span>
          </Link>
          <Link className={`nav-link ${pathname.startsWith("/settings") ? "active" : ""}`} href="/settings">
            <Settings /><span>Settings</span>
          </Link>
        </nav>
        <div className="sidebar-bottom">
          <div className="workspace">
            <div className="workspace-avatar">
              {(selectedOrganization?.organizationName || "NX").slice(0, 2).toUpperCase()}
            </div>
            <div className="workspace-name">
              <strong>{selectedOrganization?.organizationName || "No workspace"}</strong>
              <span>{selectedOrganization ? "Organization" : "Create a workspace"}</span>
            </div>
          </div>
        </div>
      </aside>

      <main className="main-shell">
        <header className="topbar">
          <button className="icon-button mobile-menu" onClick={() => setOpen(true)} aria-label="Open navigation"><Menu /></button>
          {organizations.length > 0 ? (
            <label className="org-switcher">
              <Building2 aria-hidden="true" />
              <select
                aria-label="Switch organization"
                value={selectedOrganization?.id ?? ""}
                onChange={(event) => changeOrganization(event.target.value)}
              >
                {organizations.map((organization) => (
                  <option value={organization.id} key={organization.id}>
                    {organization.organizationName}
                  </option>
                ))}
              </select>
            </label>
          ) : !organizationsLoading ? (
            <Link className="org-switcher-create" href="/organization/new">
              <Building2 aria-hidden="true" />
              Create organization
            </Link>
          ) : null}
          <div className="search">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>
            <input aria-label="Search" placeholder="Search workspace" />
          </div>
          <div className="topbar-right">
            <Link className="icon-button" href="/notifications" aria-label="Notifications"><Bell /></Link>
            <button className="icon-button" disabled={loggingOut} onClick={logout} aria-label="Logout"><ChevronDown /></button>
            <div className="avatar" title={profile.data.fullName || "User"}>
              {(profile.data.fullName || "U").split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase()}
            </div>
          </div>
        </header>
        <div className="content">{children}</div>
      </main>
    </div>
  );
}
