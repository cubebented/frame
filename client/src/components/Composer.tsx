import { ArrowUp, BrainCircuit, Check, Map, Plus, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

type ComposerProps = {
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
  isBusy?: boolean;
  planMode?: boolean;
  extendedThinking?: boolean;
  onTogglePlanMode?: () => void;
  onToggleExtendedThinking?: () => void;
};

export function Composer({
  value,
  placeholder,
  onChange,
  onSubmit,
  disabled = false,
  isBusy = false,
  planMode = true,
  extendedThinking = false,
  onTogglePlanMode,
  onToggleExtendedThinking,
}: ComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "0px";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 220)}px`;
  }, [value]);

  useEffect(() => {
    if (!menuOpen) return;
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [menuOpen]);

  return (
    <div className={`composer ${disabled ? "composer-disabled" : ""}`}>
      <div className="composer-input-row">
        <textarea
          ref={textareaRef}
          className="composer-input"
          value={value}
          rows={1}
          placeholder={placeholder}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              if (!disabled && value.trim()) onSubmit();
            }
          }}
        />
      </div>
      <div className="composer-footer">
        <div className="composer-left" ref={menuRef}>
          <button
            type="button"
            className={`composer-plus ${menuOpen ? "composer-plus-open" : ""}`}
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Toggle options menu"
          >
            {menuOpen ? <X size={16} strokeWidth={2.2} /> : <Plus size={18} strokeWidth={2.2} />}
          </button>

          {/* Active pills shown inline when menu closed */}
          {!menuOpen && planMode && (
            <button
              type="button"
              className="composer-pill"
              onClick={onTogglePlanMode}
              title="Plan Mode on — click to disable"
            >
              Plan
            </button>
          )}
          {!menuOpen && extendedThinking && (
            <button
              type="button"
              className="composer-pill"
              onClick={onToggleExtendedThinking}
              title="Extended Thinking on — click to disable"
            >
              Extended Thinking
            </button>
          )}

          {menuOpen && (
            <div className="composer-menu">
              <button
                type="button"
                className={`composer-menu-item ${planMode ? "composer-menu-item-active" : ""}`}
                onClick={() => onTogglePlanMode?.()}
              >
                <Map size={14} className="composer-menu-icon" />
                <span>Plan</span>
                <Check size={14} className="composer-menu-check" />
              </button>
              <button
                type="button"
                className={`composer-menu-item ${extendedThinking ? "composer-menu-item-active" : ""}`}
                onClick={() => onToggleExtendedThinking?.()}
              >
                <BrainCircuit size={14} className="composer-menu-icon" />
                <span>Extended Thinking</span>
                <Check size={14} className="composer-menu-check" />
              </button>
            </div>
          )}
        </div>

        <button
          className="composer-send"
          type="button"
          onClick={onSubmit}
          disabled={disabled || !value.trim()}
          aria-label="Send"
        >
          {isBusy ? <span className="composer-spinner" /> : <ArrowUp size={16} />}
        </button>
      </div>
    </div>
  );
}
