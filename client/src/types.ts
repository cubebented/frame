export type MessageRole = "user" | "assistant";

export type ChatMode = "chat" | "skills";

export type Customization = {
  detail: "concise" | "balanced" | "deep";
  style: "clean" | "annotated";
};

export type Plan = {
  title: string;
  body: string;
};

export type QuestionOption = {
  text: string;
  recommended?: boolean;
};

export type ClarifyingQuestion = {
  id: string;
  question: string;
  type?: "choice" | "slider" | "number" | "text";
  options: QuestionOption[];
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  defaultValue?: number | string;
  placeholder?: string;
};

export type QuestionsBlock = {
  questions: ClarifyingQuestion[];
};

export type ThinkBlock = {
  label: string;
  content: string;
};

export type ChatMessage = {
  id: string;
  role: MessageRole;
  content: string;
  /** Full AI response including XML tags — sent back to API for context */
  rawContent?: string;
  thinkingBlocks?: ThinkBlock[];
  thinking?: string;
  thinkingLabel?: string;
  plan?: Plan;
  questionsBlock?: QuestionsBlock;
  createdAt: string;
};

export type ChatThread = {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  mode: ChatMode;
  messages: ChatMessage[];
  folderId?: string;
};

export type ConversationFolder = {
  id: string;
  name: string;
  createdAt: string;
};

export type ChatRequest = {
  messages: Array<Pick<ChatMessage, "role" | "content">>;
  mode: ChatMode;
  customization: Customization;
  planMode?: boolean;
  extendedThinking?: boolean;
};

export type ChatResponse = {
  reply: string;
};
