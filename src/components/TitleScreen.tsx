import React, { useCallback, useEffect, useState } from 'react';
import { PlayerProfile } from '../game/types';
import { getActById } from '../game/data/acts';
import { OPENING_LINES } from '../game/data/story';
import { BookOpen, HelpCircle, SkipForward, Volume2, VolumeX } from 'lucide-react';
import titleBgUrl from '../assets/images/ashen_title_backdrop_1798545086264.jpg';

const OPENING_SEEN_KEY = 'ashen_covenant_opening_seen_v1';

function hasSeenOpening(): boolean {
  try {
    return localStorage.getItem(OPENING_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

function markOpeningSeen(): void {
  try {
    localStorage.setItem(OPENING_SEEN_KEY, '1');
  } catch {
    // Ignore storage restriction
  }
}

interface TitleScreenProps {
  savedProfile: PlayerProfile | null;
  muted: boolean;
  onToggleMute: () => void;
  onContinue: () => void;
  onNewGame: () => void;
  onOpenControls: () => void;
}

type OpeningMode = 'LONG' | 'SHORT' | 'CLOSED';

export const TitleScreen: React.FC<TitleScreenProps> = ({
  savedProfile,
  muted,
  onToggleMute,
  onContinue,
  onNewGame,
  onOpenControls,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [openingMode, setOpeningMode] = useState<OpeningMode>(() =>
    hasSeenOpening() ? 'SHORT' : 'LONG'
  );
  const [visibleLines, setVisibleLines] = useState<number>(() =>
    hasSeenOpening() ? OPENING_LINES.length : 1
  );

  const savedAct = savedProfile ? getActById(savedProfile.currentAct) : null;

  const finishOpening = useCallback(() => {
    markOpeningSeen();
    setOpeningMode('CLOSED');
  }, []);

  const replayLongOpening = () => {
    setVisibleLines(1);
    setOpeningMode('LONG');
  };

  useEffect(() => {
    if (openingMode === 'CLOSED') return;

    if (openingMode === 'SHORT') {
      setVisibleLines(OPENING_LINES.length);
      const timer = window.setTimeout(() => {
        finishOpening();
      }, 1500);
      return () => window.clearTimeout(timer);
    }

    if (visibleLines < OPENING_LINES.length) {
      const nextLineTimer = window.setTimeout(() => {
        setVisibleLines((n) => Math.min(OPENING_LINES.length, n + 1));
      }, 1150);
      return () => window.clearTimeout(nextLineTimer);
    }

    const closeTimer = window.setTimeout(() => {
      finishOpening();
    }, 1850);
    return () => window.clearTimeout(closeTimer);
  }, [openingMode, visibleLines, finishOpening]);

  useEffect(() => {
    if (openingMode === 'CLOSED') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') {
        e.preventDefault();
        finishOpening();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openingMode, finishOpening]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0B0A0D] flex flex-col justify-between">
      {!imgFailed ? (
        <img
          src={titleBgUrl}
          alt="잿빛 성약 폐허 대성당 배경"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 h-full w-full object-cover object-center opacity-55"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-b from-[#17121D] via-[#0E0B12] to-[#08070A]" />
      )}

      <div className="absolute inset-0 bg-gradient-to-r from-[#09080B]/94 via-[#09080B]/74 to-[#09080B]/38" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#09080B] via-transparent to-[#09080B]/68" />

      <header className="relative z-10 flex items-center justify-between px-5 sm:px-8 py-4 sm:py-5 border-b border-[#2E2836]/70">
        <span className="font-display text-sm sm:text-base tracking-[0.14em] text-[#C89B3C] whitespace-nowrap shrink-0">
          ASHEN COVENANT
        </span>
        <div className="flex items-center gap-2.5 sm:gap-4 text-xs text-[#9E9589]">
          <button
            type="button"
            onClick={replayLongOpening}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 border border-[#2E2836] bg-[#151219]/80 text-[#D6CFC4] hover:border-[#C89B3C]/60 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#C89B3C]" />
            <span>서막 다시 보기</span>
          </button>
          <button
            type="button"
            onClick={onOpenControls}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 border border-[#2E2836] bg-[#151219]/80 text-[#E6E0D4] hover:border-[#C89B3C]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5 text-[#C89B3C]" />
            <span>조작법</span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? '소리 켜기' : '음소거'}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 border border-[#2E2836] bg-[#151219]/80 text-[#E6E0D4] hover:border-[#C89B3C]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span>{muted ? '음소거' : '사운드 켜짐'}</span>
          </button>
        </div>
      </header>

      <main className="relative z-10 flex-1 overflow-y-auto flex items-center px-6 sm:px-8 md:px-16 py-6 max-w-6xl">
        <div className="max-w-xl space-y-6">
          <div className="space-y-3">
            <h1
              className="font-display text-4xl sm:text-6xl font-semibold tracking-tight text-[#F3EDE2] leading-[1.12]"
              style={{ textWrap: 'balance' }}
            >
              잿빛 성약
            </h1>
            <div className="border-l-2 border-[#785D28]/80 pl-4 py-1 space-y-1.5 font-display text-xs sm:text-sm text-[#D6CFC2] leading-[1.85]">
              {OPENING_LINES.map((line, idx) => (
                <p key={idx}>{line}</p>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {savedProfile && savedAct ? (
              <>
                <button
                  type="button"
                  onClick={onContinue}
                  className="px-7 py-3 bg-[#C89B3C] text-[#0B0A0D] font-semibold text-sm hover:bg-[#D8AD4E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  이어하기 (Lv.{savedProfile.level} · 액트 {savedAct.id})
                </button>
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="px-5 py-3 border border-[#3E3649] bg-[#151219]/85 text-[#E6E0D4] text-sm hover:border-[#C82333] hover:text-[#FCA5A5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    새 여정 시작
                  </button>
                ) : (
                  <div className="flex items-center gap-2 border border-[#C82333]/70 bg-[#1B1114]/95 px-3 py-2">
                    <span className="text-xs text-[#FCA5A5] whitespace-nowrap">
                      기존 기록을 초기화할까요?
                    </span>
                    <button
                      type="button"
                      onClick={onNewGame}
                      className="px-3 py-1 bg-[#C82333] text-white text-xs font-medium hover:bg-[#DC2626] whitespace-nowrap cursor-pointer"
                    >
                      초기화 후 시작
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="px-2.5 py-1 border border-[#3E3649] text-xs text-[#C2B9AC] hover:text-white whitespace-nowrap cursor-pointer"
                    >
                      취소
                    </button>
                  </div>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={onNewGame}
                className="px-8 py-3.5 bg-[#C89B3C] text-[#0B0A0D] font-semibold text-sm hover:bg-[#D8AD4E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                여정 시작하기
              </button>
            )}
          </div>

          <div className="pt-4 border-t border-[#2E2836]/80 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-[#B5ABA0]">
            <div className="space-y-1.5">
              <div className="text-[#E6E0D4] font-medium">전투 조작 (PC · 모바일 터치)</div>
              <p>PC: WASD 이동 · 마우스 공격 · Q/E/R 스킬 · Space 회피</p>
              <p>모바일: 좌측 가상 조이스틱 이동 · 우측 자동조준 공격·스킬</p>
              <p>1~4 플라스크 · F 전리품 · I 장비 · P 패시브 · K 스킬 · M 지도</p>
            </div>
            <div className="space-y-1.5">
              <div className="text-[#E6E0D4] font-medium">하드코어 규칙</div>
              <p>느린 성장 곡선 · 고액트 진입 시 원소 저항 저주 적용</p>
              <p>사망 시 현재 레벨 경험치 손실(5% / 10%) 및 거점 부활</p>
              <p>모든 기록은 브라우저에 자동 저장됩니다</p>
            </div>
          </div>
        </div>
      </main>

      <footer className="relative z-10 px-8 py-4 border-t border-[#2E2836]/60 flex items-center justify-between text-xs text-[#8C8277]">
        <span>열 개의 영역 · 아홉 서약자와 성약의 그림자 · 빈 페이지의 기록관</span>
        {savedProfile && (
          <span className="font-mono-num">
            처치 {savedProfile.totalKills} · 챔피언 {savedProfile.championsSlain} · 보스{' '}
            {savedProfile.bossesSlain} · 사망 {savedProfile.totalDeaths}
          </span>
        )}
      </footer>

      {openingMode !== 'CLOSED' && (
        <div
          role="dialog"
          aria-label="잿빛 성약 서막"
          data-opening-mode={openingMode}
          onClick={finishOpening}
          style={{
            background:
              'radial-gradient(ellipse at 50% 45%, #13100E 0%, #080709 72%)',
          }}
          className="fixed inset-0 z-50 bg-[#080709] flex flex-col justify-between p-6 sm:p-12 cursor-pointer select-none"
        >
          <div className="flex items-center justify-between max-w-4xl w-full mx-auto">
            <span className="font-display text-xs sm:text-sm text-[#8C8277]">
              잿빛 성약 · 서막
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                finishOpening();
              }}
              className="px-3.5 py-1.5 border border-[#3B332A] bg-[#161310] text-xs text-[#E6E0D4] hover:border-[#C89B3C] hover:text-[#F3EDE2] flex items-center gap-1.5 cursor-pointer"
            >
              <SkipForward className="w-3.5 h-3.5 text-[#C89B3C]" />
              <span>건너뛰기</span>
            </button>
          </div>

          <div className="max-w-2xl w-full mx-auto my-auto py-8">
            <div className="border-l border-[#6E5529]/70 pl-6 sm:pl-9 py-2 space-y-4 sm:space-y-5">
              {OPENING_LINES.slice(0, visibleLines).map((line, idx) => (
                <p
                  key={idx}
                  className={`font-display text-base sm:text-xl leading-[1.9] ink-verse-line ${
                    idx === OPENING_LINES.length - 1
                      ? 'text-[#F3EDE2] font-semibold pt-2'
                      : 'text-[#D6CFC2]'
                  }`}
                >
                  {line}
                </p>
              ))}
            </div>
          </div>

          <div className="max-w-4xl w-full mx-auto flex items-center justify-between text-xs text-[#7D7469]">
            <span>
              {openingMode === 'LONG'
                ? `${visibleLines} / ${OPENING_LINES.length}`
                : '맹세의 기록'}
            </span>
            <span>화면을 누르거나 Space 키로 건너뜁니다</span>
          </div>
        </div>
      )}
    </div>
  );
};
