import { useEffect, useMemo, useRef, useState } from "react";
import { streamChat } from "./api/chatApi";
import { generateTitle } from "./api/titleApi";
import { createThread, deleteThread, fetchThreads, updateThread } from "./api/threadsApi";
import { createFolder, deleteFolder, fetchFolders, updateFolder } from "./api/foldersApi";
import { AccountSettings } from "./components/AccountSettings";
import { AuthScreen } from "./components/AuthScreen";
import { ConversationView } from "./components/ConversationView";
import { HomeScreen } from "./components/HomeScreen";
import { Sidebar } from "./components/Sidebar";
import { useAuth } from "./contexts/AuthContext";
import type { ChatMessage, ChatThread, ClarifyingQuestion, ConversationFolder, Plan, QuestionsBlock, ThinkBlock } from "./types";
import { createId } from "./utils/chat";

function createEmptyThread(): ChatThread {
  const now = new Date().toISOString();
  return {
    id: createId("chat"),
    title: "New Conversation.",
    createdAt: now,
    updatedAt: now,
    mode: "chat",
    messages: [],
  };
}

function sortChats(threads: ChatThread[]) {
  return [...threads].sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt));
}

export default function App() {
  const { state, signOut } = useAuth();

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [sidebarWidth, setSidebarWidth] = useState(260);
  const [sidebarAnimating, setSidebarAnimating] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [streamStatus, setStreamStatus] = useState<string | null>(null);
  const [streamTiming, setStreamTiming] = useState<string | null>(null);
  const [planMode, setPlanMode] = useState(true);
  const [extendedThinking, setExtendedThinking] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);
  const streamContentRef = useRef("");
  const streamRawRef = useRef("");
  const streamStartRef = useRef<number>(0);

  // Track which thread IDs exist on the server
  const serverThreadIds = useRef<Set<string>>(new Set());

  // Question system state
  const [activeQuestions, setActiveQuestions] = useState<ClarifyingQuestion[] | null>(null);
  const [questionSelections, setQuestionSelections] = useState<Record<string, string>>({});

  // Folders state
  const [folders, setFolders] = useState<ConversationFolder[]>([]);

  // Search state
  const [searchQuery, setSearchQuery] = useState("");

  const activeChat = threads.find((thread) => thread.id === activeChatId) ?? null;
  const showHome = !activeChat || activeChat.messages.length === 0;

  // Load data from server when authenticated
  useEffect(() => {
    if (state.status !== "authenticated") return;
    setDataLoading(true);
    Promise.all([fetchThreads(), fetchFolders()])
      .then(([loadedThreads, loadedFolders]) => {
        const sorted = sortChats(loadedThreads);
        setThreads(sorted);
        setFolders(loadedFolders);
        serverThreadIds.current = new Set(loadedThreads.map((t) => t.id));
        setActiveChatId(sorted[0]?.id ?? null);
      })
      .catch(console.error)
      .finally(() => setDataLoading(false));
  }, [state.status]);

  // Save thread to server after streaming ends
  const prevIsStreamingRef = useRef(false);
  useEffect(() => {
    if (prevIsStreamingRef.current && !isStreaming && activeChat && activeChat.messages.length > 0) {
      if (serverThreadIds.current.has(activeChat.id)) {
        updateThread(activeChat.id, activeChat).catch(console.error);
      } else {
        createThread(activeChat)
          .then(() => serverThreadIds.current.add(activeChat.id))
          .catch(console.error);
      }
    }
    prevIsStreamingRef.current = isStreaming;
  }, [isStreaming]);

  // Populate activeQuestions when streaming finishes
  useEffect(() => {
    if (!isStreaming && activeChat) {
      const lastMsg = activeChat.messages[activeChat.messages.length - 1];
      if (lastMsg?.role === "assistant" && lastMsg.questionsBlock && !activeQuestions) {
        setActiveQuestions(lastMsg.questionsBlock.questions);
        setQuestionSelections({});
      }
    }
  }, [isStreaming, activeChat]);

  // Keyboard shortcuts
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const isMod = e.ctrlKey || e.metaKey;
      if (isMod && e.key === "k") {
        e.preventDefault();
        setSearchQuery("");
        const searchInput = document.querySelector(".sidebar-search-input") as HTMLInputElement;
        if (searchInput) searchInput.focus();
      }
      if (isMod && e.key === "n") {
        e.preventDefault();
        handleNewChat();
      }
      if (isMod && e.shiftKey && e.key === "S") {
        e.preventDefault();
        setSidebarAnimating(true);
        setIsSidebarOpen((c) => !c);
        setTimeout(() => setSidebarAnimating(false), 270);
      }
      if (isMod && e.shiftKey && e.key === "Backspace") {
        e.preventDefault();
        if (activeChatId) handleDeleteChat(activeChatId);
      }
      if (e.key === "/" && !["INPUT", "TEXTAREA"].includes((e.target as HTMLElement).tagName)) {
        e.preventDefault();
        const composer = document.querySelector(".composer-input") as HTMLTextAreaElement;
        if (composer) composer.focus();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeChatId]);

  function upsertThread(nextThread: ChatThread) {
    setThreads((current) => {
      const existing = current.find((thread) => thread.id === nextThread.id);
      if (!existing) return sortChats([nextThread, ...current]);
      return sortChats(current.map((thread) => (thread.id === nextThread.id ? nextThread : thread)));
    });
  }

  function handleNewChat() {
    const existingEmpty = threads.find((t) => t.messages.length === 0);
    if (existingEmpty) {
      setActiveChatId(existingEmpty.id);
    } else {
      const nextThread = createEmptyThread();
      setActiveChatId(nextThread.id);
      upsertThread(nextThread);
    }
    setDraft("");
    setError(null);
    setActiveQuestions(null);
    setQuestionSelections({});
  }

  function handleSelectChat(chatId: string) {
    const selected = threads.find((thread) => thread.id === chatId);
    if (!selected) return;
    setActiveChatId(chatId);
    setDraft("");
    setError(null);
    setActiveQuestions(null);
    setQuestionSelections({});
  }

  function handleDeleteChat(chatId: string) {
    setThreads((current) => {
      const next = current.filter((t) => t.id !== chatId);
      if (chatId === activeChatId) setActiveChatId(next[0]?.id ?? null);
      return next;
    });
    if (serverThreadIds.current.has(chatId)) {
      deleteThread(chatId).catch(console.error);
      serverThreadIds.current.delete(chatId);
    }
  }

  function handleRenameChat(chatId: string, newTitle: string) {
    setThreads((current) =>
      current.map((t) => (t.id === chatId ? { ...t, title: newTitle } : t)),
    );
    if (serverThreadIds.current.has(chatId)) {
      updateThread(chatId, { title: newTitle }).catch(console.error);
    }
  }

  function handleCreateFolder(name: string) {
    const folder: ConversationFolder = {
      id: createId("folder"),
      name,
      createdAt: new Date().toISOString(),
    };
    setFolders((prev) => [...prev, folder]);
    createFolder(folder).catch(console.error);
  }

  function handleDeleteFolder(folderId: string) {
    setFolders((prev) => prev.filter((f) => f.id !== folderId));
    setThreads((current) =>
      current.map((t) => (t.folderId === folderId ? { ...t, folderId: undefined } : t)),
    );
    deleteFolder(folderId).catch(console.error);
  }

  function handleRenameFolder(folderId: string, newName: string) {
    setFolders((prev) =>
      prev.map((f) => (f.id === folderId ? { ...f, name: newName } : f)),
    );
    updateFolder(folderId, newName).catch(console.error);
  }

  function handleMoveToFolder(chatId: string, folderId: string | undefined) {
    setThreads((current) =>
      current.map((t) => (t.id === chatId ? { ...t, folderId } : t)),
    );
    if (serverThreadIds.current.has(chatId)) {
      updateThread(chatId, { folderId }).catch(console.error);
    }
  }

  function handleRetry() {
    if (!activeChat || isBusy) return;
    const msgs = activeChat.messages;
    let lastUserIdx = -1;
    for (let i = msgs.length - 1; i >= 0; i--) {
      if (msgs[i].role === "user") { lastUserIdx = i; break; }
    }
    if (lastUserIdx === -1) return;
    const userMsg = msgs[lastUserIdx];
    const updatedThread: ChatThread = {
      ...activeChat,
      messages: msgs.slice(0, lastUserIdx),
      updatedAt: new Date().toISOString(),
    };
    upsertThread(updatedThread);
    setTimeout(() => handleSubmit(userMsg.content), 50);
  }

  function handleQuestionSelect(questionId: string, value: string) {
    setQuestionSelections((prev) => ({ ...prev, [questionId]: value }));
  }

  function handleQuestionsSubmit() {
    if (!activeQuestions) return;
    const LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H"];
    const lines = activeQuestions.map((q, i) => {
      const qType = q.type || "choice";
      if (qType === "choice") {
        const selected = questionSelections[q.id] || q.options[0]?.text || "";
        const optIndex = q.options.findIndex((o) => o.text === selected);
        const letter = optIndex >= 0 ? LETTERS[optIndex] : selected;
        return `${i + 1}. ${letter}`;
      }
      const fallback = qType === "slider" || qType === "number" ? String(q.defaultValue ?? q.min ?? "") : "";
      const answer = questionSelections[q.id] || fallback;
      const unit = q.unit ? ` ${q.unit}` : "";
      return `${i + 1}. ${answer}${unit}`;
    });
    setActiveQuestions(null);
    setQuestionSelections({});
    handleSubmit(lines.join("\n"));
  }

  async function handleSubmit(contentOverride?: string) {
    const trimmed = (contentOverride ?? draft).trim();
    if (!trimmed || isBusy) return;

    setError(null);
    setIsBusy(true);
    setActiveQuestions(null);
    setQuestionSelections({});

    const targetThread = activeChat ?? createEmptyThread();
    const isFirstMessage = targetThread.messages.length === 0;
    const now = new Date().toISOString();

    const userMessage: ChatMessage = { id: createId("message"), role: "user", content: trimmed, createdAt: now };
    const assistantMessageId = createId("message");
    const assistantMessage: ChatMessage = { id: assistantMessageId, role: "assistant", content: "", createdAt: now };

    const threadWithUser: ChatThread = { ...targetThread, updatedAt: now, mode: "chat", messages: [...targetThread.messages, userMessage] };
    const threadWithAssistant: ChatThread = { ...threadWithUser, messages: [...threadWithUser.messages, assistantMessage] };

    setActiveChatId(threadWithAssistant.id);
    upsertThread(threadWithAssistant);
    if (!contentOverride) setDraft("");
    setIsStreaming(true);
    setStreamStatus("Thinking");
    setStreamTiming(null);
    streamContentRef.current = "";
    streamRawRef.current = "";
    streamStartRef.current = Date.now();

    try {
      await streamChat(
        {
          mode: "chat",
          customization: { detail: "balanced", style: "clean" },
          planMode,
          extendedThinking,
          messages: threadWithUser.messages.map((m) => ({ role: m.role, content: m.rawContent || m.content })),
        },
        (token) => {
          streamRawRef.current += token;
          const raw = streamRawRef.current;

          const thinkingBlocks: ThinkBlock[] = [];
          let thinkingLabel = "";
          let thinking = "";

          const blockRe = /<think-label>([\s\S]*?)<\/think-label>\s*<think>([\s\S]*?)<\/think>/g;
          let blockMatch;
          while ((blockMatch = blockRe.exec(raw)) !== null) {
            thinkingBlocks.push({ label: blockMatch[1].trim(), content: blockMatch[2].trim() });
          }

          let remaining = raw.replace(blockRe, "");
          const labelOpen = remaining.indexOf("<think-label>");
          if (labelOpen !== -1) {
            const labelClose = remaining.indexOf("</think-label>");
            if (labelClose === -1) {
              thinkingLabel = remaining.slice(labelOpen + 13).trim();
              remaining = remaining.slice(0, labelOpen);
            } else {
              thinkingLabel = remaining.slice(labelOpen + 13, labelClose).trim();
              const afterLabel = remaining.slice(labelClose + 14);
              const thinkOpen = afterLabel.indexOf("<think>");
              if (thinkOpen !== -1) {
                const thinkClose = afterLabel.indexOf("</think>");
                if (thinkClose === -1) {
                  thinking = afterLabel.slice(thinkOpen + 7).trim();
                  remaining = remaining.slice(0, labelOpen);
                } else {
                  thinkingBlocks.push({ label: thinkingLabel, content: afterLabel.slice(thinkOpen + 7, thinkClose).trim() });
                  thinkingLabel = "";
                  remaining = remaining.slice(0, labelOpen) + afterLabel.slice(thinkClose + 8);
                }
              } else {
                remaining = remaining.slice(0, labelOpen) + afterLabel;
              }
            }
          }

          let content = remaining.trim();
          let plan: Plan | undefined;
          let visibleContent = content;

          const planOpen = content.indexOf("<plan>");
          const planClose = content.indexOf("</plan>");
          if (planOpen !== -1 && planClose !== -1) {
            const planRaw = content.slice(planOpen + 6, planClose);
            const beforePlan = content.slice(0, planOpen).trim();
            const afterPlan = content.slice(planClose + 7).trim();
            visibleContent = [beforePlan, afterPlan].filter(Boolean).join("\n\n");
            const titleMatch = planRaw.match(/<plan-title>([\s\S]*?)<\/plan-title>/);
            const bodyMatch = planRaw.match(/<plan-body>([\s\S]*?)<\/plan-body>/);
            const planBody = bodyMatch?.[1]?.trim() || "";
            if (planBody) plan = { title: titleMatch?.[1]?.trim() || "Plan", body: planBody };
          } else if (planOpen !== -1 && planClose === -1) {
            visibleContent = content.slice(0, planOpen).trim();
          }

          let questionsBlock: QuestionsBlock | undefined;
          const qOpen = visibleContent.indexOf("<questions>");
          const qClose = visibleContent.indexOf("</questions>");
          if (qOpen !== -1 && qClose !== -1) {
            const qRaw = visibleContent.slice(qOpen + 11, qClose);
            const beforeQ = visibleContent.slice(0, qOpen).trim();
            const afterQ = visibleContent.slice(qClose + 12).trim();
            visibleContent = [beforeQ, afterQ].filter(Boolean).join("\n\n");
            try {
              const parsed = JSON.parse(qRaw.trim()) as ClarifyingQuestion[];
              for (const q of parsed) {
                if (!q.type || q.type === "choice") {
                  while (q.options.length < 3) q.options.push({ text: `Option ${q.options.length + 1}` });
                  if (q.options.length > 3) q.options = q.options.slice(0, 3);
                }
              }
              questionsBlock = { questions: parsed };
            } catch { /* JSON still forming */ }
          } else if (qOpen !== -1 && qClose === -1) {
            visibleContent = visibleContent.slice(0, qOpen).trim();
          }

          visibleContent = visibleContent.replace(/<\/?(?:plan|plan-title|plan-body|questions|think|think-label)[^>]*>/g, "").trim();
          visibleContent = visibleContent.replace(/<\/?[a-z-]*$/i, "").trim();
          streamContentRef.current = visibleContent;

          if (raw.includes("<questions>") && !raw.includes("</questions>")) setStreamStatus("Creating Questions");
          else if (raw.includes("</questions>") && !raw.includes("<plan>")) setStreamStatus("Asking Questions");
          else if (raw.includes("<plan>") && !raw.includes("</plan>")) setStreamStatus("Creating Plan");
          else if (raw.includes("</plan>")) setStreamStatus("Writing Response");
          else if (raw.includes("<think>") && !raw.includes("</think>")) setStreamStatus("Thinking");
          else if (visibleContent) setStreamStatus("Writing Response");

          setThreads((current) =>
            current.map((thread) => {
              if (thread.id !== threadWithAssistant.id) return thread;
              return {
                ...thread,
                updatedAt: new Date().toISOString(),
                messages: thread.messages.map((msg) =>
                  msg.id === assistantMessageId
                    ? { ...msg, content: visibleContent, rawContent: raw, thinkingBlocks, thinking, thinkingLabel, plan, questionsBlock }
                    : msg,
                ),
              };
            }),
          );
        },
      );

      const elapsed = ((Date.now() - streamStartRef.current) / 1000).toFixed(1);
      if (streamRawRef.current.includes("</plan>")) setStreamTiming(`Created Plan in ${elapsed}s`);
      else if (streamRawRef.current.includes("</questions>")) setStreamTiming(`Created Questions in ${elapsed}s`);
      else setStreamTiming(null);
      setStreamStatus(null);

      if (isFirstMessage) {
        generateTitle(trimmed, streamContentRef.current).then((aiTitle) => {
          if (!aiTitle) return;
          setThreads((current) =>
            current.map((thread) =>
              thread.id === threadWithAssistant.id ? { ...thread, title: aiTitle } : thread,
            ),
          );
        });
      }
    } catch (submissionError) {
      const message = submissionError instanceof Error ? submissionError.message : "Frame could not complete that request.";
      setError(message);
      if (!streamContentRef.current) {
        setThreads((current) =>
          current.map((thread) => {
            if (thread.id !== threadWithAssistant.id) return thread;
            return { ...thread, messages: thread.messages.filter((m) => m.id !== assistantMessageId) };
          }),
        );
      }
    } finally {
      setIsBusy(false);
      setIsStreaming(false);
    }
  }

  // Auth / loading gates (must come after all hooks)
  if (state.status === "loading" || (state.status === "authenticated" && dataLoading)) {
    return (
      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        height: "100vh",
        background: "var(--bg-app)",
        color: "var(--text-secondary)",
        fontSize: 14,
        fontFamily: "var(--font-sans)",
      }}>
        Loading...
      </div>
    );
  }

  if (state.status === "unauthenticated") {
    return (
      <div className="auth-transition auth-transition-in">
        <AuthScreen />
      </div>
    );
  }

  const user = state.status === "authenticated" ? state.user : undefined;

  return (
    <div
      className="app-shell"
      style={{
        gridTemplateColumns: isSidebarOpen ? `${sidebarWidth}px 1fr` : "50px 1fr",
        transition: sidebarAnimating ? "grid-template-columns 260ms cubic-bezier(0.2, 0.7, 0.2, 1)" : "none",
      }}
    >
      <Sidebar
        isOpen={isSidebarOpen}
        isAnimating={sidebarAnimating}
        width={sidebarWidth}
        onWidthChange={setSidebarWidth}
        chats={sortChats(threads)}
        activeChatId={activeChatId}
        onToggle={() => {
          setSidebarAnimating(true);
          setIsSidebarOpen((c) => !c);
          setTimeout(() => setSidebarAnimating(false), 270);
        }}
        onSelectChat={handleSelectChat}
        onNewChat={handleNewChat}
        onDeleteChat={handleDeleteChat}
        onRenameChat={handleRenameChat}
        folders={folders}
        onCreateFolder={handleCreateFolder}
        onDeleteFolder={handleDeleteFolder}
        onRenameFolder={handleRenameFolder}
        onMoveToFolder={handleMoveToFolder}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        user={user}
        onSignOut={signOut}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="main-panel">
        {!showHome && activeChat && (
          <div className="panel-header">
            <span className="panel-title">{activeChat.title}</span>
            <div className="panel-header-shortcuts">
              <kbd>Ctrl+N</kbd> New
              <kbd>Ctrl+K</kbd> Search
              <kbd>/</kbd> Focus
            </div>
          </div>
        )}
        <div className="workspace-frame">
          {showHome ? (
            <HomeScreen
              key={activeChatId}
              draft={draft}
              isBusy={isBusy}
              planMode={planMode}
              extendedThinking={extendedThinking}
              onDraftChange={setDraft}
              onSubmit={handleSubmit}
              onTogglePlanMode={() => setPlanMode((v) => !v)}
              onToggleExtendedThinking={() => setExtendedThinking((v) => !v)}
            />
          ) : (
            <ConversationView
              chat={activeChat!}
              draft={draft}
              isBusy={isBusy}
              isStreaming={isStreaming}
              error={error}
              streamStatus={streamStatus}
              streamTiming={streamTiming}
              onDraftChange={setDraft}
              onSubmit={handleSubmit}
              activeQuestions={activeQuestions}
              questionSelections={questionSelections}
              onQuestionSelect={handleQuestionSelect}
              onQuestionsSubmit={handleQuestionsSubmit}
              planMode={planMode}
              extendedThinking={extendedThinking}
              onTogglePlanMode={() => setPlanMode((v) => !v)}
              onToggleExtendedThinking={() => setExtendedThinking((v) => !v)}
              onRetry={handleRetry}
            />
          )}
        </div>
      </main>

      {settingsOpen && user && (
        <AccountSettings
          user={user}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}
