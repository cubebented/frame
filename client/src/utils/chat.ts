import type { ChatMode } from "../types";

export const modeLabels: Record<ChatMode, string> = {
  chat: "Chat",
  skills: "Skills",
};

export function createId(prefix: string) {
  return `${prefix}-${crypto.randomUUID()}`;
}

export function deriveChatTitle(input: string) {
  const cleaned = input.replace(/\s+/g, " ").trim();
  if (!cleaned) {
    return "New chat";
  }

  const title = cleaned.split(" ").slice(0, 6).join(" ");
  return title.length > 52 ? `${title.slice(0, 49)}...` : title;
}

export function formatTimestamp(dateString: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
  }).format(new Date(dateString));
}

export function getModeHint(mode: ChatMode) {
  switch (mode) {
    case "chat":
      return "General Roblox help, debugging, and explanation";
    case "skills":
      return "More action-oriented Roblox implementation help";
    default:
      return "";
  }
}

export function formatConversationTime(dateString: string) {
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(dateString));
}
