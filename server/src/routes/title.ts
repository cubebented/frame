import { Router } from "express";
import { env } from "../env.js";

export const titleRouter = Router();

titleRouter.post("/", async (req, res) => {
  const { message, response: aiResponse } = req.body as { message?: string; response?: string };

  if (!message || typeof message !== "string") {
    res.status(400).json({ error: "A message is required." });
    return;
  }

  if (!env.deepseekApiKey) {
    res.status(500).json({ error: "Missing DEEPSEEK_API_KEY on the server." });
    return;
  }

  try {
    const response = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.deepseekApiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        temperature: 0.3,
        stream: false,
        max_tokens: 20,
        messages: [
          {
            role: "system",
            content:
              "You are a conversation titler. Given a user message and the assistant's reply, generate a concise 2-5 word title that captures what this conversation is actually about. Be specific and natural — like how a person would label it in their notes. Avoid generic filler like 'Help With', 'Question About', 'Asking About'. Just name the subject directly. Respond with ONLY the title, no punctuation, no quotes.",
          },
          {
            role: "user",
            content: `User: ${message}\nAssistant: ${aiResponse ?? ""}`,
          },
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || "DeepSeek request failed.");
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const title = data.choices?.[0]?.message?.content?.trim() || "";

    res.json({ title });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Title generation failed.";
    res.status(500).json({ error: message });
  }
});
