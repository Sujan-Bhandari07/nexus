"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Bell, Bot, ChevronDown, LayoutDashboard, Menu, MessageSquare,
  FolderKanban, CreditCard, Settings, CheckSquare2, Building2, X,
} from "lucide-react";
import { api, API_URL, getApiErrorMessage } from "../lib/api";
import { fetchCurrentProfile } from "../lib/tasks";
import { useOrganizationContext } from "./organization-context";
import { io } from "socket.io-client";
import { AppShellSkeleton } from "./skeletons";

const nav = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/tasks", label: "Tasks", icon: CheckSquare2 },
  { href: "/chat", label: "Chat", icon: MessageSquare },
  { href: "/ai", label: "Nexus AI", icon: Bot },
];
const adminNav = [
  { href: "/super-admin", label: "Overview", icon: LayoutDashboard },
  { href: "/super-admin/organizations", label: "Organizations", icon: Building2 },
  { href: "/super-admin/users", label: "Users", icon: MessageSquare },
  { href: "/super-admin/subscriptions", label: "Subscriptions", icon: CreditCard },
  { href: "/super-admin/payments", label: "Payments", icon: CreditCard },
  { href: "/super-admin/analytics", label: "Analytics", icon: CheckSquare2 },
  { href: "/super-admin/assistant", label: "AI Assistant", icon: Bot },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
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
  const notificationCount = useQuery({ queryKey: ["notification-count"], queryFn: async () => { const count = (await api.get("/notification/unread-count")).data?.count; return typeof count === "number" ? count : 0; }, refetchInterval: 30000 });
  const isSuperAdmin = profile.data?.platformRole === "SUPER_ADMIN";
  const recentNotifications = useQuery({ queryKey: ["notification-preview"], queryFn: async () => (await api.get("/notification", { params: { limit: 6 } })).data.items as Array<{ _id: string; title: string; message: string; readAt?: string; data?: { projectId?: string; taskId?: string } }>, enabled: notificationOpen });
  useEffect(() => { const socket = io(`${API_URL.replace(/\/api\/?$/, "")}/chat`, { withCredentials: true, transports: ["websocket"] }); socket.on("notification:new", () => { void queryClient.invalidateQueries({ queryKey: ["notification-count"] }); void queryClient.invalidateQueries({ queryKey: ["notification-preview"] }); void queryClient.invalidateQueries({ queryKey: ["notifications"] }); }); return () => { socket.disconnect(); }; }, [queryClient]);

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
    return <AppShellSkeleton />;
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
          {(isSuperAdmin ? adminNav : nav).map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link key={item.href} className={`nav-link ${active ? "active" : ""}`} href={item.href}>
                <Icon /><span>{item.label}</span>
              </Link>
            );
          })}
          {!isSuperAdmin && <span className="nav-label">Manage</span>}
          {!isSuperAdmin && <>
          <Link className={`nav-link ${pathname.startsWith("/organization") ? "active" : ""}`} href="/organization">
            <Building2 /><span>Organization</span>
          </Link>
          <Link className={`nav-link ${pathname.startsWith("/billing") ? "active" : ""}`} href="/billing">
            <CreditCard /><span>Billing</span>
          </Link>
          <Link className={`nav-link ${pathname.startsWith("/settings") ? "active" : ""}`} href="/settings">
            <Settings /><span>Settings</span>
          </Link>
          </>}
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
          {!isSuperAdmin && organizations.length > 0 ? (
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
          ) : !isSuperAdmin && !organizationsLoading ? (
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
            <div className="notification-menu"><button className="icon-button notification-bell" onClick={() => setNotificationOpen((value) => !value)} aria-label={`Notifications${notificationCount.data ? `, ${notificationCount.data} unread` : ""}`} aria-expanded={notificationOpen}><Bell />{Boolean(notificationCount.data) && <span className="notification-count">{notificationCount.data! > 99 ? "99+" : notificationCount.data}</span>}</button>{notificationOpen && <div className="notification-dropdown"><div className="panel-header"><strong>Notifications</strong><Link href="/notifications" onClick={() => setNotificationOpen(false)}>View all</Link></div>{recentNotifications.isPending ? <p>Loading…</p> : recentNotifications.data?.length ? recentNotifications.data.map((item) => <Link className={`notification-preview ${item.readAt ? "" : "unread"}`} key={item._id} href={item.data?.taskId ? `/tasks/${item.data.taskId}` : item.data?.projectId ? `/projects/${item.data.projectId}` : "/notifications"} onClick={() => setNotificationOpen(false)}><strong>{item.title}</strong><span>{item.message}</span></Link>) : <p>You are all caught up.</p>}</div>}</div>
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
