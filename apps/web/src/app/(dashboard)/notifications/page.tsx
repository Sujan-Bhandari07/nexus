"use client";

import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { api, getApiErrorMessage } from "../../../lib/api";
import { toast } from "sonner";
import { NotificationListSkeleton } from "../../../components/skeletons";
type Item = { _id: string; title: string; message: string; type: string; readAt?: string | null; createdAt: string; data?: { projectId?: string; taskId?: string } };
function destination(item: Item) { return item.data?.taskId ? `/tasks/${item.data.taskId}` : item.data?.projectId ? `/projects/${item.data.projectId}` : "/notifications"; }
export default function NotificationsPage() {
  const cache = useQueryClient();
  const query = useQuery({ queryKey: ["notifications"], queryFn: async () => (await api.get("/notification", { params: { page: 1, limit: 50 } })).data as { items: Item[]; total: number } });
  async function refresh() { await Promise.all([cache.invalidateQueries({ queryKey: ["notifications"] }), cache.invalidateQueries({ queryKey: ["notification-count"] })]); }
  async function markRead(id: string) { try { await api.post(`/notification/${id}/read`); await refresh(); } catch (e) { toast.error(getApiErrorMessage(e, "Could not mark notification as read.")); } }
  async function markAll() { try { await api.post("/notification/read-all"); await refresh(); } catch (e) { toast.error(getApiErrorMessage(e, "Could not mark notifications as read.")); } }
  async function remove(id: string) { try { await api.post(`/notification/${id}/delete`); await refresh(); } catch (e) { toast.error(getApiErrorMessage(e, "Could not delete notification.")); } }
  return <><div className="page-heading"><div><h1>Notifications</h1><p>Assignments, updates and workspace events.</p></div><button className="button" onClick={() => void markAll()} disabled={!query.data?.items.some((item) => !item.readAt)}>Mark all as read</button></div>
    <section className="card notification-list">{query.isPending ? <NotificationListSkeleton rows={5} /> : query.isError ? <div className="empty"><p role="alert">{getApiErrorMessage(query.error, "Could not load notifications.")}</p><button className="button" onClick={() => void query.refetch()}>Try again</button></div> : query.data?.items.length ? query.data.items.map((item) => <article className={`notification-item ${item.readAt ? "" : "unread"}`} key={item._id}><span className="notification-dot" /><div className="notification-content"><Link href={destination(item)} onClick={() => !item.readAt && void markRead(item._id)}><strong>{item.title}</strong><p>{item.message}</p></Link><time>{new Date(item.createdAt).toLocaleString()}</time></div><div className="notification-actions">{!item.readAt && <button className="button button-secondary" onClick={() => void markRead(item._id)}>Mark read</button>}<button className="icon-button" aria-label="Delete notification" onClick={() => void remove(item._id)}><Trash2 size={16} /></button></div></article>) : <div className="empty"><div><strong>No notifications</strong>You are all caught up.</div></div>}</section>
  </>;
}
