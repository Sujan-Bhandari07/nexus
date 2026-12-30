"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, Search, Send, ArrowLeft, Clock3 } from "lucide-react";
import { io, Socket } from "socket.io-client";
import { API_URL, api, getApiErrorMessage } from "../../../lib/api";
import { graphqlRequest, unwrapGraphQL } from "../../../lib/graphql";
import { useOrganizationContext } from "../../../components/organization-context";
import { ChatSkeleton, ConversationListSkeleton } from "../../../components/skeletons";

type Conversation = { _id: string; name?: string; type: string; memberIds: string[]; organizationId?: string; projectId?: string };
type Message = { _id: string; senderId: string; content: string; createdAt: string };
export default function ChatPage() {
  const { selectedOrganization } = useOrganizationContext();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [active, setActive] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [hasPrevious, setHasPrevious] = useState(false);
  const [error, setError] = useState("");
  const [messagesLoading, setMessagesLoading] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const profile = useQuery({ queryKey: ["profile"], queryFn: async () => { const r = await graphqlRequest<{ me: unknown }>("query Me { me }"); return unwrapGraphQL<{ data?: { id?: string }; id?: string }>(r.me); } });
  const conversations = useQuery({ queryKey: ["conversations"], queryFn: async () => (await api.get("/chat/conversations")).data as Conversation[] });
  const userId = profile.data?.data?.id ?? profile.data?.id ?? "";
  useEffect(() => {
    const client = io(`${API_URL.replace(/\/api\/?$/, "")}/chat`, { withCredentials: true, transports: ["websocket"] });
    setSocket(client);
    client.on("chat:message:new", (message: Message) => setMessages((current) => current.some((item) => item._id === message._id) ? current : [...current, message]));
    return () => { client.disconnect(); };
  }, []);
  const loadMessages = useCallback(async (conversation: Conversation, nextPage = 1, older = false) => {
    setError("");
    if (!older) setMessagesLoading(true);
    try {
      const response = await api.get(`/chat/conversations/${conversation._id}/messages`, { params: { page: nextPage, limit: 50 } });
      const items = (response.data?.items ?? []) as Message[];
      setMessages((current) => older ? [...items, ...current] : items);
      setPage(nextPage); setHasPrevious(nextPage * 50 < (response.data?.total ?? 0));
      if (!older) setTimeout(() => bottom.current?.scrollIntoView({ behavior: "smooth" }), 0);
    } catch (e) { setError(getApiErrorMessage(e, "Could not load messages.")); }
    finally { if (!older) setMessagesLoading(false); }
  }, []);
  async function selectConversation(conversation: Conversation) {
    if (active) socket?.emit("chat:leave", { conversationId: active._id });
    setActive(conversation); setMessages([]); setPage(1);
    socket?.emit("chat:join", { conversationId: conversation._id });
    await loadMessages(conversation);
    socket?.emit("chat:read", { conversationId: conversation._id });
  }
  async function createConversation() {
    if (!selectedOrganization) { setError("Choose an organization first."); return; }
    try {
      const found = conversations.data?.find((item) => item.type === "organization" && item.organizationId === selectedOrganization.id);
      if (found) { await selectConversation(found); return; }
      const response = await api.post("/chat/conversations", { type: "organization", name: `${selectedOrganization.organizationName} chat`, memberIds: selectedOrganization.members ?? [], organizationId: selectedOrganization.id });
      const created = response.data as Conversation;
      await conversations.refetch(); await selectConversation(created);
    } catch (e) { setError(getApiErrorMessage(e, "Could not create conversation.")); }
  }
  function send() {
    const content = draft.trim(); if (!content || !active || !socket) return;
    setDraft(""); socket.emit("chat:message", { conversationId: active._id, content }, (response: unknown) => { if (response && typeof response === "object" && "message" in response) setError(String((response as { message: unknown }).message)); });
  }
  const filtered = (conversations.data ?? []).filter((item) => `${item.name ?? ""} ${item.type}`.toLowerCase().includes(search.toLowerCase()));
  return <div className="chat-page"><div className="chat-layout">
    <aside className={`conversation-list ${active ? "chat-list-hidden-mobile" : ""}`}>
      <div className="panel-header"><h2>Conversations</h2><button className="icon-button" aria-label="New conversation" title="Start organization chat" onClick={() => void createConversation()}><Plus /></button></div>
      <label className="search" style={{ display: "flex", margin: "8px 0" }}><Search /><input aria-label="Search conversations" placeholder="Search conversations" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
      {conversations.isPending ? <ConversationListSkeleton /> : conversations.isError ? <div className="empty"><button onClick={() => void conversations.refetch()}>Retry loading conversations</button></div> : filtered.length ? filtered.map((item) => <button className={`conversation ${active?._id === item._id ? "active" : ""}`} style={{ width: "100%", border: 0, background: "transparent", color: "inherit", textAlign: "left", cursor: "pointer" }} key={item._id} onClick={() => void selectConversation(item)}><div className="avatar">{(item.name || item.type)[0]?.toUpperCase()}</div><div><strong>{item.name || `${item.type} conversation`}</strong><span>{item.memberIds.length} members</span></div></button>) : <div className="empty"><div><strong>{search ? "No matching conversations" : "No conversations yet"}</strong>{search ? "Try a different search." : "Start an organization conversation."}</div><button className="button button-secondary" onClick={() => void createConversation()}><Plus size={16} /> New conversation</button></div>}
    </aside>
    <section className={`chat-main ${!active ? "chat-main-hidden-mobile" : ""}`}>
      <header className="chat-header">{active && <button className="icon-button chat-back" aria-label="Back to conversations" onClick={() => setActive(null)}><ArrowLeft /></button>}<strong>{active?.name || (active ? `${active.type} conversation` : "Select a conversation")}</strong></header>
      <div className="chat-messages" key={active?._id ?? "none"}>
        {hasPrevious && <button className="button button-secondary" onClick={() => active && void loadMessages(active, page + 1, true)}>Load previous messages</button>}
        {error && <p role="alert" className="form-error">{error}</p>}
        {messagesLoading ? <ChatSkeleton /> : active ? messages.length ? messages.map((message) => <div className={`message ${message.senderId === userId ? "mine" : ""}`} key={message._id}><div className="avatar">{message.senderId === userId ? "Y" : "N"}</div><div className="message-body"><strong>{message.senderId === userId ? "You" : `Member ${message.senderId.slice(0, 6)}`}</strong><p>{message.content}</p><small><Clock3 size={12} /> {new Date(message.createdAt).toLocaleString()}</small></div></div>) : <div className="empty"><div><strong>No messages yet</strong>Start the conversation.</div></div> : <div className="empty"><div><strong>Team chat</strong>Choose a conversation to view message history.</div></div>}<div ref={bottom} />
      </div>
      <div className="chat-composer"><input className="input" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} placeholder="Write a message" disabled={!active} /><button className="button button-primary button-icon" onClick={send} disabled={!active || !draft.trim()} aria-label="Send"><Send /></button></div>
    </section>
  </div></div>;
}
