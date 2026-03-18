import { getAuthHeaders } from "./authApi";
import type { ChatThread } from "../types";

const BASE = "/api/threads";

export async function fetchThreads(): Promise<ChatThread[]> {
  const res = await fetch(BASE, { headers: getAuthHeaders() });
  if (!res.ok) throw new Error("Failed to load threads.");
  const data = await res.json();
  return data.threads as ChatThread[];
}

export async function createThread(thread: ChatThread): Promise<ChatThread> {
  const res = await fetch(BASE, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(thread),
  });
  if (!res.ok) throw new Error("Failed to create thread.");
  const data = await res.json();
  return data.thread as ChatThread;
}

export async function updateThread(
  id: string,
  patch: Partial<ChatThread> & { folderId?: string | null }
): Promise<ChatThread> {
  const res = await fetch(`${BASE}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error("Failed to update thread.");
  const data = await res.json();
  return data.thread as ChatThread;
}

export async function deleteThread(id: string): Promise<void> {
  await fetch(`${BASE}/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
}
