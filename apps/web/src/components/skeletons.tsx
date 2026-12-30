import type { CSSProperties } from "react";

export function Skeleton({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return <span className={`skeleton ${className}`} style={style} aria-hidden="true" />;
}

export function TextSkeleton({ lines = 2, className = "" }: { lines?: number; className?: string }) {
  return <span className={`skeleton-text ${className}`} aria-hidden="true">{Array.from({ length: lines }, (_, index) => <Skeleton key={index} className={`skeleton-line ${index === lines - 1 ? "short" : ""}`} />)}</span>;
}

export function AvatarSkeleton({ size = 36 }: { size?: number }) {
  return <Skeleton className="skeleton-avatar" style={{ width: size, height: size }} />;
}

export function CardSkeleton() {
  return <div className="card skeleton-card" aria-hidden="true"><Skeleton className="skeleton-label" /><Skeleton className="skeleton-value" /><Skeleton className="skeleton-caption" /></div>;
}

export function TableSkeleton({ rows = 5, columns = 4 }: { rows?: number; columns?: number }) {
  const columnsStyle = { gridTemplateColumns: `repeat(${columns}, minmax(90px, 1fr))` };
  return <div className="table-wrap skeleton-table" role="status" aria-label="Loading table">
    <div className="skeleton-table-head" style={columnsStyle}>{Array.from({ length: columns }, (_, index) => <Skeleton key={index} className="skeleton-cell" />)}</div>
    {Array.from({ length: rows }, (_, row) => <div className="skeleton-table-row" style={columnsStyle} key={row}>{Array.from({ length: columns }, (_, column) => <Skeleton key={column} className={`skeleton-cell ${column === 0 ? "wide" : ""}`} />)}</div>)}
    <span className="sr-only">Loading content…</span>
  </div>;
}

export function DashboardSkeleton() {
  return <div className="dashboard-skeleton" role="status" aria-label="Loading dashboard">
    <div className="stats-grid">{Array.from({ length: 4 }, (_, index) => <CardSkeleton key={index} />)}</div>
    <div className="dashboard-grid"><section className="panel"><Skeleton className="skeleton-heading" />{Array.from({ length: 5 }, (_, index) => <div className="skeleton-row" key={index}><TextSkeleton lines={2} /><Skeleton className="skeleton-action" /></div>)}</section><section className="panel"><Skeleton className="skeleton-heading" />{Array.from({ length: 4 }, (_, index) => <div className="skeleton-row" key={index}><TextSkeleton lines={2} /><Skeleton className="skeleton-action" /></div>)}</section></div><span className="sr-only">Loading dashboard data…</span>
  </div>;
}

export function ProjectListSkeleton({ count = 6 }: { count?: number }) {
  return <div className="project-grid" role="status" aria-label="Loading projects">{Array.from({ length: count }, (_, index) => <div className="card project-card skeleton-project" key={index}><div><Skeleton className="skeleton-pill" /><Skeleton className="skeleton-pill small" /></div><Skeleton className="skeleton-heading" /><TextSkeleton lines={2} /><Skeleton className="skeleton-progress" /><Skeleton className="skeleton-caption" /></div>)}<span className="sr-only">Loading projects…</span></div>;
}

export function ProjectDetailSkeleton() {
  return <div className="project-detail-skeleton" role="status" aria-label="Loading project details"><div className="stats-grid">{Array.from({ length: 4 }, (_, index) => <CardSkeleton key={index} />)}</div><div className="dashboard-grid">{[0, 1].map((index) => <section className="panel" key={index}><Skeleton className="skeleton-heading" />{Array.from({ length: 3 }, (_, row) => <div className="skeleton-row" key={row}><TextSkeleton lines={2} /></div>)}</section>)}</div><span className="sr-only">Loading project details…</span></div>;
}

export function TaskDetailSkeleton() {
  return <div className="task-details-grid" role="status" aria-label="Loading task details"><section className="panel"><Skeleton className="skeleton-heading" /><TextSkeleton lines={4} />{Array.from({ length: 3 }, (_, index) => <div className="skeleton-row" key={index}><TextSkeleton lines={2} /></div>)}</section><section className="panel"><Skeleton className="skeleton-heading" /><TaskListSkeleton rows={3} /></section><section className="panel task-comments"><Skeleton className="skeleton-heading" /><TaskListSkeleton rows={3} /></section><span className="sr-only">Loading task details…</span></div>;
}

export function AnalyticsSkeleton() {
  return <div role="status" aria-label="Loading platform analytics"><div className="stats-grid">{[0, 1, 2].map((index) => <CardSkeleton key={index} />)}</div><div className="admin-chart-grid">{[0, 1].map((index) => <section className="panel" key={index}><Skeleton className="skeleton-heading" /><Skeleton className="analytics-chart-skeleton" /></section>)}</div><span className="sr-only">Loading platform analytics…</span></div>;
}

export function TaskListSkeleton({ rows = 5 }: { rows?: number }) {
  return <div className="skeleton-task-list" role="status" aria-label="Loading tasks">{Array.from({ length: rows }, (_, index) => <div className="skeleton-task-row" key={index}><AvatarSkeleton size={28} /><TextSkeleton lines={2} /><Skeleton className="skeleton-pill" /></div>)}<span className="sr-only">Loading tasks…</span></div>;
}

export function ChatSkeleton() {
  return <div className="chat-skeleton" role="status" aria-label="Loading conversation"><div className="chat-skeleton-message"><AvatarSkeleton /><TextSkeleton lines={3} /></div><div className="chat-skeleton-message right"><AvatarSkeleton /><TextSkeleton lines={2} /></div><div className="chat-skeleton-message"><AvatarSkeleton /><TextSkeleton lines={4} /></div><span className="sr-only">Loading conversation…</span></div>;
}

export function ProfileSkeleton() {
  return <div className="panel profile-skeleton" role="status" aria-label="Loading profile"><AvatarSkeleton size={64} /><div><Skeleton className="skeleton-heading" /><TextSkeleton lines={2} /></div><span className="sr-only">Loading profile…</span></div>;
}

export function AppShellSkeleton() {
  return <div className="app-shell app-shell-skeleton" role="status" aria-label="Loading Nexus workspace"><aside className="sidebar"><Skeleton className="skeleton-brand" />{Array.from({ length: 6 }, (_, index) => <Skeleton className="skeleton-nav" key={index} />)}</aside><main className="main-shell"><header className="topbar"><Skeleton className="skeleton-switcher" /><Skeleton className="skeleton-avatar" /></header><div className="content"><DashboardSkeleton /></div></main><span className="sr-only">Loading workspace…</span></div>;
}

export function ConversationListSkeleton({ rows = 5 }: { rows?: number }) {
  return <div className="conversation-skeleton" role="status" aria-label="Loading conversations">{Array.from({ length: rows }, (_, index) => <div className="conversation-skeleton-row" key={index}><AvatarSkeleton size={34} /><TextSkeleton lines={2} /></div>)}<span className="sr-only">Loading conversations…</span></div>;
}

export function OrganizationListSkeleton() {
  return <div className="organization-skeleton" role="status" aria-label="Loading organizations">{Array.from({ length: 4 }, (_, index) => <div className="organization-skeleton-row" key={index}><Skeleton className="skeleton-avatar" style={{ width: 44, height: 44 }} /><TextSkeleton lines={2} /><Skeleton className="skeleton-pill" /></div>)}<span className="sr-only">Loading organizations…</span></div>;
}

export function OrganizationDetailSkeleton() {
  return <div role="status" aria-label="Loading organization details"><div className="dashboard-grid"><section className="panel"><Skeleton className="skeleton-heading" /><TextSkeleton lines={3} /><TaskListSkeleton rows={3} /></section><section className="panel"><Skeleton className="skeleton-heading" /><TaskListSkeleton rows={4} /></section></div><span className="sr-only">Loading organization details…</span></div>;
}

export function NotificationListSkeleton({ rows = 5 }: { rows?: number }) {
  return <div className="notification-list-skeleton" role="status" aria-label="Loading notifications">{Array.from({ length: rows }, (_, index) => <div className="notification-skeleton-row" key={index}><Skeleton className="notification-skeleton-dot" /><div><Skeleton className="notification-skeleton-title" /><Skeleton className="notification-skeleton-message" /><Skeleton className="notification-skeleton-date" /></div><Skeleton className="notification-skeleton-action" /></div>)}<span className="sr-only">Loading notifications…</span></div>;
}

export function BillingHistorySkeleton({ rows = 4 }: { rows?: number }) {
  return <section className="panel billing-history-skeleton" role="status" aria-label="Loading payment history">{Array.from({ length: rows }, (_, index) => <div className="billing-history-row" key={index}><div><Skeleton className="skeleton-heading" /><Skeleton className="skeleton-caption" /></div><Skeleton className="skeleton-value" /><Skeleton className="skeleton-pill" /></div>)}<span className="sr-only">Loading payment history…</span></section>;
}

export function AuthFormSkeleton() {
  return <div className="auth-card auth-skeleton" role="status" aria-label="Loading sign in"><Skeleton className="auth-skeleton-title" /><TextSkeleton lines={1} />{[0, 1].map((index) => <div className="auth-skeleton-field" key={index}><Skeleton className="skeleton-caption" /><Skeleton className="auth-skeleton-input" /></div>)}<Skeleton className="auth-skeleton-button" /><span className="sr-only">Loading sign in…</span></div>;
}
