import type { ChatMode, ChatThread, ConversationFolder, Customization } from "../types";

const CHAT_STORAGE_KEY = "frame.chat.threads";
const CUSTOMIZATION_KEY = "frame.chat.customization";
const FOLDERS_STORAGE_KEY = "frame.chat.folders";

function normalizeMode(mode: unknown): ChatMode {
  if (mode === "skills") {
    return "skills";
  }

  return "chat";
}

export function loadThreads() {
  try {
    const raw = localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) {
      return [] as ChatThread[];
    }

    const parsed = JSON.parse(raw) as ChatThread[];
    if (!Array.isArray(parsed)) {
      return [] as ChatThread[];
    }

    return parsed
      .filter((thread): thread is ChatThread => typeof thread === "object" && thread !== null)
      .map((thread) => ({
        ...thread,
        mode: normalizeMode(thread.mode),
      }));
  } catch {
    return [] as ChatThread[];
  }
}

export function saveThreads(threads: ChatThread[]) {
  localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(threads.slice(0, 24)));
}

export function loadCustomization(): Customization {
  try {
    const raw = localStorage.getItem(CUSTOMIZATION_KEY);
    if (!raw) {
      throw new Error("missing");
    }

    return JSON.parse(raw) as Customization;
  } catch {
    return {
      detail: "balanced",
      style: "clean",
    };
  }
}

export function saveCustomization(customization: Customization) {
  localStorage.setItem(CUSTOMIZATION_KEY, JSON.stringify(customization));
}

export function loadFolders(): ConversationFolder[] {
  try {
    const raw = localStorage.getItem(FOLDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

export function saveFolders(folders: ConversationFolder[]) {
  localStorage.setItem(FOLDERS_STORAGE_KEY, JSON.stringify(folders));
}
