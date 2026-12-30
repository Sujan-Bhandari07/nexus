"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, Bot, Copy, LoaderCircle, Plus, RotateCw, Search, Send, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { api, API_URL, getApiErrorMessage } from "../../../lib/api";
import { useOrganizationContext } from "../../../components/organization-context";
import { AiMarkdown } from "../../../components/ai-markdown";

interface Conversation { _id: string; title: string }
interface Message { role: "user" | "assistant"; content: string }

export default function AiPage() {
  const { selectedOrganization } = useOrganizationContext();
  const queryClient = useQueryClient();
  const [conversationId, setConversationId] = useState<string>();
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [historySearch, setHistorySearch] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [conversationLoading, setConversationLoading] = useState(false);
  const [showScrollLatest, setShowScrollLatest] = useState(false);
  const messageScroller = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const shouldFollow = useRef(true);
  const programmaticScroll = useRef(false);
  const forceScroll = useRef<ScrollBehavior | null>(null);
  const conversations = useQuery({
    queryKey: ["ai-conversations"],
    queryFn: async () => (await api.get<{ data: Conversation[] }>("/ai/conversations")).data.data || [],
  });
  const visibleConversations = (conversations.data ?? []).filter((item) => item.title.toLowerCase().includes(historySearch.trim().toLowerCase()));

  useLayoutEffect(() => {
    const pane = messageScroller.current;
    if (!pane) return;
    if (forceScroll.current) {
      programmaticScroll.current = forceScroll.current === "smooth";
      pane.scrollTo({ top: pane.scrollHeight, behavior: forceScroll.current });
      forceScroll.current = null;
      shouldFollow.current = true;
      setShowScrollLatest(false);
    } else if (shouldFollow.current) {
      pane.scrollTop = pane.scrollHeight;
    } else if (messages.length) {
      setShowScrollLatest(true);
    }
  }, [messages, loading]);

  useEffect(() => {
    const pane = messageScroller.current;
    if (!pane) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const nearBottom = pane.scrollHeight - pane.scrollTop - pane.clientHeight < 96;
        if (programmaticScroll.current) {
          if (nearBottom) {
            programmaticScroll.current = false;
            shouldFollow.current = true;
            setShowScrollLatest(false);
          }
          return;
        }
        shouldFollow.current = nearBottom;
        if (nearBottom) setShowScrollLatest(false);
        else if (loading) setShowScrollLatest(true);
      });
    };
    const userInteracted = () => { programmaticScroll.current = false; };
    pane.addEventListener("scroll", onScroll, { passive: true });
    pane.addEventListener("wheel", userInteracted, { passive: true });
    pane.addEventListener("touchstart", userInteracted, { passive: true });
    pane.addEventListener("pointerdown", userInteracted, { passive: true });
    return () => { pane.removeEventListener("scroll", onScroll); pane.removeEventListener("wheel", userInteracted); pane.removeEventListener("touchstart", userInteracted); pane.removeEventListener("pointerdown", userInteracted); cancelAnimationFrame(frame); };
  }, [loading]);

  function scrollLatest(behavior: ScrollBehavior = "smooth") {
    shouldFollow.current = true;
    setShowScrollLatest(false);
    programmaticScroll.current = behavior === "smooth";
    messageScroller.current?.scrollTo({ top: messageScroller.current.scrollHeight, behavior });
  }

  function startNewConversation() {
    if (loading) return;
    setConversationId(undefined);
    setMessages([]);
    setHistoryOpen(false);
    shouldFollow.current = true;
    setShowScrollLatest(false);
    composer.current?.focus();
  }

  async function send(text = draft, regenerate = false) {
    if (!text.trim() || loading) return;
    const content = text.trim();
    shouldFollow.current = true;
    forceScroll.current = "smooth";
    setShowScrollLatest(false);
    if (!regenerate) {
      setDraft("");
      if (composer.current) composer.current.style.height = "auto";
      setMessages((current) => [...current, { role: "user", content }, { role: "assistant", content: "" }]);
    } else {
      setMessages((current) => [...current.slice(0, -1), { role: "assistant", content: "" }]);
    }
    setLoading(true);
    try {
      const response = await fetch(`${API_URL.replace(/\/$/, "")}/ai/chat/stream`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
        body: JSON.stringify({ message: content, conversationId, organizationId: selectedOrganization?.id }),
      });
      if (!response.ok || !response.body) {
        const result = await response.json().catch(() => ({})) as { message?: string };
        throw new Error(result.message || "Nexus AI could not respond");
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let streamed = "";
      let nextConversationId = conversationId;
      let sources: Array<Record<string, unknown>> = [];
      const consume = (block: string) => {
        const data = block.split("\n").filter((line) => line.startsWith("data: ")).map((line) => line.slice(6)).join("\n");
        if (!data) return;
        const event = JSON.parse(data) as { type?: string; delta?: string; message?: string; conversationId?: string; sources?: Array<Record<string, unknown>> };
        if (event.type === "delta" && event.delta) {
          streamed += event.delta;
          setMessages((current) => current.map((message, index) => index === current.length - 1 ? { ...message, content: streamed } : message));
        } else if (event.type === "done") {
          nextConversationId = event.conversationId || nextConversationId;
          sources = event.sources ?? [];
        } else if (event.message) throw new Error(event.message);
      };
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n");
        const blocks = buffer.split("\n\n");
        buffer = blocks.pop() ?? "";
        blocks.forEach(consume);
      }
      buffer += decoder.decode().replace(/\r\n/g, "\n");
      if (buffer.trim()) consume(buffer);
      setConversationId(nextConversationId);
      const citations = sources.map((source) => `${String(source.documentType ?? "document")}: ${String(source.sourceId ?? source.documentId ?? "Nexus source")}`);
      if (citations.length) setMessages((current) => current.map((message, index) => index === current.length - 1 ? { ...message, content: `${message.content}\n\n**Sources**\n${citations.map((citation) => `- ${citation}`).join("\n")}` } : message));
      void conversations.refetch();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Nexus AI could not respond");
      setMessages((current) => current.filter((message, index) => !(index === current.length - 1 && message.role === "assistant" && !message.content)));
    } finally {
      setLoading(false);
    }
  }

  async function openConversation(id: string) {
    if (loading || conversationLoading) return;
    setConversationLoading(true);
    try {
      const response = await api.get<{ conversation: unknown; messages: Message[] }>(`/ai/conversations/${id}`);
      setConversationId(id);
      shouldFollow.current = true;
      forceScroll.current = "auto";
      setMessages(response.data.messages || []);
      setHistoryOpen(false);
      setShowScrollLatest(false);
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "Could not open this conversation."));
    } finally {
      setConversationLoading(false);
    }
  }

  async function deleteConversation(item: Conversation) {
    if (loading || !window.confirm(`Delete “${item.title}”? This cannot be undone.`)) return;
    try {
      await api.post(`/ai/conversations/${item._id}/delete`);
      if (conversationId === item._id) {
        setConversationId(undefined);
        setMessages([]);
        shouldFollow.current = true;
      }
      await queryClient.invalidateQueries({ queryKey: ["ai-conversations"] });
      toast.success("Conversation deleted");
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "Could not delete this conversation."));
    }
  }

  function resizeComposer(element: HTMLTextAreaElement) {
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, 200)}px`;
  }

  const activeConversation = conversations.data?.find((item) => item._id === conversationId);

  return (
    <div className={`ai-page ${historyOpen ? "history-open" : ""}`}>
      <div className="ai-layout">
        <aside className="ai-history" aria-label="Conversation history">
          <div className="ai-history-heading"><span>Conversations</span><button type="button" className="icon-button ai-history-close" aria-label="Close conversation history" onClick={() => setHistoryOpen(false)}><X size={18} /></button></div>
          <button className="button button-primary ai-new-conversation" disabled={loading} onClick={startNewConversation}><Plus size={16} /> New conversation</button>
          <label className="ai-history-search"><Search size={15} /><input value={historySearch} onChange={(event) => setHistorySearch(event.target.value)} placeholder="Search conversations" aria-label="Search conversations" /></label>
          <div className="ai-history-list">
            {conversations.isPending ? <p className="ai-history-state">Loading conversations…</p> : conversations.isError ? <div className="ai-history-state" role="alert">Could not load conversation history.<button type="button" className="button button-secondary" onClick={() => void conversations.refetch()}>Try again</button></div> : visibleConversations.length ? visibleConversations.map((item) => (
              <div className={`ai-conversation ${conversationId === item._id ? "active" : ""}`} key={item._id}>
                <button type="button" className="ai-conversation-open" disabled={loading || conversationLoading} onClick={() => void openConversation(item._id)} title={item.title}><span>{item.title}</span></button>
                <button type="button" className="icon-button ai-conversation-delete" disabled={loading} aria-label={`Delete ${item.title}`} title="Delete conversation" onClick={() => void deleteConversation(item)}><Trash2 size={15} /></button>
              </div>
            )) : <p className="ai-history-state">{historySearch ? "No matching conversations." : "Your conversations will appear here."}</p>}
          </div>
        </aside>

        <section className="ai-chat" aria-label="Nexus AI conversation">
          <header className="ai-chat-header">
            <button type="button" className="icon-button ai-history-toggle" aria-label="Open conversation history" onClick={() => setHistoryOpen((open) => !open)}><Bot size={19} /></button>
            <div className="ai-chat-heading"><strong>{activeConversation?.title || "Nexus AI"}</strong><span>{loading ? <><LoaderCircle size={12} className="ai-spinner" /> Generating response</> : "Your workspace assistant"}</span></div>
            <button type="button" className="button button-secondary ai-header-new" disabled={loading} onClick={startNewConversation}><Plus size={15} /> New chat</button>
          </header>

          <div className="ai-messages" ref={messageScroller}>
            <div className="ai-message-list">
              {messages.length ? messages.map((message, index) => (
                <article className={`ai-message ${message.role}`} key={`${message.role}-${index}`}>
                  <div className="ai-message-author">{message.role === "user" ? "You" : <><span className="ai-author-mark"><Bot size={14} /></span>Nexus AI</>}</div>
                  {message.role === "assistant" ? <AiMarkdown content={message.content || (loading && index === messages.length - 1 ? "Thinking…" : "")} /> : <p>{message.content}</p>}
                  {message.role === "assistant" && message.content && <div className="ai-response-actions">
                    <button type="button" className="icon-button" aria-label="Copy response" title="Copy response" onClick={() => void navigator.clipboard.writeText(message.content).then(() => toast.success("Copied"))}><Copy size={15} /></button>
                    {index === messages.length - 1 && <button type="button" className="icon-button" aria-label="Regenerate response" title="Regenerate response" disabled={loading} onClick={() => { const prompt = messages.slice(0, index).reverse().find((item) => item.role === "user")?.content; if (prompt) void send(prompt, true); }}><RotateCw size={15} /></button>}
                  </div>}
                  {loading && message.role === "assistant" && index === messages.length - 1 && <span className="ai-stream-cursor" aria-label="Generating response" />}
                </article>
              )) : <div className="ai-empty-state"><span className="ai-empty-icon"><Bot size={22} /></span><h1>How can Nexus help?</h1><p>Ask about your projects, tasks, or authorized workspace knowledge.</p><span className="ai-empty-hint">Nexus AI uses the information you have access to.</span></div>}
            </div>
            {showScrollLatest && <button type="button" className="ai-scroll-latest" onClick={() => scrollLatest()}><ArrowDown size={15} /> Latest response</button>}
          </div>

          <form className="ai-composer" onSubmit={(event) => { event.preventDefault(); void send(); }}>
            <div className="ai-composer-box">
              <textarea ref={composer} rows={1} value={draft} onChange={(event) => { setDraft(event.target.value); resizeComposer(event.target); }} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); void send(); } }} placeholder="Message Nexus AI…" aria-label="Message Nexus AI" disabled={loading} />
              <button className="ai-send-button" type="submit" disabled={loading || !draft.trim()} aria-label="Send message" title="Send message"><Send size={17} /></button>
            </div>
            <span className="ai-composer-hint">Enter to send <span>·</span> Shift + Enter for a new line</span>
          </form>
        </section>
      </div>
      {historyOpen && <button type="button" className="ai-history-backdrop" aria-label="Close conversation history" onClick={() => setHistoryOpen(false)} />}
    </div>
  );
}
