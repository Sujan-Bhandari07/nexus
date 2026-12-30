"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bot, Copy, LoaderCircle, Menu, Plus, RotateCw, Search, Send, X } from "lucide-react";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "../../../../lib/api";
import { AiMarkdown } from "../../../../components/ai-markdown";
import { Skeleton, TextSkeleton } from "../../../../components/skeletons";
type Conversation = { _id: string; title: string };
type Message = { role: "user" | "assistant"; content: string };

export default function SuperAdminAssistantPage() {
  const [conversationId, setConversationId] = useState<string>();
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [error, setError] = useState("");
  const pane = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const conversations = useQuery({ queryKey: ["super-admin-ai-conversations"], queryFn: async () => (await api.get<Conversation[]>("/super-admin/ai/conversations")).data });
  const filtered = (conversations.data ?? []).filter((item) => item.title.toLowerCase().includes(query.trim().toLowerCase()));
  useEffect(() => { if (pane.current) pane.current.scrollTop = pane.current.scrollHeight; }, [messages, loading]);

  async function send(contentOverride = draft) {
    const content = contentOverride.trim();
    if (!content || loading) return;
    setDraft("");
    if (input.current) input.current.style.height = "auto";
    setMessages((current) => [...current, { role: "user", content }]);
    setLoading(true);
    setError("");
    try {
      const response = await api.post<{ conversationId: string; answer: string }>("/super-admin/ai/chat", { message: content, conversationId });
      setConversationId(response.data.conversationId);
      setMessages((current) => [...current, { role: "assistant", content: response.data.answer }]);
      await conversations.refetch();
    } catch (cause) {
      const message = getApiErrorMessage(cause, "Nexus AI could not respond.");
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  async function open(id: string) {
    if (loading || loadingConversation) return;
    setLoadingConversation(true);
    setError("");
    try {
      const response = await api.get<{ messages: Message[] }>(`/super-admin/ai/conversations/${id}`);
      setConversationId(id);
      setMessages(response.data.messages ?? []);
      setHistoryOpen(false);
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "Could not load this conversation."));
    } finally {
      setLoadingConversation(false);
    }
  }

  function newConversation() {
    if (loading) return;
    setConversationId(undefined);
    setMessages([]);
    setError("");
    setHistoryOpen(false);
    input.current?.focus();
  }

  function resizeInput(element: HTMLTextAreaElement) {
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, 200)}px`;
  }

  const activeTitle = conversations.data?.find((item) => item._id === conversationId)?.title;
  return <div className={`ai-page ${historyOpen ? "history-open" : ""}`}><div className="ai-layout">
    <aside className="ai-history" aria-label="Conversation history">
      <div className="ai-history-heading"><span>Conversations</span><button type="button" className="icon-button ai-history-close" aria-label="Close conversation history" onClick={() => setHistoryOpen(false)}><X size={18} /></button></div>
      <button className="button button-primary ai-new-conversation" disabled={loading} onClick={newConversation}><Plus size={16} /> New conversation</button>
      <label className="ai-history-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search conversations" aria-label="Search conversations" /></label>
      <div className="ai-history-list">
        {conversations.isPending ? [0, 1, 2, 3].map((index) => <div className="conversation-skeleton-row" key={index}><Skeleton className="skeleton-line" style={{ height: 34, width: 34, borderRadius: "50%" }} /><TextSkeleton lines={2} /></div>) : conversations.isError ? <div className="ai-history-state" role="alert">Could not load conversations.<button type="button" className="button button-secondary" onClick={() => void conversations.refetch()}>Try again</button></div> : filtered.length ? filtered.map((item) => <div className={`ai-conversation ${conversationId === item._id ? "active" : ""}`} key={item._id}><button type="button" className="ai-conversation-open" disabled={loading || loadingConversation} title={item.title} onClick={() => void open(item._id)}><span>{item.title}</span></button></div>) : <p className="ai-history-state">{query ? "No matching conversations." : "Your conversations will appear here."}</p>}
      </div>
    </aside>
    <section className="ai-chat" aria-label="Platform intelligence assistant">
      <header className="ai-chat-header"><button type="button" className="icon-button ai-history-toggle" aria-label="Open conversation history" onClick={() => setHistoryOpen(true)}><Menu size={19} /></button><div className="ai-chat-heading"><strong>{activeTitle || "Platform intelligence"}</strong><span>{loading ? <><LoaderCircle size={12} className="ai-spinner" /> Analyzing platform data</> : "Super Admin assistant"}</span></div><button type="button" className="button button-secondary ai-header-new" onClick={newConversation} disabled={loading}><Plus size={15} /> New chat</button></header>
      <div className="ai-messages" ref={pane}><div className="ai-message-list">
        {messages.length ? messages.map((item, index) => <article className={`ai-message ${item.role}`} key={`${item.role}-${index}`}><div className="ai-message-author">{item.role === "user" ? "You" : <><span className="ai-author-mark"><Bot size={14} /></span>Nexus AI</>}</div>{item.role === "assistant" ? <AiMarkdown content={item.content} /> : <p>{item.content}</p>}{item.role === "assistant" && item.content && <div className="ai-response-actions"><button type="button" className="icon-button" aria-label="Copy response" onClick={() => void navigator.clipboard.writeText(item.content).then(() => toast.success("Copied"))}><Copy size={15} /></button>{index === messages.length - 1 && <button type="button" className="icon-button" aria-label="Regenerate response" disabled={loading} onClick={() => { const prompt = messages.slice(0, index).reverse().find((message) => message.role === "user")?.content; if (prompt) { setMessages((current) => current.slice(0, -1)); void send(prompt); } }}><RotateCw size={15} /></button>}</div>}</article>) : <div className="ai-empty-state"><span className="ai-empty-icon"><Bot size={22} /></span><h1>Platform intelligence</h1><p>Ask about organizations, users, verified payments, subscriptions, or platform growth.</p></div>}
        {error && <p className="form-error" role="alert">{error}</p>}{loading && <article className="ai-message assistant"><div className="ai-message-author"><span className="ai-author-mark"><Bot size={14} /></span>Nexus AI</div><p className="ai-generating-copy">Gathering verified platform data…</p></article>}
      </div></div>
      <form className="ai-composer" onSubmit={(event: FormEvent) => { event.preventDefault(); void send(); }}><div className="ai-composer-box"><textarea ref={input} rows={1} value={draft} disabled={loading} aria-label="Ask about Nexus platform data" placeholder="Ask about Nexus platform data…" onChange={(event) => { setDraft(event.target.value); resizeInput(event.target); }} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); void send(); } }} /><button className="ai-send-button" type="submit" disabled={loading || !draft.trim()} aria-label="Send message"><Send size={17} /></button></div><span className="ai-composer-hint">Enter to send <span>·</span> Shift + Enter for a new line</span></form>
    </section>
  </div>{historyOpen && <button type="button" className="ai-history-backdrop" aria-label="Close conversation history" onClick={() => setHistoryOpen(false)} />}</div>;
}
