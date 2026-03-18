import { useState } from "react";
import { ChevronDown, ChevronRight, FileCode, Minus, Plus as PlusIcon } from "lucide-react";

export type DiffLine = {
  type: "add" | "remove" | "context";
  content: string;
  oldLineNo?: number;
  newLineNo?: number;
};

export type FileDiff = {
  filename: string;
  additions: number;
  deletions: number;
  lines: DiffLine[];
};

/** Parse a unified diff string into structured FileDiff objects */
export function parseDiff(diffStr: string): FileDiff[] {
  const files: FileDiff[] = [];
  const lines = diffStr.split("\n");
  let current: FileDiff | null = null;
  let oldLine = 0;
  let newLine = 0;

  for (const line of lines) {
    // Detect file header
    if (line.startsWith("--- a/") || line.startsWith("+++ b/")) {
      if (line.startsWith("+++ b/")) {
        const filename = line.slice(6);
        current = { filename, additions: 0, deletions: 0, lines: [] };
        files.push(current);
      }
      continue;
    }

    // Detect hunk header
    const hunkMatch = line.match(/^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
    if (hunkMatch) {
      oldLine = parseInt(hunkMatch[1], 10);
      newLine = parseInt(hunkMatch[2], 10);
      continue;
    }

    if (!current) continue;

    if (line.startsWith("+")) {
      current.lines.push({ type: "add", content: line.slice(1), newLineNo: newLine });
      current.additions++;
      newLine++;
    } else if (line.startsWith("-")) {
      current.lines.push({ type: "remove", content: line.slice(1), oldLineNo: oldLine });
      current.deletions++;
      oldLine++;
    } else if (line.startsWith(" ")) {
      current.lines.push({ type: "context", content: line.slice(1), oldLineNo: oldLine, newLineNo: newLine });
      oldLine++;
      newLine++;
    }
  }

  return files;
}

/** Detect if a message contains a diff and extract it */
export function extractDiff(content: string): string | null {
  // Look for unified diff format
  const diffMatch = content.match(/```diff\n([\s\S]*?)```/);
  if (diffMatch) return diffMatch[1];

  // Check if content itself looks like a diff
  if (content.includes("--- a/") && content.includes("+++ b/")) {
    return content;
  }

  return null;
}

type DiffViewProps = {
  diff: string;
};

export function DiffView({ diff }: DiffViewProps) {
  const files = parseDiff(diff);
  const [expandedFiles, setExpandedFiles] = useState<Set<string>>(
    new Set(files.map((f) => f.filename))
  );

  function toggleFile(filename: string) {
    setExpandedFiles((prev) => {
      const next = new Set(prev);
      if (next.has(filename)) next.delete(filename);
      else next.add(filename);
      return next;
    });
  }

  if (files.length === 0) return null;

  const totalAdds = files.reduce((s, f) => s + f.additions, 0);
  const totalDels = files.reduce((s, f) => s + f.deletions, 0);

  return (
    <div className="diff-view">
      <div className="diff-summary">
        <span className="diff-summary-files">{files.length} file{files.length > 1 ? "s" : ""} changed</span>
        <span className="diff-summary-adds">+{totalAdds}</span>
        <span className="diff-summary-dels">-{totalDels}</span>
      </div>
      {files.map((file) => {
        const isExpanded = expandedFiles.has(file.filename);
        return (
          <div key={file.filename} className="diff-file">
            <button
              type="button"
              className="diff-file-header"
              onClick={() => toggleFile(file.filename)}
            >
              {isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
              <FileCode size={13} className="diff-file-icon" />
              <span className="diff-file-name">{file.filename}</span>
              <span className="diff-file-stats">
                <span className="diff-stat-add">+{file.additions}</span>
                <span className="diff-stat-del">-{file.deletions}</span>
              </span>
            </button>
            {isExpanded && (
              <div className="diff-lines">
                {file.lines.map((line, i) => (
                  <div key={i} className={`diff-line diff-line-${line.type}`}>
                    <span className="diff-line-no diff-line-old">
                      {line.type !== "add" ? line.oldLineNo : ""}
                    </span>
                    <span className="diff-line-no diff-line-new">
                      {line.type !== "remove" ? line.newLineNo : ""}
                    </span>
                    <span className="diff-line-marker">
                      {line.type === "add" ? "+" : line.type === "remove" ? "-" : " "}
                    </span>
                    <span className="diff-line-content">{line.content || " "}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
