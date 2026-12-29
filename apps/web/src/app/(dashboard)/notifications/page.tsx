"use client";

import { useQuery } from "@tanstack/react-query";
import { graphqlRequest, unwrapGraphQL } from "../../../lib/graphql";
import type { NotificationItem } from "../../../lib/types";

export default function NotificationsPage() {
  const notifications = useQuery({
    queryKey: ["notifications"],
    queryFn: async () => {
      const result = await graphqlRequest<{ notifications: unknown }>("query Notifications { notifications }");
      const list = unwrapGraphQL<{ items?: NotificationItem[] } | NotificationItem[]>(result.notifications);
      return Array.isArray(list) ? list : list?.items ?? [];
    },
  });

  async function markAllRead() {
    await graphqlRequest("mutation MarkAllNotificationsRead { markAllNotificationsRead }");
    notifications.refetch();
  }

  return (
    <>
      <div className="page-heading"><div><h1>Notifications</h1><p>Assignments, updates and workspace events.</p></div><button className="button" onClick={markAllRead}>Mark all as read</button></div>
      <section className="card notification-list">
        {notifications.data?.length ? notifications.data.map((item) => (
          <article className={`notification-item ${item.readAt ? "" : "unread"}`} key={item._id}>
            <span className="notification-dot" /><div><strong>{item.title}</strong><p>{item.message}</p><time>{new Date(item.createdAt).toLocaleString()}</time></div>
          </article>
        )) : <div className="empty"><div><strong>No notifications</strong>You are all caught up.</div></div>}
      </section>
    </>
  );
}
