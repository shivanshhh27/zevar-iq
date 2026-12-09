"use client";

// A small chat bubble in the corner. It sends the conversation to /api/chat, which asks the Pinecone Assistant.

import { useEffect, useRef, useState } from "react";

type Msg = { role: "user" | "assistant"; content: string };

const STARTERS = ["What does Zevar IQ do?", "Is my data stored?", "What does it cost?"];

export default function ChatBot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, busy, open]);

  async function send(question: string) {
    const q = question.trim();
    if (!q || busy) return;
    const next: Msg[] = [...messages, { role: "user", content: q }];
    setMessages(next);
    setText("");
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: next }) });
      const data = await res.json().catch(() => ({}));
      if (res.ok && typeof data.reply === "string") setMessages([...next, { role: "assistant", content: data.reply }]);
      else setError(data.error || "The chatbot could not answer right now. Please try again.");
    } catch {
      setError("Could not reach the chatbot. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3">
      {open && (
        <div className="pop card flex h-[30rem] max-h-[calc(100svh-7rem)] w-[min(23rem,calc(100vw-2rem))] flex-col overflow-hidden p-0" style={{ boxShadow: "0 30px 80px rgba(28,7,9,0.45)" }} role="dialog" aria-label="Zevar IQ chat">
          <div className="flex items-center justify-between px-4 py-3" style={{ background: "linear-gradient(135deg, var(--maroon-800), var(--maroon-950))", color: "#fff", borderBottom: "2px solid var(--gold)" }}>
            <span className="flex items-center gap-3">
              <span className="oli-avatar" aria-hidden="true" />
              <span className="leading-tight">
                <span className="block font-[family-name:var(--font-fraunces)] text-lg font-semibold">Ask Oli</span>
                <span className="block text-xs font-normal opacity-75">Zevar IQ assistant</span>
              </span>
            </span>
            <button className="rounded-full px-3 py-1.5 text-sm font-bold transition-colors hover:bg-white/10" style={{ color: "var(--gold-300)" }} onClick={() => setOpen(false)}>
              Close
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm" style={{ background: "var(--ivory)" }}>
            {messages.length === 0 && (
              <div>
                <p style={{ color: "var(--muted)" }}>Ask about what Zevar IQ does, how it works, your data, or pricing.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {STARTERS.map((s) => (
                    <button key={s} className="chip chip-gold" onClick={() => send(s)}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={`pop ${m.role === "user" ? "flex justify-end" : "flex justify-start"}`}>
                <p
                  className="max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2"
                  style={m.role === "user" ? { background: "linear-gradient(135deg,#e8c872,#c9973a)", color: "var(--maroon-950)", borderBottomRightRadius: 6 } : { background: "var(--paper)", border: "1px solid var(--line)", borderBottomLeftRadius: 6 }}
                >
                  {m.content}
                </p>
              </div>
            ))}
            {busy && (
              <p className="typing text-xs font-semibold" style={{ color: "var(--muted)" }} aria-label="Thinking">
                <span />
                <span />
                <span />
              </p>
            )}
            {error && <p className="alert alert-warn">{error}</p>}
            <div ref={endRef} />
          </div>

          <form
            className="flex gap-2 border-t p-3"
            style={{ borderColor: "var(--line)" }}
            onSubmit={(e) => {
              e.preventDefault();
              send(text);
            }}
          >
            <input className="input min-w-0 flex-1" value={text} maxLength={500} placeholder="Type your question" aria-label="Your question" onChange={(e) => setText(e.target.value)} />
            <button className="btn btn-primary btn-sm" type="submit" disabled={busy || !text.trim()}>
              Send
            </button>
          </form>
          <p className="px-3 pb-2.5 text-[11px]" style={{ color: "var(--muted)" }}>
            AI answers can be wrong. Please check anything important.
          </p>
        </div>
      )}
      <div className="flex flex-col items-center gap-1">
        {!open && (
          <button className="oli" onClick={() => setOpen(true)} aria-label="Chat with Oli, the Zevar IQ assistant" title="Hi, I am Oli. Ask me anything!">
            <span className="oli-tip" aria-hidden="true">
              Hi, I am Oli. Ask me anything!
            </span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/oli/oli-open.png" alt="" width={340} height={356} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="oli-closed" src="/oli/oli-closed.png" alt="" width={340} height={356} aria-hidden="true" />
          </button>
        )}
        <button className="btn btn-primary" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          {open ? "Hide chat" : "Chat with us"}
        </button>
      </div>
    </div>
  );
}
