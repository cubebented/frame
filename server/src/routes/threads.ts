import { Router } from "express";
import db from "../db.js";
import { requireAuth } from "../middleware/requireAuth.js";

export const threadsRouter = Router();
threadsRouter.use(requireAuth);

type ThreadRow = {
  id: string;
  user_id: string;
  title: string;
  mode: string;
  folder_id: string | null;
  messages: string;
  created_at: string;
  updated_at: string;
};

function rowToThread(row: ThreadRow) {
  return {
    id: row.id,
    title: row.title,
    mode: row.mode,
    folderId: row.folder_id ?? undefined,
    messages: JSON.parse(row.messages),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// GET /api/threads
threadsRouter.get("/", (req, res) => {
  const rows = db
    .prepare("SELECT * FROM threads WHERE user_id = ? ORDER BY updated_at DESC")
    .all(req.user!.id) as ThreadRow[];
  res.json({ threads: rows.map(rowToThread) });
});

// POST /api/threads
threadsRouter.post("/", (req, res) => {
  const { id, title, mode, folderId, messages, createdAt, updatedAt } = req.body as {
    id: string;
    title: string;
    mode: string;
    folderId?: string;
    messages: unknown[];
    createdAt: string;
    updatedAt: string;
  };

  if (!id || !title) {
    res.status(400).json({ error: "id and title are required." });
    return;
  }

  db.prepare(
    `INSERT OR REPLACE INTO threads (id, user_id, title, mode, folder_id, messages, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    req.user!.id,
    title,
    mode ?? "chat",
    folderId ?? null,
    JSON.stringify(messages ?? []),
    createdAt ?? new Date().toISOString(),
    updatedAt ?? new Date().toISOString()
  );

  const row = db.prepare("SELECT * FROM threads WHERE id = ?").get(id) as ThreadRow;
  res.status(201).json({ thread: rowToThread(row) });
});

// PUT /api/threads/:id
threadsRouter.put("/:id", (req, res) => {
  const row = db
    .prepare("SELECT * FROM threads WHERE id = ? AND user_id = ?")
    .get(req.params.id, req.user!.id) as ThreadRow | undefined;

  if (!row) {
    res.status(404).json({ error: "Thread not found." });
    return;
  }

  const { title, mode, folderId, messages, updatedAt } = req.body as Partial<{
    title: string;
    mode: string;
    folderId: string | null;
    messages: unknown[];
    updatedAt: string;
  }>;

  db.prepare(
    `UPDATE threads SET
      title = ?,
      mode = ?,
      folder_id = ?,
      messages = ?,
      updated_at = ?
     WHERE id = ? AND user_id = ?`
  ).run(
    title ?? row.title,
    mode ?? row.mode,
    folderId !== undefined ? folderId : row.folder_id,
    messages !== undefined ? JSON.stringify(messages) : row.messages,
    updatedAt ?? new Date().toISOString(),
    req.params.id,
    req.user!.id
  );

  const updated = db.prepare("SELECT * FROM threads WHERE id = ?").get(req.params.id) as ThreadRow;
  res.json({ thread: rowToThread(updated) });
});

// DELETE /api/threads/:id
threadsRouter.delete("/:id", (req, res) => {
  const result = db
    .prepare("DELETE FROM threads WHERE id = ? AND user_id = ?")
    .run(req.params.id, req.user!.id);
  if (result.changes === 0) {
    res.status(404).json({ error: "Thread not found." });
    return;
  }
  res.json({ ok: true });
});
