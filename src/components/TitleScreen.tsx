import React, { useState } from 'react';
import { PlayerProfile } from '../game/types';
import { getActById } from '../game/data/acts';
import { Volume2, VolumeX } from 'lucide-react';

interface TitleScreenProps {
  savedProfile: PlayerProfile | null;
  muted: boolean;
  onToggleMute: () => void;
  onContinue: () => void;
  onNewGame: () => void;
}

const TITLE_BG = '/src/assets/images/ashen_title_backdrop_1798545086264.jpg';

export const TitleScreen: React.FC<TitleScreenProps> = ({
  savedProfile,
  muted,
  onToggleMute,
  onContinue,
  onNewGame,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const savedAct = savedProfile ? getActById(savedProfile.currentAct) : null;

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0B0A0D] flex flex-col justify-between">
      {/* Full-viewport atmospheric dark fantasy backdrop */}
      {!imgFailed ? (
        <img
          src={TITLE_BG}
          alt="잿빛 성약 폐허 대성당 배경"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 h-full w-full object-cover object-center opacity-55"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-b from-[#17121D] via-[#0E0B12] to-[#08070A]" />
      )}

      {/* Measured contrast scrim */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#09080B]/92 via-[#09080B]/68 to-[#09080B]/35" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#09080B] via-transparent to-[#09080B]/65" />

      {/* Minimal top bar */}
      <header className="relative z-10 flex items-center justify-between px-8 py-5 border-b border-[#2E2836]/70">
        <span className="font-display text-base tracking-[0.14em] text-[#C89B3C] whitespace-nowrap shrink-0">
          ASHEN COVENANT
        </span>
        <div className="flex items-center gap-6 text-xs text-[#9E9589]">
          <span className="hidden sm:inline">액트 1 ~ 액트 10</span>
          <span className="hidden sm:inline" aria-hidden="true">·</span>
          <span className="hidden sm:inline">실시간 회피 액션 RPG</span>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? '소리 켜기' : '음소거'}
            className="flex items-center gap-1.5 px-3 py-1.5 border border-[#2E2836] bg-[#151219]/80 text-[#E6E0D4] hover:border-[#C89B3C]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span>{muted ? '음소거' : '사운드 켜짐'}</span>
          </button>
        </div>
      </header>

      {/* Main focal anchor */}
      <main className="relative z-10 flex-1 flex items-center px-8 md:px-16 max-w-6xl">
        <div className="max-w-xl space-y-7">
          <div className="space-y-3">
            <p className="text-xs tracking-[0.2em] text-[#C89B3C]">
              다크 판타지 하드코어 액션 RPG
            </p>
            <h1
              className="font-display text-4xl sm:text-6xl font-semibold tracking-tight text-[#F3EDE2] leading-[1.12]"
              style={{ textWrap: 'balance' }}
            >
              잿빛 성약
            </h1>
            <p className="text-sm sm:text-base text-[#C2B9AC] leading-relaxed">
              액트 1 잿빛 묘지부터 액트 10 영원의 심연 옥좌까지. 치명적인 챔피언 무리와
              20종의 중간·최종 보스를 직접 회피하고, 무기·스킬·패시브 트리·플라스크를
              조합해 돌파하십시오.
            </p>
          </div>

          {/* Primary Actions */}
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

          {/* Concise control & difficulty summary (zero-pill clean layout) */}
          <div className="pt-5 border-t border-[#2E2836]/80 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-[#B5ABA0]">
            <div className="space-y-1.5">
              <div className="text-[#E6E0D4] font-medium">전투 조작</div>
              <p>WASD 이동 · 마우스 조준 공격(좌/우클릭)</p>
              <p>Q / E / R 스킬 · Space 무적 회피 · 1~4 플라스크</p>
              <p>F 아이템 획득 · I 장비 · P 패시브 · K 스킬 · M 지도</p>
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

      {/* Quiet footer */}
      <footer className="relative z-10 px-8 py-4 border-t border-[#2E2836]/60 flex items-center justify-between text-xs text-[#8C8277]">
        <span>10 Acts · 10 Mid-Bosses · 10 Final Bosses · Free Weapon & Skill Builds</span>
        {savedProfile && (
          <span className="font-mono-num">
            처치 {savedProfile.totalKills} · 챔피언 {savedProfile.championsSlain} · 보스{' '}
            {savedProfile.bossesSlain} · 사망 {savedProfile.totalDeaths}
          </span>
        )}
      </footer>
    </div>
  );
};
