import bcrypt from "bcryptjs";
import { Router } from "express";
import jwt from "jsonwebtoken";
import db from "../db.js";
import { env } from "../env.js";
import { requireAuth } from "../middleware/requireAuth.js";

export const authRouter = Router();

function createId() {
  return `user_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function signToken(payload: { id: string; username: string; email: string }) {
  return jwt.sign(payload, env.jwtSecret!, { expiresIn: "30d" });
}

// POST /api/auth/register
authRouter.post("/register", async (req, res) => {
  const { username, email, password } = req.body as {
    username?: string;
    email?: string;
    password?: string;
  };

  if (!username || !email || !password) {
    res.status(400).json({ error: "Username, email, and password are required." });
    return;
  }

  if (username.length < 2 || username.length > 32) {
    res.status(400).json({ error: "Username must be 2–32 characters." });
    return;
  }

  if (password.length < 6) {
    res.status(400).json({ error: "Password must be at least 6 characters." });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const id = createId();
  const now = new Date().toISOString();

  try {
    db.prepare(
      "INSERT INTO users (id, username, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?)"
    ).run(id, username.trim(), email.trim().toLowerCase(), passwordHash, now);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("UNIQUE")) {
      res.status(409).json({ error: "Username or email is already taken." });
    } else {
      res.status(500).json({ error: "Could not create account." });
    }
    return;
  }

  const user = { id, username: username.trim(), email: email.trim().toLowerCase() };
  const token = signToken(user);
  res.status(201).json({ token, user });
});

// POST /api/auth/login
authRouter.post("/login", async (req, res) => {
  const { username, password } = req.body as { username?: string; password?: string };

  if (!username || !password) {
    res.status(400).json({ error: "Username and password are required." });
    return;
  }

  const row = db
    .prepare("SELECT * FROM users WHERE username = ? OR email = ?")
    .get(username.trim(), username.trim().toLowerCase()) as
    | { id: string; username: string; email: string; password_hash: string }
    | undefined;

  if (!row) {
    res.status(401).json({ error: "Invalid username or password." });
    return;
  }

  const valid = await bcrypt.compare(password, row.password_hash);
  if (!valid) {
    res.status(401).json({ error: "Invalid username or password." });
    return;
  }

  const user = { id: row.id, username: row.username, email: row.email };
  const token = signToken(user);
  res.json({ token, user });
});

// GET /api/auth/me
authRouter.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// PUT /api/auth/username
authRouter.put("/username", requireAuth, (req, res) => {
  const { username } = req.body as { username?: string };
  if (!username || username.trim().length < 2 || username.trim().length > 32) {
    res.status(400).json({ error: "Username must be 2–32 characters." });
    return;
  }

  try {
    db.prepare("UPDATE users SET username = ? WHERE id = ?").run(username.trim(), req.user!.id);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("UNIQUE")) {
      res.status(409).json({ error: "Username is already taken." });
    } else {
      res.status(500).json({ error: "Could not update username." });
    }
    return;
  }

  const user = { ...req.user!, username: username.trim() };
  const token = signToken(user);
  res.json({ token, user });
});

// PUT /api/auth/password
authRouter.put("/password", requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = req.body as {
    currentPassword?: string;
    newPassword?: string;
  };

  if (!currentPassword || !newPassword) {
    res.status(400).json({ error: "Current and new passwords are required." });
    return;
  }

  if (newPassword.length < 6) {
    res.status(400).json({ error: "New password must be at least 6 characters." });
    return;
  }

  const row = db.prepare("SELECT password_hash FROM users WHERE id = ?").get(req.user!.id) as
    | { password_hash: string }
    | undefined;

  if (!row) {
    res.status(404).json({ error: "User not found." });
    return;
  }

  const valid = await bcrypt.compare(currentPassword, row.password_hash);
  if (!valid) {
    res.status(401).json({ error: "Current password is incorrect." });
    return;
  }

  const hash = await bcrypt.hash(newPassword, 12);
  db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(hash, req.user!.id);
  res.json({ ok: true });
});
