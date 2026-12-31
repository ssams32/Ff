import React from 'react';

export interface BossDialogueState {
  id: number;
  kind: 'ENCOUNTER' | 'DEFEAT';
  speakerName: string;
  speakerTitle?: string;
  line: string;
  exileLine?: string;
}

interface BossDialogueOverlayProps {
  dialogue: BossDialogueState | null;
}

export const BossDialogueOverlay: React.FC<BossDialogueOverlayProps> = ({ dialogue }) => {
  if (!dialogue) return null;

  return (
    <div
      aria-live="polite"
      data-testid="boss-dialogue-overlay"
      data-dialogue-kind={dialogue.kind}
      className="pointer-events-none fixed bottom-32 md:bottom-36 left-1/2 -translate-x-1/2 z-[55] w-[calc(100%-1.5rem)] max-w-2xl select-none"
    >
      <div className="bg-[#0D0B10]/90 border border-[#4A3828]/85 border-l-2 border-l-[#C82333] px-4 sm:px-6 py-3 sm:py-3.5 shadow-xl ink-verse-line space-y-2">
        <div className="space-y-1">
          <div className="flex items-baseline gap-2 text-xs">
            <span className="font-display font-semibold text-[#E5C77B]">
              {dialogue.speakerName}
            </span>
            {dialogue.speakerTitle && (
              <span className="text-[#9E9589]">{dialogue.speakerTitle}</span>
            )}
          </div>
          <p className="font-display text-xs sm:text-sm text-[#F3EDE2] leading-relaxed">
            “{dialogue.line}”
          </p>
        </div>

        {dialogue.exileLine && (
          <div className="pt-2 border-t border-[#2E2620] flex items-baseline gap-2.5">
            <span className="text-[11px] font-semibold text-[#C89B3C] shrink-0">추방자</span>
            <p className="font-display text-xs sm:text-sm text-[#D6CFC2] leading-relaxed">
              “{dialogue.exileLine}”
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
