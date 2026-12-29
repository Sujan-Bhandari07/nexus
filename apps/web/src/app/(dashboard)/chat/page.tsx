"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Send } from "lucide-react";
import { io, Socket } from "socket.io-client";
import { API_URL } from "../../../lib/api";
import { graphqlRequest, unwrapGraphQL } from "../../../lib/graphql";

interface Conversation { _id: string; name?: string; type: string; memberIds: string[] }
interface Message { _id: string; senderId: string; content: string; createdAt: string }

export default function ChatPage() {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [conversationId, setConversationId] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const conversations = useQuery({
    queryKey: ["conversations"],
    queryFn: async () => {
      const result = await graphqlRequest<{ chats: unknown }>("query Chats { chats }");
      return unwrapGraphQL<Conversation[]>(result.chats) ?? [];
    },
  });

  useEffect(() => {
    const client = io(`${API_URL.replace("/api", "")}/chat`, { withCredentials: true, transports: ["websocket"] });
    setSocket(client);
    client.on("chat:message:new", (message: Message) => setMessages((current) => [...current, message]));
    return () => { client.off("chat:message:new"); client.disconnect(); };
  }, []);

  async function join(conversation: Conversation) {
    setConversationId(conversation._id);
    const result = await graphqlRequest<{ chatMessages: unknown }>("query ChatMessages($chatId: ID!, $page: Int, $limit: Int) { chatMessages(chatId: $chatId, page: $page, limit: $limit) }", { chatId: conversation._id, page: 1, limit: 50 });
    const list = unwrapGraphQL<{ items?: Message[] } | Message[]>(result.chatMessages);
    setMessages(Array.isArray(list) ? list : list?.items || []);
    socket?.emit("chat:join", { conversationId: conversation._id });
  }

  function send() {
    if (!draft.trim() || !conversationId) return;
    socket?.emit("chat:message", { conversationId, content: draft.trim() });
    setDraft("");
  }

  return (
    <div className="chat-layout">
      <aside className="conversation-list">
        <div className="panel-header"><h2>Conversations</h2></div>
        {conversations.data?.length ? conversations.data.map((conversation) => (
          <button className={`conversation ${conversationId === conversation._id ? "active" : ""}`} style={{ width:"100%", border:0, background:"transparent", color:"inherit", textAlign:"left", cursor:"pointer" }} key={conversation._id} onClick={() => join(conversation)}>
            <div className="avatar">{(conversation.name || conversation.type)[0]}</div><div><strong>{conversation.name || `${conversation.type} conversation`}</strong><span>{conversation.memberIds.length} members</span></div>
          </button>
        )) : <div className="empty" style={{ minHeight:160 }}><div><strong>No conversations</strong>Create a conversation through the chat API.</div></div>}
      </aside>
      <section className="chat-main">
        <header className="chat-header"><strong>{conversationId ? "Conversation" : "Select a conversation"}</strong></header>
        <div className="chat-messages">
          {conversationId ? messages.length ? messages.map((message) => <div className="message" key={message._id}><div className="avatar">U</div><div className="message-body"><strong>{message.senderId.slice(0, 8)}</strong><p>{message.content}</p></div></div>) : <div className="empty"><div><strong>No messages yet</strong>Start the conversation.</div></div> : <div className="empty"><div><strong>Team chat</strong>Choose a conversation to view message history.</div></div>}
        </div>
        <div className="chat-composer"><input className="input" value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => event.key === "Enter" && send()} placeholder="Write a message" disabled={!conversationId} /><button className="button button-primary button-icon" onClick={send} disabled={!conversationId} aria-label="Send"><Send /></button></div>
      </section>
    </div>
  );
}
