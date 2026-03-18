import cors from "cors";
import express from "express";
import { authRouter } from "./routes/auth.js";
import { chatRouter } from "./routes/chat.js";
import { foldersRouter } from "./routes/folders.js";
import { threadsRouter } from "./routes/threads.js";
import { titleRouter } from "./routes/title.js";

const app = express();

app.use(cors());
app.use(express.json({ limit: "4mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.use("/api/auth", authRouter);
app.use("/api/threads", threadsRouter);
app.use("/api/folders", foldersRouter);
app.use("/api/chat", chatRouter);
app.use("/api/title", titleRouter);

export default app;
