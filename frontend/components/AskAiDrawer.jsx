"use client";

import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { API_BASE } from "@/lib/drivers";

function mapDbMessages(conversationId, dbMessages = []) {
  return dbMessages.map((msg, idx) => ({
    id: `${conversationId || "msg"}-${idx}`,
    sender: msg.role === "user" ? "user" : "bot",
    text: msg.content,
  }));
}

export default function AskAiDrawer({ open, onClose }) {
  const [query, setQuery] = useState("");
  const [sessions, setSessions] = useState([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const bottomRef = useRef(null);

  // Scroll to bottom when messages change
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  // Load all conversations and automatically open the most recent one
  useEffect(() => {
    if (!open) return;
    let active = true;

    async function loadSessionsAndLatest() {
      setSessionsLoading(true);
      try {
        const { data } = await axios.get(`${API_BASE}/chatbot/sessions`, {
          withCredentials: true,
        });
        if (!active) return;

        const list = Array.isArray(data?.sessions) ? data.sessions : [];
        setSessions(list);

        if (list.length > 0) {
          const latestId = list[0].conversation_id;
          setConversationId(latestId);
          setChatLoading(true);
          try {
            const res = await axios.get(
              `${API_BASE}/chatbot/sessions/${latestId}`,
              { withCredentials: true }
            );
            if (!active) return;
            setMessages(mapDbMessages(latestId, res.data?.messages || []));
          } finally {
            if (active) setChatLoading(false);
          }
        } else {
          setConversationId(null);
          setMessages([]);
        }
      } catch (err) {
        console.error("Failed to load chat sessions:", err);
      } finally {
        if (active) setSessionsLoading(false);
      }
    }

    loadSessionsAndLatest();
    return () => {
      active = false;
    };
  }, [open]);

  async function refreshSessions() {
    try {
      const { data } = await axios.get(`${API_BASE}/chatbot/sessions`, {
        withCredentials: true,
      });
      setSessions(Array.isArray(data?.sessions) ? data.sessions : []);
    } catch (err) {
      console.error("Failed to refresh sessions:", err);
    }
  }

  async function handleSelectSession(selectedId) {
    if (!selectedId || sending) return;
    if (selectedId === conversationId && messages.length > 0) return;

    setConversationId(selectedId);
    setChatLoading(true);
    try {
      const { data } = await axios.get(
        `${API_BASE}/chatbot/sessions/${selectedId}`,
        { withCredentials: true }
      );
      setMessages(mapDbMessages(selectedId, data?.messages || []));
    } catch (err) {
      console.error("Failed to load conversation:", err);
      setMessages([
        {
          id: `${selectedId}-load-err`,
          sender: "bot",
          text: "Could not load this conversation. Please try again.",
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  }

  function handleNewConversation() {
    if (sending) return;
    setConversationId(null);
    setMessages([]);
    setQuery("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const text = query.trim();
    if (!text || sending) return;

    const userMsg = {
      id: `${Date.now()}-user`,
      sender: "user",
      text,
    };

    setMessages((prev) => [...prev, userMsg]);
    setQuery("");
    setSending(true);

    try {
      const { data } = await axios.post(
        `${API_BASE}/chatbot/message`,
        {
          message: text,
          conversation_id: conversationId,
        },
        { withCredentials: true }
      );

      if (data?.conversation_id) {
        setConversationId(data.conversation_id);
      }

      if (Array.isArray(data?.messages)) {
        setMessages(mapDbMessages(data.conversation_id, data.messages));
      } else {
        const replyText =
          typeof data === "string"
            ? data
            : data?.reply || data?.message || data?.response || JSON.stringify(data);

        setMessages((prev) => [
          ...prev,
          {
            id: `${Date.now()}-bot`,
            sender: "bot",
            text: replyText,
          },
        ]);
      }

      await refreshSessions();
    } catch (err) {
      console.error("Failed to send chatbot message:", err);
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-err`,
          sender: "bot",
          text: "Sorry, could not reach the server. Please try again.",
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-[1px]">
      <div className="flex h-full w-full max-w-3xl border-l border-[#e4e6dc] bg-[#f6f6ef] shadow-2xl">
        {/* Sidebar: Previous conversations + New conversation */}
        {sidebarOpen && (
          <aside className="flex w-56 shrink-0 flex-col border-r border-[#e4e6dc] bg-white sm:w-64">
            <div className="border-b border-[#e4e6dc] p-3">
              <button
                type="button"
                onClick={handleNewConversation}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#102921] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#193b30]"
              >
                <span aria-hidden="true">+</span>
                New conversation
              </button>
            </div>

            <div className="flex-1 space-y-1 overflow-y-auto p-2">
              {sessionsLoading && (
                <p className="px-2 py-3 text-xs text-slate-400">
                  Loading chats...
                </p>
              )}

              {!sessionsLoading && sessions.length === 0 && (
                <p className="px-2 py-3 text-xs text-slate-400">
                  No previous conversations yet.
                </p>
              )}

              {!sessionsLoading &&
                sessions.map((session) => {
                  const isActive = session.conversation_id === conversationId;
                  return (
                    <button
                      key={session.conversation_id}
                      type="button"
                      onClick={() => handleSelectSession(session.conversation_id)}
                      className={`w-full rounded-xl px-3 py-2.5 text-left transition ${
                        isActive
                          ? "bg-[#e6eedb] text-[#102921]"
                          : "text-[#2d3e37] hover:bg-[#f4f3ec]"
                      }`}
                    >
                      <p className="truncate text-xs font-semibold">
                        {session.title || "New conversation"}
                      </p>
                      <p className="mt-0.5 text-[10px] text-slate-500">
                        {session.message_count || 0} messages
                      </p>
                    </button>
                  );
                })}
            </div>
          </aside>
        )}

        {/* Main Chat Area */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[#e4e6dc] bg-white px-4 py-3.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSidebarOpen((v) => !v)}
                className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                aria-label="Toggle conversations sidebar"
              >
                {sidebarOpen ? "Hide" : "Chats"}
              </button>
              <p className="text-sm font-bold text-[#102921]">
                Ask AI Assistant
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Close
            </button>
          </div>

          {/* Chat messages area */}
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {chatLoading && (
              <p className="mt-8 text-center text-xs text-slate-500">
                Loading conversation...
              </p>
            )}

            {!chatLoading && messages.length === 0 && (
              <p className="mt-8 text-center text-xs text-slate-500">
                Send a message below to start a new conversation.
              </p>
            )}

            {!chatLoading &&
              messages.map((msg) => {
                const isUser = msg.sender === "user";
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-xs leading-5 whitespace-pre-wrap ${
                        isUser
                          ? "rounded-br-sm bg-[#102921] text-white"
                          : "rounded-bl-sm border border-[#e4e6dc] bg-white text-[#102921]"
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                );
              })}

            {sending && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-bl-sm border border-[#e4e6dc] bg-white px-3.5 py-2 text-xs text-slate-500">
                  Typing...
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Input form */}
          <form
            onSubmit={handleSubmit}
            className="border-t border-[#e4e6dc] bg-white p-4"
          >
            <div className="flex gap-2">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type your message..."
                aria-label="Message"
                className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs text-[#102921] outline-none focus:border-[#102921]"
              />
              <button
                type="submit"
                disabled={sending || !query.trim()}
                className="rounded-xl bg-[#102921] px-4 py-2 text-xs font-semibold text-white hover:bg-[#193b30] disabled:opacity-60"
              >
                Ask
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
