import { Check, ChevronDown, Copy, RefreshCw } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import remarkGfm from "remark-gfm";
import type { ChatMessage, ThinkBlock } from "../types";
import { PlanCard } from "./PlanCard";

type MessageBubbleProps = {
  message: ChatMessage;
  isStreaming?: boolean;
  isLastAssistant?: boolean;
  onPlanCancel?: () => void;
  onPlanAccept?: () => void;
  onRetry?: () => void;
};

function ThinkingBlock({
  thinking,
  thinkingLabel,
  isThinking,
}: {
  thinking: string;
  thinkingLabel?: string;
  isThinking: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);

  const showOpen = isThinking || isOpen;

  useEffect(() => {
    if (showOpen && contentRef.current) {
      setHeight(contentRef.current.scrollHeight);
    }
  }, [showOpen, thinking]);

  const label = isThinking
    ? "Thinking..."
    : thinkingLabel || "Thought about this";

  return (
    <div className="thinking-block">
      <button
        type="button"
        className={`thinking-toggle ${showOpen ? "thinking-toggle-open" : ""}`}
        onClick={() => setIsOpen((o) => !o)}
      >
        <ChevronDown size={14} className="thinking-chevron" />
        <span className="thinking-label">{label}</span>
      </button>
      <div
        className={`thinking-content-wrapper ${showOpen ? "thinking-open" : ""}`}
        style={{ maxHeight: showOpen ? height : 0 }}
      >
        <div ref={contentRef} className="thinking-content">
          {thinking.split(/\n\n+/).map((para, i, arr) => (
            <div key={i} className={`thinking-section ${i === arr.length - 1 ? "thinking-section-last" : ""}`}>
              <div className="thinking-node" />
              <p>{para}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Extract language from className like "hljs language-typescript" */
function extractLang(className?: string): string | null {
  if (!className) return null;
  const match = className.match(/language-(\w+)/);
  return match ? match[1] : null;
}

/** Map language key to a representative filename */
const LANG_FILENAMES: Record<string, string> = {
  js: "script.js", javascript: "script.js", jsx: "component.jsx",
  ts: "script.ts", typescript: "script.ts", tsx: "component.tsx",
  py: "script.py", python: "script.py",
  rb: "script.rb", ruby: "script.rb",
  rs: "main.rs", rust: "main.rs",
  go: "main.go", java: "Main.java", kotlin: "main.kt", swift: "main.swift",
  cpp: "main.cpp", c: "main.c", cs: "Program.cs", csharp: "Program.cs",
  html: "index.html", css: "styles.css", scss: "styles.scss", sass: "styles.sass",
  json: "data.json", yaml: "config.yaml", yml: "config.yml", toml: "config.toml",
  xml: "data.xml", sql: "query.sql", graphql: "schema.graphql",
  sh: "script.sh", bash: "script.sh", zsh: "script.zsh", fish: "script.fish",
  powershell: "script.ps1", ps1: "script.ps1",
  md: "readme.md", markdown: "readme.md",
  dockerfile: "Dockerfile", docker: "Dockerfile",
  lua: "script.lua", php: "index.php", r: "script.r", dart: "main.dart",
  elixir: "script.ex", erlang: "script.erl", haskell: "Main.hs",
  scala: "Main.scala", clojure: "core.clj", vim: ".vimrc",
  diff: "changes.diff", plaintext: "file.txt", text: "file.txt",
};

/** Recursively extract text from ReactNode tree */
function extractText(node: ReactNode): string {
  if (typeof node === "string") return node;
  if (typeof node === "number") return String(node);
  if (!node) return "";
  if (Array.isArray(node)) return node.map(extractText).join("");
  if (typeof node === "object" && "props" in node) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return extractText(((node as any).props as { children?: ReactNode }).children);
  }
  return "";
}

function CodeBlock({ children, className }: { children: ReactNode; className?: string }) {
  const [copied, setCopied] = useState(false);
  const lang = extractLang(className);
  const filename = lang ? (LANG_FILENAMES[lang] || `file.${lang}`) : "code";
  const codeRef = useRef<HTMLElement>(null);
  const [lineCount, setLineCount] = useState(1);

  // Count lines from rendered DOM text content
  useEffect(() => {
    if (codeRef.current) {
      const text = codeRef.current.textContent || "";
      const lines = text.split("\n");
      // Remove trailing empty line
      if (lines.length > 1 && lines[lines.length - 1] === "") lines.pop();
      setLineCount(lines.length);
    }
  }, [children]);

  // Get text for clipboard
  const textContent = extractText(children);

  async function handleCopy() {
    try {
      const copyText = codeRef.current?.textContent || textContent;
      await navigator.clipboard.writeText(copyText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch { /* */ }
  }

  return (
    <div className="code-block">
      <div className="code-block-header">
        <span className="code-block-lang">{filename}</span>
        <button className="code-block-copy" type="button" onClick={handleCopy}>
          {copied ? (
            <>
              <Check size={12} />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy size={12} />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <div className="code-block-body">
        <div className="code-block-lines" aria-hidden="true">
          {Array.from({ length: lineCount }, (_, i) => (
            <span key={i}>{i + 1}</span>
          ))}
        </div>
        <code ref={codeRef} className={className}>{children}</code>
      </div>
    </div>
  );
}

export function MessageBubble({ message, isStreaming = false, isLastAssistant = false, onPlanCancel, onPlanAccept, onRetry }: MessageBubbleProps) {
  const [copied, setCopied] = useState(false);
  const isAssistant = message.role === "assistant";

  const wasStreaming = useRef(isStreaming);
  const [reveal, setReveal] = useState(!isAssistant || !isStreaming);

  useEffect(() => {
    if (wasStreaming.current && !isStreaming) {
      setReveal(true);
    }
    wasStreaming.current = isStreaming;
  }, [isStreaming]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  const completedBlocks: ThinkBlock[] = message.thinkingBlocks ?? [];
  const hasStreamingThink = isAssistant && !!message.thinking;
  const isActivelyThinking = isStreaming && hasStreamingThink && !message.content;
  const hasAnyThinking = completedBlocks.length > 0 || hasStreamingThink;

  const assistantClass = isAssistant
    ? `message-assistant ${reveal ? "message-assistant-reveal" : "message-assistant-streaming"}`
    : "";

  return (
    <div className={`message ${isAssistant ? assistantClass : "message-user"}`}>
      {completedBlocks.map((block, i) => (
        <ThinkingBlock
          key={`think-${i}`}
          thinking={block.content}
          thinkingLabel={block.label}
          isThinking={false}
        />
      ))}
      {hasStreamingThink && (
        <ThinkingBlock
          thinking={message.thinking!}
          thinkingLabel={message.thinkingLabel}
          isThinking={isActivelyThinking}
        />
      )}
      {isAssistant && message.plan && (
        <PlanCard plan={message.plan} onCancel={onPlanCancel} onAccept={onPlanAccept} />
      )}
      {(!isAssistant || message.content) && (
        <div className={`message-body markdown-body ${isStreaming ? "streaming-markdown" : ""}`}>
          {isAssistant ? (
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              rehypePlugins={[rehypeHighlight]}
              components={{
                pre({ children }) {
                  return <>{children}</>;
                },
                code({ children, className, ...rest }) {
                  const isInline = !className && typeof children === "string" && !children.includes("\n");
                  if (isInline) {
                    return <code className={className} {...rest}>{children}</code>;
                  }
                  return <CodeBlock className={className}>{children}</CodeBlock>;
                },
              }}
            >
              {message.content}
            </ReactMarkdown>
          ) : (
            <p style={{ whiteSpace: "pre-wrap" }}>{message.content}</p>
          )}
        </div>
      )}
      {isAssistant && !isStreaming && message.content && (
        <div className="message-actions">
          <button className="message-action-btn" type="button" onClick={handleCopy} aria-label="Copy">
            {copied ? <Check size={14} /> : <Copy size={14} />}
          </button>
          {isLastAssistant && onRetry && (
            <button className="message-action-btn" type="button" onClick={onRetry} aria-label="Regenerate">
              <RefreshCw size={14} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
