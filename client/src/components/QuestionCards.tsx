import { ArrowLeft, ArrowRight, Check, Pencil, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { ClarifyingQuestion } from "../types";

type QuestionCardsProps = {
  questions: ClarifyingQuestion[];
  selections: Record<string, string>;
  onSelect: (questionId: string, value: string) => void;
  onSubmit: () => void;
  onCancel?: () => void;
};

const LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H"];

export function QuestionCards({ questions, selections, onSelect, onSubmit, onCancel }: QuestionCardsProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [customInput, setCustomInput] = useState("");
  const [showCustom, setShowCustom] = useState(false);
  const [animating, setAnimating] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [sliderValue, setSliderValue] = useState(0);
  const [editingSlider, setEditingSlider] = useState(false);
  const [sliderTextValue, setSliderTextValue] = useState("");
  const [numberValue, setNumberValue] = useState("");
  const [textValue, setTextValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const sliderInputRef = useRef<HTMLInputElement>(null);

  const current = questions[currentIndex];
  const isLast = currentIndex === questions.length - 1;
  const qType = current?.type || "choice";

  // Reset inputs when question changes
  useEffect(() => {
    setCustomInput("");
    setShowCustom(false);
    setAnimating(false);
    setEditingSlider(false);
    if (current) {
      const existing = selections[current.id];
      if (qType === "slider") {
        const val = existing ? Number(existing) : Number(current.defaultValue ?? current.min ?? 0);
        setSliderValue(val);
        setSliderTextValue(String(val));
      } else if (qType === "number") {
        setNumberValue(existing ?? String(current.defaultValue ?? ""));
      } else if (qType === "text") {
        setTextValue(existing ?? String(current.defaultValue ?? ""));
      }
    }
  }, [currentIndex]);

  function advance(questionId: string, value: string) {
    onSelect(questionId, value);
    if (isLast) {
      setTimeout(() => onSubmit(), 320);
    } else {
      setAnimating(true);
      setTimeout(() => {
        setCurrentIndex((i) => i + 1);
      }, 280);
    }
  }

  function handleOptionClick(questionId: string, value: string) {
    if (animating || cancelling) return;
    advance(questionId, value);
  }

  function handleCustomSubmit() {
    const val = customInput.trim();
    if (!val || animating || cancelling) return;
    advance(current.id, val);
  }

  function handleInputSubmit() {
    if (animating || cancelling) return;
    if (qType === "slider") {
      advance(current.id, String(sliderValue));
    } else if (qType === "number") {
      const val = numberValue.trim();
      if (!val) return;
      advance(current.id, val);
    } else if (qType === "text") {
      const val = textValue.trim();
      if (!val) return;
      advance(current.id, val);
    }
  }

  function handleSliderTextCommit() {
    const num = Number(sliderTextValue);
    const min = current.min ?? 0;
    const max = current.max ?? 100;
    if (!Number.isNaN(num)) {
      const clamped = Math.min(max, Math.max(min, num));
      setSliderValue(clamped);
      setSliderTextValue(String(clamped));
    } else {
      setSliderTextValue(String(sliderValue));
    }
    setEditingSlider(false);
  }

  function handleCancel() {
    setShowConfirm(false);
    setCancelling(true);
    setTimeout(() => {
      onCancel?.();
    }, 300);
  }

  if (!current) return null;

  return (
    <div className={`question-cards ${cancelling ? "question-cards-cancel" : ""}`}>
      {/* Counter badge */}
      {questions.length > 1 && (
        <div className="question-counter">
          <span className="question-counter-current">{currentIndex + 1}</span>
          <span className="question-counter-sep">/</span>
          <span className="question-counter-total">{questions.length}</span>
        </div>
      )}

      <div className={`question-card ${animating ? "question-card-exit" : ""}`} key={current.id}>
        <div className="question-card-header">
          <p className="question-text">{current.question}</p>
          <div className="question-card-actions">
            {(qType === "slider" || qType === "number") && (
              <button
                type="button"
                className={`plan-action-btn ${showCustom ? "plan-action-btn-active" : ""}`}
                onClick={() => {
                  setShowCustom((v) => !v);
                  if (!showCustom) {
                    setCustomInput("");
                    setTimeout(() => inputRef.current?.focus(), 50);
                  }
                }}
                aria-label="Type your own answer"
                title="Type your own answer"
              >
                <Pencil size={13} />
              </button>
            )}
            {currentIndex > 0 && (
              <button
                type="button"
                className="plan-action-btn"
                onClick={() => {
                  if (animating) return;
                  setAnimating(true);
                  setTimeout(() => {
                    setCurrentIndex((i) => i - 1);
                  }, 280);
                }}
                aria-label="Go back"
                title="Previous question"
              >
                <ArrowLeft size={14} />
              </button>
            )}
            {onCancel && (
              <button
                type="button"
                className="plan-action-btn plan-action-cancel"
                onClick={() => setShowConfirm(true)}
                aria-label="Cancel"
                title="Cancel questions"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {showConfirm && (
          <div className="plan-confirm-overlay question-confirm-animate">
            <p className="plan-confirm-text">Are you sure you want to cancel?</p>
            <div className="plan-confirm-buttons">
              <button
                type="button"
                className="plan-confirm-btn plan-confirm-no"
                onClick={() => setShowConfirm(false)}
              >
                No, keep going
              </button>
              <button
                type="button"
                className="plan-confirm-btn plan-confirm-yes"
                onClick={handleCancel}
              >
                Yes, cancel
              </button>
            </div>
          </div>
        )}

        {!showConfirm && (
          <div className="question-options">
            {/* ── Choice type ── */}
            {qType === "choice" && (
              <>
                {current.options.map((opt, i) => {
                  const isSelected = selections[current.id] === opt.text;
                  const letter = LETTERS[i] || String(i + 1);
                  return (
                    <button
                      key={i}
                      type="button"
                      className={`question-option ${isSelected ? "question-option-selected" : ""}`}
                      onClick={() => handleOptionClick(current.id, opt.text)}
                      style={{ animationDelay: `${i * 40}ms` }}
                    >
                      <span className={`question-letter ${isSelected ? "question-letter-selected" : ""}`}>
                        {letter}
                      </span>
                      <span className="question-option-text">{opt.text}</span>
                      {opt.recommended && (
                        <span className="question-recommended">Recommended</span>
                      )}
                      {isSelected && <Check size={14} className="question-check" />}
                    </button>
                  );
                })}

                {!showCustom ? (
                  <button
                    type="button"
                    className="question-option question-option-custom-toggle"
                    onClick={() => {
                      setShowCustom(true);
                      setTimeout(() => inputRef.current?.focus(), 50);
                    }}
                    style={{ animationDelay: `${current.options.length * 40}ms` }}
                  >
                    <span className="question-letter question-letter-custom">✦</span>
                    <span className="question-option-text">Something else...</span>
                  </button>
                ) : (
                  <div className="question-custom-row">
                    <input
                      ref={inputRef}
                      type="text"
                      className="question-custom-input"
                      placeholder="Type your answer..."
                      value={customInput}
                      onChange={(e) => setCustomInput(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleCustomSubmit()}
                    />
                    <button
                      type="button"
                      className="question-custom-submit"
                      onClick={handleCustomSubmit}
                      disabled={!customInput.trim()}
                    >
                      <ArrowRight size={14} />
                    </button>
                  </div>
                )}
              </>
            )}

            {/* ── Slider type ── */}
            {qType === "slider" && !showCustom && (
              <div className="question-slider-wrap">
                <div className="question-slider-row">
                  <span className="question-slider-bound">{current.min ?? 0}</span>
                  <input
                    type="range"
                    className="question-slider"
                    min={current.min ?? 0}
                    max={current.max ?? 100}
                    step={current.step ?? 1}
                    value={sliderValue}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setSliderValue(v);
                      setSliderTextValue(String(v));
                    }}
                  />
                  <span className="question-slider-bound">{current.max ?? 100}</span>
                </div>
                <div className="question-slider-info">
                  {editingSlider ? (
                    <input
                      ref={sliderInputRef}
                      type="text"
                      className="question-slider-edit"
                      value={sliderTextValue}
                      onChange={(e) => setSliderTextValue(e.target.value)}
                      onBlur={handleSliderTextCommit}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleSliderTextCommit();
                        if (e.key === "Escape") {
                          setSliderTextValue(String(sliderValue));
                          setEditingSlider(false);
                        }
                      }}
                    />
                  ) : (
                    <button
                      type="button"
                      className="question-slider-value"
                      onClick={() => {
                        setEditingSlider(true);
                        setSliderTextValue(String(sliderValue));
                        setTimeout(() => {
                          sliderInputRef.current?.focus();
                          sliderInputRef.current?.select();
                        }, 30);
                      }}
                      title="Click to type a value"
                    >
                      {sliderValue}
                    </button>
                  )}
                  {current.unit && <span className="question-unit">{current.unit}</span>}
                </div>
                <button
                  type="button"
                  className="question-input-submit"
                  onClick={handleInputSubmit}
                >
                  <span>Confirm</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            )}

            {/* ── Number type ── */}
            {qType === "number" && !showCustom && (
              <div className="question-number-wrap">
                <div className="question-number-row">
                  <input
                    type="number"
                    className="question-number-input"
                    min={current.min}
                    max={current.max}
                    step={current.step ?? 1}
                    value={numberValue}
                    placeholder={current.placeholder ?? "Enter a number..."}
                    onChange={(e) => setNumberValue(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleInputSubmit()}
                    autoFocus
                  />
                  {current.unit && <span className="question-unit">{current.unit}</span>}
                </div>
                {(current.min != null || current.max != null) && (
                  <p className="question-input-hint">
                    {current.min != null && current.max != null
                      ? `Between ${current.min} and ${current.max}`
                      : current.min != null
                        ? `At least ${current.min}`
                        : `Up to ${current.max}`}
                  </p>
                )}
                <button
                  type="button"
                  className="question-input-submit"
                  onClick={handleInputSubmit}
                  disabled={!numberValue.trim()}
                >
                  <span>Confirm</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            )}

            {/* ── Custom override for slider/number ── */}
            {(qType === "slider" || qType === "number") && showCustom && (
              <div className="question-text-wrap">
                <input
                  ref={inputRef}
                  type="text"
                  className="question-text-input"
                  placeholder="Type your own answer..."
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleCustomSubmit()}
                />
                <button
                  type="button"
                  className="question-input-submit"
                  onClick={handleCustomSubmit}
                  disabled={!customInput.trim()}
                >
                  <span>Confirm</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            )}

            {/* ── Text type ── */}
            {qType === "text" && (
              <div className="question-text-wrap">
                <input
                  type="text"
                  className="question-text-input"
                  placeholder={current.placeholder ?? "Type your answer..."}
                  value={textValue}
                  onChange={(e) => setTextValue(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleInputSubmit()}
                  autoFocus
                />
                <button
                  type="button"
                  className="question-input-submit"
                  onClick={handleInputSubmit}
                  disabled={!textValue.trim()}
                >
                  <span>Confirm</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
