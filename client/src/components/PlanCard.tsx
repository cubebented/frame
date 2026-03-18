import { Check, ChevronDown, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Plan } from "../types";

type PlanCardProps = {
  plan: Plan;
  onCancel?: () => void;
  onAccept?: () => void;
};

export function PlanCard({ plan, onCancel, onAccept }: PlanCardProps) {
  const [showConfirm, setShowConfirm] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [height, setHeight] = useState(0);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (bodyRef.current) {
      setHeight(bodyRef.current.scrollHeight);
    }
  }, [plan.body, expanded]);

  return (
    <div className="plan-card">
      <div
        className="plan-header"
        role="button"
        tabIndex={0}
        onClick={() => setExpanded((e) => !e)}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setExpanded((v) => !v); }}
      >
        <ChevronDown
          size={14}
          className={`plan-chevron ${expanded ? "plan-chevron-open" : ""}`}
        />
        <span className="plan-title">{plan.title}</span>
        <div className="plan-actions" onClick={(e) => e.stopPropagation()}>
          {onCancel && (
            <button
              type="button"
              className="plan-action-btn plan-action-cancel"
              onClick={() => setShowConfirm(true)}
              aria-label="Cancel plan"
              title="Cancel plan"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {showConfirm && (
        <div className="plan-confirm-overlay">
          <p className="plan-confirm-text">Are you sure you want to cancel this plan?</p>
          <div className="plan-confirm-buttons">
            <button
              type="button"
              className="plan-confirm-btn plan-confirm-no"
              onClick={() => setShowConfirm(false)}
            >
              No, keep it
            </button>
            <button
              type="button"
              className="plan-confirm-btn plan-confirm-yes"
              onClick={() => {
                setShowConfirm(false);
                onCancel?.();
              }}
            >
              Yes, cancel
            </button>
          </div>
        </div>
      )}

      {!showConfirm && (
        <div
          className="plan-body-wrapper"
          style={{ maxHeight: expanded ? height + 60 : 0 }}
        >
          <div ref={bodyRef} className="plan-body markdown-body">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {plan.body}
            </ReactMarkdown>
          </div>
          {onAccept && (
            <button
              type="button"
              className="plan-accept-btn"
              onClick={onAccept}
            >
              <Check size={14} />
              <span>Accept Plan</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
