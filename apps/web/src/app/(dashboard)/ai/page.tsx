"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Copy, Send } from "lucide-react";
import { toast } from "sonner";
import { api } from "../../../lib/api";

interface Conversation { _id: string; title: string }

export default function AiPage() {
  const [conversationId, setConversationId] = useState<string>();
  const [messages, setMessages] = useState<Array<{ role: "user" | "assistant"; content: string }>>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const conversations = useQuery({
    queryKey: ["ai-conversations"],
    queryFn: async () => (await api.get<{ data: Conversation[] }>("/ai/conversations")).data.data || [],
  });

  async function send() {
    if (!draft.trim()) return;
    const content = draft.trim();
    setDraft("");
    setMessages((current) => [...current, { role:"user", content }]);
    setLoading(true);
    try {
      const response = await api.post<{ conversationId: string; answer: string }>("/ai/chat", { message: content, conversationId });
      setConversationId(response.data.conversationId);
      setMessages((current) => [...current, { role:"assistant", content: response.data.answer }]);
      conversations.refetch();
    } catch (error: unknown) {
      const message = (error as { response?: { data?: { message?: string } } }).response?.data?.message;
      toast.error(message || "Nexus AI could not respond");
    } finally {
      setLoading(false);
    }
  }

  async function openConversation(id: string) {
    setConversationId(id);
    const response = await api.get<{ conversation: unknown; messages: Array<{ role:"user"|"assistant"; content:string }> }>(`/ai/conversations/${id}`);
    setMessages(response.data.messages || []);
  }

  return (
    <div className="ai-layout">
      <aside className="ai-history">
        <button className="button button-primary" style={{ width:"100%" }} onClick={() => { setConversationId(undefined); setMessages([]); }}>New conversation</button>
        <div style={{ marginTop:12 }}>{conversations.data?.map((conversation) => <button key={conversation._id} className="conversation" style={{ width:"100%", border:0, background:conversationId === conversation._id ? "var(--surface-3)" : "transparent", color:"inherit", cursor:"pointer", textAlign:"left" }} onClick={() => openConversation(conversation._id)}><strong>{conversation.title}</strong></button>)}</div>
      </aside>
      <section className="ai-chat">
        <div className="ai-messages">
          {messages.length ? messages.map((message, index) => (
            <div className={`ai-message ${message.role}`} key={`${message.role}-${index}`}><strong>{message.role === "user" ? "You" : "Nexus AI"}</strong><p>{message.content}</p>{message.role === "assistant" && <button className="icon-button" onClick={() => navigator.clipboard.writeText(message.content).then(() => toast.success("Copied"))}><Copy /></button>}</div>
          )) : <div className="empty" style={{ border:0 }}><div><strong>How can Nexus help?</strong>Ask about your projects, tasks or authorized workspace knowledge.</div></div>}
          {loading && <div className="ai-message assistant"><strong>Nexus AI</strong><p>Thinking...</p></div>}
        </div>
        <div className="chat-composer"><input className="input" value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => event.key === "Enter" && !loading && send()} placeholder="Ask Nexus" /><button className="button button-primary button-icon" onClick={send} disabled={loading} aria-label="Send"><Send /></button></div>
      </section>
    </div>
  );
}
