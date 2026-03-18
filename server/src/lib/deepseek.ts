import { env } from "../env.js";
import { createSystemPrompt } from "../prompts/systemPrompt.js";
import type { ChatRequestBody } from "../types.js";

export async function requestDeepSeekStream(body: ChatRequestBody) {
  if (!env.deepseekApiKey) {
    throw new Error("Missing DEEPSEEK_API_KEY on the server.");
  }

  const response = await fetch("https://api.deepseek.com/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.deepseekApiKey}`,
    },
    body: JSON.stringify({
      model: "deepseek-chat",
      temperature: 0.5,
      stream: true,
      messages: [
        {
          role: "system",
          content: createSystemPrompt(
            body.mode,
            body.customization.detail,
            body.customization.style,
            body.messages.length === 1,
            body.planMode ?? true,
            body.extendedThinking ?? false,
          ),
        },
        ...body.messages,
      ],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || "DeepSeek request failed.");
  }

  if (!response.body) {
    throw new Error("DeepSeek returned no response body.");
  }

  return response.body;
}
