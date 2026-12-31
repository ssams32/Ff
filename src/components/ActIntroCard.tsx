import React, { useEffect } from 'react';
import { getActById } from '../game/data/acts';
import { getActStory } from '../game/data/story';

interface ActIntroCardProps {
  actId: number;
  onDismiss: () => void;
}

export const ActIntroCard: React.FC<ActIntroCardProps> = ({ actId, onDismiss }) => {
  const act = getActById(actId);
  const story = getActStory(actId);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') {
        e.preventDefault();
        onDismiss();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onDismiss]);

  const virtueLabel =
    story.boss.virtue === '없음 (성약의 그림자)'
      ? story.boss.virtue
      : `${story.boss.virtue}의 서약자`;

  return (
    <div
      role="dialog"
      aria-label={`액트 ${act.id} 인트로 카드`}
      data-testid="act-intro-card"
      onClick={onDismiss}
      className="fixed inset-0 z-50 bg-[#060507]/92 flex items-center justify-center p-5 sm:p-10 cursor-pointer select-none overflow-hidden"
    >
      <svg className="sr-only" aria-hidden="true">
        <defs>
          <filter id="ashen-ink-bleed" x="-18%" y="-18%" width="136%" height="136%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.028"
              numOctaves="3"
              seed={act.id * 17}
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="24"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      <div className="relative w-full max-w-2xl ink-bleed-card">
        <div
          aria-hidden="true"
          style={{ filter: 'url(#ashen-ink-bleed)' }}
          className="absolute -inset-6 sm:-inset-10 bg-gradient-to-br from-[#1C1612] via-[#120F0D] to-[#0A0809] border border-[#4A3A28]/55 shadow-2xl"
        />
        <div
          aria-hidden="true"
          style={{
            filter: 'url(#ashen-ink-bleed)',
            background: `radial-gradient(ellipse at 50% 42%, rgba(16, 12, 10, 0.25) 0%, rgba(7, 6, 8, 0.88) 78%), radial-gradient(circle at 18% 24%, ${act.palette.accent}22 0%, transparent 56%)`,
          }}
          className="absolute -inset-3 pointer-events-none"
        />

        <div className="relative z-10 px-6 sm:px-12 py-10 sm:py-14 space-y-7 text-left">
          <div className="space-y-2 border-b border-[#3D3124]/80 pb-5">
            <div className="font-display text-xs sm:text-sm text-[#C89B3C]">
              액트 {act.id} · {virtueLabel}
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#F3EDE2] tracking-tight">
              {act.name}
            </h2>
            <div className="font-display text-sm sm:text-base text-[#B8AD9E]">
              {act.actBoss.title} — {act.actBoss.name}
            </div>
          </div>

          <p className="font-display text-base sm:text-lg text-[#E6DFD3] leading-[1.95]">
            {story.introCard}
          </p>

          <div className="pt-3 flex items-center justify-between text-xs text-[#8C8173]">
            <span>권장 Lv.{act.recommendedLevel}</span>
            <span className="text-[#C89B3C]">화면을 눌러 발을 들인다</span>
          </div>
        </div>
      </div>
    </div>
  );
};
