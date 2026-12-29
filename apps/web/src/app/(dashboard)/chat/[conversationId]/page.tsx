"use client";

import { useParams } from "next/navigation";

export default function ConversationPage() {
  const params = useParams<{ conversationId: string }>();
  return (
    <section className="panel">
      <div className="panel-header"><h2>Conversation</h2><span className="badge">{params.conversationId}</span></div>
      <p style={{ color:"var(--muted)" }}>Use the chat workspace to join and participate in this authorized conversation.</p>
    </section>
  );
}
