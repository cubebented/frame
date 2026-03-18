import { Router } from "express";
import { requestDeepSeekStream } from "../lib/deepseek.js";
import type { ChatRequestBody } from "../types.js";

export const chatRouter = Router();

chatRouter.post("/", async (req, res) => {
  const body = req.body as Partial<ChatRequestBody>;

  if (!body || !Array.isArray(body.messages) || body.messages.length === 0) {
    res.status(400).json({ error: "A conversation with at least one message is required." });
    return;
  }

  if (!body.mode || !body.customization) {
    res.status(400).json({ error: "Chat mode and customization are required." });
    return;
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  try {
    const stream = await requestDeepSeekStream(body as ChatRequestBody);
    const reader = stream.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith("data: ")) continue;

        const payload = trimmed.slice(6);
        if (payload === "[DONE]") {
          res.write("data: [DONE]\n\n");
          continue;
        }

        try {
          const chunk = JSON.parse(payload) as {
            choices?: Array<{ delta?: { content?: string } }>;
          };
          const token = chunk.choices?.[0]?.delta?.content;
          if (token) {
            res.write(`data: ${JSON.stringify(token)}\n\n`);
          }
        } catch {
          // skip malformed chunks
        }
      }
    }

    res.end();
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "The DeepSeek proxy could not complete the request.";
    res.write(`event: error\ndata: ${JSON.stringify(message)}\n\n`);
    res.end();
  }
});
