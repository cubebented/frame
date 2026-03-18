export type ChatMode = "chat" | "skills";

export type ChatRequestBody = {
  mode: ChatMode;
  customization: {
    detail: "concise" | "balanced" | "deep";
    style: "clean" | "annotated";
  };
  messages: Array<{
    role: "user" | "assistant";
    content: string;
  }>;
  planMode?: boolean;
  extendedThinking?: boolean;
};
