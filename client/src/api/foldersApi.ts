import { getAuthHeaders } from "./authApi";
import type { ConversationFolder } from "../types";

const BASE = "/api/folders";

export async function fetchFolders(): Promise<ConversationFolder[]> {
  const res = await fetch(BASE, { headers: getAuthHeaders() });
  if (!res.ok) throw new Error("Failed to load folders.");
  const data = await res.json();
  return data.folders as ConversationFolder[];
}

export async function createFolder(folder: ConversationFolder): Promise<ConversationFolder> {
  const res = await fetch(BASE, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(folder),
  });
  if (!res.ok) throw new Error("Failed to create folder.");
  const data = await res.json();
  return data.folder as ConversationFolder;
}

export async function updateFolder(id: string, name: string): Promise<ConversationFolder> {
  const res = await fetch(`${BASE}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify({ name }),
  });
  if (!res.ok) throw new Error("Failed to update folder.");
  const data = await res.json();
  return data.folder as ConversationFolder;
}

export async function deleteFolder(id: string): Promise<void> {
  await fetch(`${BASE}/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
}
