import React from 'react';
import { Keyboard, ShieldAlert, Smartphone, X } from 'lucide-react';

export type TouchPadMode = 'AUTO' | 'ON' | 'OFF';

interface ControlsModalProps {
  touchPadMode: TouchPadMode;
  onChangeTouchPadMode: (mode: TouchPadMode) => void;
  onClose: () => void;
}

const TOUCH_MODE_LABELS: Record<TouchPadMode, string> = {
  AUTO: '자동 감지 (모바일·터치)',
  ON: '항상 표시',
  OFF: '숨김 (키보드 전용)',
};

export const ControlsModal: React.FC<ControlsModalProps> = ({
  touchPadMode,
  onChangeTouchPadMode,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="w-full max-w-3xl max-h-[90vh] bg-[#131018] border border-[#3B3348] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-[#2E2836]">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#F3EDE2]">
              조작법 및 전투 가이드
            </h2>
            <p className="text-xs text-[#9E9589] mt-0.5">
              키보드·마우스와 모바일(아이폰) 터치 조작을 모두 지원합니다.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 border border-[#2E2836] text-xs text-[#C2B9AC] hover:text-white hover:border-[#C89B3C] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>닫기 [H / Esc]</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <section className="border border-[#2E2836] bg-[#17131E] p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#F3EDE2]">
                <Keyboard className="w-4 h-4 text-[#C89B3C]" />
                <span>키보드 · 마우스 조작</span>
              </div>
              <dl className="space-y-2 text-[#C2B9AC]">
                <KeyRow k="W A S D / 방향키" desc="8방향 이동" />
                <KeyRow k="마우스 좌 / 우클릭" desc="조준 방향 주 공격 / 보조 스킬 (누르고 있으면 연속 시전)" />
                <KeyRow k="Q / E / R" desc="장착 액티브 스킬 3종 시전" />
                <KeyRow k="Space" desc="0.34초 무적 회피 구르기" />
                <KeyRow k="1 ~ 4" desc="생명력 · 마나 · 수은 · 화강암 플라스크 사용" />
                <KeyRow k="F / 클릭" desc="주변 장비 획득 · 제단/균열/차원문 상호작용 (골드·파편은 자동 흡수)" />
                <KeyRow k="I / P / K / M / C" desc="장비 / 패시브 / 스킬 / 월드 지도 / 성약의 서 도감" />
                <KeyRow k="H / Esc" desc="조작법 안내 / 창 닫기 및 일시정지" />
              </dl>
            </section>

            <section className="border border-[#2E2836] bg-[#17131E] p-4 space-y-3 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#F3EDE2]">
                  <Smartphone className="w-4 h-4 text-[#C89B3C]" />
                  <span>모바일 (아이폰) 터치 조작</span>
                </div>
                <dl className="space-y-2 text-[#C2B9AC]">
                  <KeyRow k="좌측 가상 조이스틱" desc="드래그하여 360도 이동 (화면 좌측 빈 공간 드래그도 지원)" />
                  <KeyRow k="우측 주공격 / 보조" desc="터치 또는 길게 눌러 가장 가까운 적을 자동 조준 공격" />
                  <KeyRow k="Q / E / R / 회피" desc="우측 액션 버튼 터치로 즉시 스킬 시전 및 무적 회피" />
                  <KeyRow k="전리품 · 제단 터치" desc="우측 상단 상호작용 버튼 또는 바닥의 아이템 이름표를 직접 터치" />
                  <KeyRow k="하단 플라스크 1~4" desc="하단 슬롯 터치로 즉시 생명력·마나 회복 및 버프 발동" />
                </dl>
              </div>

              <div className="pt-3 border-t border-[#2E2836] space-y-2">
                <div className="text-[11px] font-medium text-[#C89B3C]">
                  화면 터치 조작 패드 표시 설정
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['AUTO', 'ON', 'OFF'] as TouchPadMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onChangeTouchPadMode(mode)}
                      className={`py-1.5 px-2 border text-[11px] transition-colors cursor-pointer ${
                        touchPadMode === mode
                          ? 'border-[#C89B3C] bg-[#241E14] text-[#F5D28A] font-semibold'
                          : 'border-[#2E2836] bg-[#120F18] text-[#9E9589] hover:text-[#E6E0D4]'
                      }`}
                    >
                      {TOUCH_MODE_LABELS[mode]}
                    </button>
                  ))}
                </div>
              </div>
            </section>
          </div>

          <section className="border border-[#3B2E26] bg-[#181316] p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F5D28A]">
              <ShieldAlert className="w-4 h-4 text-[#C89B3C]" />
              <span>생존 핵심 규칙 (액트 돌파 팁)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[#C2B9AC] leading-relaxed">
              <div>
                <div className="font-semibold text-[#7DD3FC] mb-0.5">완벽한 회피 (Just Dodge)</div>
                보스의 붉은 예고 장판이나 투사체가 닿기 직전 회피(Space/회피 버튼)하면 3.5초간 치명타 확률 +45%와 자원 회복을 얻습니다.
              </div>
              <div>
                <div className="font-semibold text-[#FDE047] mb-0.5">장비 분해와 확정 각인</div>
                남는 일반·마법 장비를 분해해 파편을 모으고, 희귀 장비에는 작업대 확정 각인으로 부족한 생명력이나 원소 저항을 새기십시오.
              </div>
              <div>
                <div className="font-semibold text-[#FCA5A5] mb-0.5">심연의 저주와 저장</div>
                액트 5·9 클리어 시 영구 저항 저주가 걸립니다. 모든 전투·성장은 브라우저에 자동 저장되며 언제든 이어할 수 있습니다.
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

const KeyRow: React.FC<{ k: string; desc: string }> = ({ k, desc }) => (
  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 border-b border-[#25202D] pb-1.5 last:border-b-0 last:pb-0">
    <dt className="font-mono-num text-[11px] text-[#F5D28A] shrink-0">{k}</dt>
    <dd className="text-[11px] text-[#B5ABA0] sm:text-right">{desc}</dd>
  </div>
);
