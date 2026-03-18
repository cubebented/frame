import { useState } from "react";
import { Composer } from "./Composer";
import { getTimeBasedGreeting } from "../data/starterPrompts";

type HomeScreenProps = {
  draft: string;
  isBusy: boolean;
  planMode: boolean;
  extendedThinking: boolean;
  onDraftChange: (value: string) => void;
  onSubmit: () => void;
  onTogglePlanMode: () => void;
  onToggleExtendedThinking: () => void;
};

export function HomeScreen({
  draft,
  isBusy,
  planMode,
  extendedThinking,
  onDraftChange,
  onSubmit,
  onTogglePlanMode,
  onToggleExtendedThinking,
}: HomeScreenProps) {
  const [greeting] = useState(() => getTimeBasedGreeting());

  return (
    <div className="home">
      <div className="home-center">
        <h1 className="home-title">{greeting}</h1>

        <div className="home-composer">
          <Composer
            value={draft}
            placeholder="Ask Frame anything..."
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
    </div>
  );
}
