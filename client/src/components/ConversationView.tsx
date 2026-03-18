import { AlertCircle } from "lucide-react";
import { useEffect, useRef } from "react";
import type { ChatThread, ClarifyingQuestion } from "../types";
import { Composer } from "./Composer";
import { MessageBubble } from "./MessageBubble";
import { QuestionCards } from "./QuestionCards";

type ConversationViewProps = {
  chat: ChatThread;
  draft: string;
  isBusy: boolean;
  isStreaming: boolean;
  error: string | null;
  streamStatus: string | null;
  streamTiming: string | null;
  onDraftChange: (value: string) => void;
  onSubmit: (contentOverride?: string) => void;
  activeQuestions: ClarifyingQuestion[] | null;
  questionSelections: Record<string, string>;
  onQuestionSelect: (questionId: string, value: string) => void;
  onQuestionsSubmit: () => void;
  planMode: boolean;
  extendedThinking: boolean;
  onTogglePlanMode: () => void;
  onToggleExtendedThinking: () => void;
  onRetry: () => void;
};

export function ConversationView({
  chat,
  draft,
  isBusy,
  isStreaming,
  error,
  onDraftChange,
  onSubmit,
  activeQuestions,
  questionSelections,
  onQuestionSelect,
  onQuestionsSubmit,
  streamStatus,
  streamTiming,
  planMode,
  extendedThinking,
  onTogglePlanMode,
  onToggleExtendedThinking,
  onRetry,
}: ConversationViewProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat.messages]);

  const lastMessage = chat.messages[chat.messages.length - 1];
  const showLoadingDots = isBusy && !isStreaming;

  // Find the last assistant message index for the retry button
  let lastAssistantIdx = -1;
  for (let i = chat.messages.length - 1; i >= 0; i--) {
    if (chat.messages[i].role === "assistant") {
      lastAssistantIdx = i;
      break;
    }
  }

  return (
    <div className="conversation">
      <div className="conversation-messages">
        {chat.messages.map((message, idx) => {
          const hasPlan = message.role === "assistant" && !!message.plan;
          const isLastAssistant = idx === lastAssistantIdx;
          return (
            <MessageBubble
              key={message.id}
              message={message}
              isStreaming={isStreaming && message.id === lastMessage?.id && message.role === "assistant"}
              isLastAssistant={isLastAssistant && !isBusy}
              onPlanCancel={hasPlan && !isBusy ? () => onSubmit("Cancel the plan. Let's start over.") : undefined}
              onPlanAccept={hasPlan && !isBusy ? () => onSubmit("I Agree.") : undefined}
              onRetry={isLastAssistant && !isBusy ? onRetry : undefined}
            />
          );
        })}

        {showLoadingDots && (
          <div className="message message-assistant">
            <div className="loading-dots" aria-label="Thinking">
              <span />
              <span />
              <span />
            </div>
          </div>
        )}

        {isStreaming && streamStatus && (
          <div className="stream-status">
            <span className="stream-status-text stream-status-shine">{streamStatus}</span>
          </div>
        )}

        {!isStreaming && streamTiming && (
          <div className="stream-timing">
            <span className="stream-timing-text">{streamTiming}</span>
          </div>
        )}

        {error && (
          <div className="inline-error">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div className="conversation-blur" aria-hidden="true" />
      <div className="conversation-composer">
        {activeQuestions && activeQuestions.length > 0 && (
          <QuestionCards
            questions={activeQuestions}
            selections={questionSelections}
            onSelect={onQuestionSelect}
            onSubmit={onQuestionsSubmit}
            onCancel={() => onSubmit("Cancel the questions. Let's start over.")}
          />
        )}
        <Composer
          value={draft}
          placeholder={activeQuestions ? "Or type a custom response..." : "Reply..."}
          onChange={onDraftChange}
          onSubmit={onSubmit}
          isBusy={isBusy}
          disabled={isBusy}
          planMode={planMode}
          extendedThinking={extendedThinking}
          onTogglePlanMode={onTogglePlanMode}
          onToggleExtendedThinking={onToggleExtendedThinking}
        />
      </div>
    </div>
  );
}
