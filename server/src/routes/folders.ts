import { Router } from "express";
import db from "../db.js";
import { requireAuth } from "../middleware/requireAuth.js";

export const foldersRouter = Router();
foldersRouter.use(requireAuth);

type FolderRow = { id: string; user_id: string; name: string; created_at: string };

function rowToFolder(row: FolderRow) {
  return { id: row.id, name: row.name, createdAt: row.created_at };
}

// GET /api/folders
foldersRouter.get("/", (req, res) => {
  const rows = db
    .prepare("SELECT * FROM folders WHERE user_id = ? ORDER BY created_at ASC")
    .all(req.user!.id) as FolderRow[];
  res.json({ folders: rows.map(rowToFolder) });
});

// POST /api/folders
foldersRouter.post("/", (req, res) => {
  const { id, name, createdAt } = req.body as { id: string; name: string; createdAt: string };

  if (!id || !name) {
    res.status(400).json({ error: "id and name are required." });
    return;
  }

  db.prepare(
    "INSERT INTO folders (id, user_id, name, created_at) VALUES (?, ?, ?, ?)"
  ).run(id, req.user!.id, name, createdAt ?? new Date().toISOString());

  const row = db.prepare("SELECT * FROM folders WHERE id = ?").get(id) as FolderRow;
  res.status(201).json({ folder: rowToFolder(row) });
});

// PUT /api/folders/:id
foldersRouter.put("/:id", (req, res) => {
  const { name } = req.body as { name?: string };
  if (!name) {
    res.status(400).json({ error: "name is required." });
    return;
  }

  const result = db
    .prepare("UPDATE folders SET name = ? WHERE id = ? AND user_id = ?")
    .run(name, req.params.id, req.user!.id);

  if (result.changes === 0) {
    res.status(404).json({ error: "Folder not found." });
    return;
  }

  const row = db.prepare("SELECT * FROM folders WHERE id = ?").get(req.params.id) as FolderRow;
  res.json({ folder: rowToFolder(row) });
});

// DELETE /api/folders/:id
foldersRouter.delete("/:id", (req, res) => {
  const result = db
    .prepare("DELETE FROM folders WHERE id = ? AND user_id = ?")
    .run(req.params.id, req.user!.id);

  if (result.changes === 0) {
    res.status(404).json({ error: "Folder not found." });
    return;
  }

  // Unassign threads that were in this folder
  db.prepare("UPDATE threads SET folder_id = NULL WHERE folder_id = ? AND user_id = ?")
    .run(req.params.id, req.user!.id);

  res.json({ ok: true });
});
