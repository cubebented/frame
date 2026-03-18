import type { ChatRequest } from "../types";

export async function streamChat(
  request: ChatRequest,
  onToken: (token: string) => void,
): Promise<void> {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    // Safely read the body as text first, then try to parse JSON.
    // response.json() throws if the body is empty — which was causing the
    // "Unexpected end of JSON input" error the user saw.
    let message = "Frame could not reach the model right now.";
    try {
      const text = await response.text();
      if (text.trim()) {
        const err = JSON.parse(text) as { error?: string };
        if (err.error) message = err.error;
      }
    } catch {
      // body wasn't JSON — use the fallback message above
    }
    throw new Error(message);
  }

  const reader = response.body?.getReader();
  if (!reader) throw new Error("No response stream.");

  const decoder = new TextDecoder();
  let buffer = "";
  let isErrorEvent = false;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      const trimmed = line.trim();

      // Blank line resets SSE event-type context
      if (!trimmed) {
        isErrorEvent = false;
        continue;
      }

      // Track whether this SSE event is an error so the data line
      // can be thrown as an Error instead of passed to onToken.
      if (trimmed.startsWith("event:")) {
        isErrorEvent = trimmed === "event: error";
        continue;
      }

      if (!trimmed.startsWith("data: ")) continue;

      const payload = trimmed.slice(6);
      if (payload === "[DONE]") return;

      if (isErrorEvent) {
        try {
          const msg = JSON.parse(payload) as string;
          throw new Error(msg);
        } catch (e) {
          throw e instanceof Error ? e : new Error("Stream error.");
        }
      }

      try {
        const token = JSON.parse(payload) as string;
        onToken(token);
      } catch {
        // skip malformed chunks
      }
    }
  }
}
