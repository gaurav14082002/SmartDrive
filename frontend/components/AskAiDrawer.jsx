"use client";

import { useEffect, useRef, useState } from "react";
import { API_BASE } from "@/lib/drivers";

export default function AskAiDrawer({ open, onClose }) {
  const [query, setQuery] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    console.log("Chat messages:", messages);
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  if (!open) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    const text = query.trim();
    if (!text || loading) return;

    const userMsg = {
      id: `${Date.now()}-user`,
      sender: "user",
      text,
    };

    setMessages((prev) => [...prev, userMsg]);
    setQuery("");
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/chatbot/message`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });

      if (!res.ok) {
        throw new Error(`Chatbot API failed (${res.status})`);
      }

      const data = await res.json();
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
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-[1px]">
      <div className="flex h-full w-full max-w-md flex-col border-l border-[#e4e6dc] bg-[#f6f6ef] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#e4e6dc] bg-white px-5 py-4">
          <p className="text-sm font-bold text-[#102921]">Ask AI Assistant</p>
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
          {messages.length === 0 && (
            <p className="mt-8 text-center text-xs text-slate-500">
              Send a message below to start chatting.
            </p>
          )}

          {messages.map((msg) => {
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

          {loading && (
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
              disabled={loading || !query.trim()}
              className="rounded-xl bg-[#102921] px-4 py-2 text-xs font-semibold text-white hover:bg-[#193b30] disabled:opacity-60"
            >
              Ask
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
