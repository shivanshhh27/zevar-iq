// Answers visitors' questions with a Pinecone Assistant. The key stays on the server, never in the browser.

export const maxDuration = 60;

const HOST = process.env.PINECONE_ASSISTANT_HOST || "https://prod-1-data.ke.pinecone.io";
const NAME = process.env.PINECONE_ASSISTANT_NAME || "zevar";

type Msg = { role: "user" | "assistant"; content: string };

// Keeps only the last few well-formed messages, so one request can't be huge.
function clean(input: unknown): Msg[] | null {
  if (!Array.isArray(input)) return null;
  const msgs: Msg[] = [];
  for (const m of input.slice(-8)) {
    if (!m || (m.role !== "user" && m.role !== "assistant") || typeof m.content !== "string") return null;
    const content = m.content.trim().slice(0, 500);
    if (content) msgs.push({ role: m.role, content });
  }
  return msgs.length > 0 && msgs[msgs.length - 1].role === "user" ? msgs : null;
}

export async function POST(request: Request) {
  const key = process.env.PINECONE_API_KEY;
  if (!key) return Response.json({ error: "The chatbot is not set up on this server yet.", code: "nokey" }, { status: 503 });

  let messages: Msg[] | null;
  try {
    messages = clean((await request.json()).messages);
  } catch {
    messages = null;
  }
  if (!messages) return Response.json({ error: "Ask a question first." }, { status: 400 });

  try {
    const res = await fetch(`${HOST}/assistant/chat/${encodeURIComponent(NAME)}`, {
      method: "POST",
      headers: { "Api-Key": key, "Content-Type": "application/json", "X-Pinecone-Api-Version": "2025-10" },
      body: JSON.stringify({ messages, stream: false }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) {
      console.error("Pinecone chat failed:", res.status, (await res.text()).slice(0, 300));
      return Response.json({ error: "The chatbot could not answer right now." }, { status: 502 });
    }
    const data = await res.json();
    const reply = data?.message?.content;
    if (typeof reply !== "string" || !reply.trim()) throw new Error("empty answer");
    return Response.json({ reply });
  } catch (e) {
    console.error("Pinecone chat error:", e instanceof Error ? e.message : e);
    return Response.json({ error: "The chatbot could not answer right now." }, { status: 502 });
  }
}
