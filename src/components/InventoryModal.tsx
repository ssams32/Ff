import React, { useEffect, useState } from 'react';
import {
  AccountCodex,
  DerivedStats,
  EquipSlot,
  EquipmentItem,
  PlayerProfile,
} from '../game/types';
import {
  BENCH_CRAFT_OPTIONS,
  BenchCraftOptionId,
  CURRENCY_META,
  RARITY_META,
  SLOT_LABELS,
  getSalvageReward,
} from '../game/data/items';
import { WEAPON_TYPE_LABELS } from '../game/data/skills';
import { simulateEquipDelta } from '../game/progression';
import { encodeBuildCode, exportBuildCardPng } from '../game/exportCard';
import {
  Check,
  Copy,
  Download,
  Flame,
  Hammer,
  RefreshCw,
  Sparkles,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import portraitUrl from '../assets/images/exile_portrait_1798545086097.jpg';

interface InventoryModalProps {
  profile: PlayerProfile;
  stats: DerivedStats;
  codex: AccountCodex;
  onEquip: (itemId: string) => void;
  onUnequip: (slot: EquipSlot) => void;
  onSalvage: (itemId: string) => void;
  onBulkSalvageLow: () => void;
  onTransmute: (itemId: string, isEquipped: boolean) => void;
  onRegal: (itemId: string, isEquipped: boolean) => void;
  onChaosReforge: (itemId: string, isEquipped: boolean) => void;
  onBenchCraft: (itemId: string, isEquipped: boolean, optionId: BenchCraftOptionId) => void;
  onBloodCorrupt: (
    itemId: string,
    isEquipped: boolean
  ) => { outcome: 'TRANSCENDENT' | 'EMPOWERS' | 'BRICKED'; message: string } | null;
  onClose: () => void;
}

const EQUIP_SLOTS: EquipSlot[] = ['weapon', 'helm', 'armor', 'gloves', 'boots', 'ring', 'amulet'];

export const InventoryModal: React.FC<InventoryModalProps> = ({
  profile,
  stats,
  codex,
  onEquip,
  onUnequip,
  onSalvage,
  onBulkSalvageLow,
  onTransmute,
  onRegal,
  onChaosReforge,
  onBenchCraft,
  onBloodCorrupt,
  onClose,
}) => {
  const [selectedRef, setSelectedRef] = useState<{ id: string; equipped: boolean } | null>(
    profile.equipment.weapon ? { id: profile.equipment.weapon.id, equipped: true } : null
  );
  const [portraitFailed, setPortraitFailed] = useState(false);
  const [altHeld, setAltHeld] = useState(false);
  const [tierToggle, setTierToggle] = useState(false);
  const [benchOption, setBenchOption] = useState<BenchCraftOptionId>('fire_res');
  const [craftFeedback, setCraftFeedback] = useState<{
    tone: 'gold' | 'crimson' | 'blue';
    text: string;
  } | null>(null);
  const [codeCopied, setCodeCopied] = useState(false);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'Alt') setAltHeld(true);
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'Alt') setAltHeld(false);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  const showTiers = altHeld || tierToggle;

  const selectedItem: EquipmentItem | null = selectedRef
    ? selectedRef.equipped
      ? EQUIP_SLOTS.map((s) => profile.equipment[s]).find((it) => it?.id === selectedRef.id) ?? null
      : profile.inventory.find((it) => it.id === selectedRef.id) ?? null
    : null;
  const selected =
    selectedItem && selectedRef ? { item: selectedItem, equipped: selectedRef.equipped } : null;
  const setSelected = (val: { item: EquipmentItem; equipped: boolean } | null) => {
    setCraftFeedback(null);
    setSelectedRef(val ? { id: val.item.id, equipped: val.equipped } : null);
  };

  const equippedInSameSlot =
    selectedItem && !selected?.equipped ? profile.equipment[selectedItem.slot] : null;
  const equipDelta =
    selectedItem && !selected?.equipped ? simulateEquipDelta(profile, selectedItem, codex) : null;

  const lowTierCount = profile.inventory.filter(
    (i) => i.rarity === 'NORMAL' || i.rarity === 'MAGIC'
  ).length;

  const handleCopyBuildCode = async () => {
    try {
      await navigator.clipboard.writeText(encodeBuildCode(profile, stats));
      setCodeCopied(true);
      window.setTimeout(() => setCodeCopied(false), 2000);
    } catch {
      setCodeCopied(false);
    }
  };

  const formatSalvageLabel = (item: EquipmentItem): string => {
    const r = getSalvageReward(item);
    const extras: string[] = [];
    if (r.currencies.transmuteShards) extras.push(`변성 ${r.currencies.transmuteShards}`);
    if (r.currencies.regalShards) extras.push(`제왕 ${r.currencies.regalShards}`);
    if (r.currencies.chaosShards) extras.push(`혼돈 ${r.currencies.chaosShards}`);
    if (r.currencies.bloodRelics) extras.push(`성유물 ${r.currencies.bloodRelics}`);
    return `+${r.gold}G${extras.length ? ` · ${extras.join(' ')}` : ''}`;
  };

  return (
    <div className="fixed inset-0 z-40 bg-black/75 flex items-center justify-center p-4">
      <div className="w-full max-w-6xl max-h-[92vh] bg-[#131018] border border-[#3B3348] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5 border-b border-[#2E2836]">
          <div className="flex items-baseline gap-3 flex-wrap">
            <h2 className="font-display text-lg font-semibold text-[#F3EDE2]">
              장비 · 크래프팅 · 능력치
            </h2>
            <span className="text-xs font-mono-num text-[#9E9589]">
              골드 <strong className="text-[#FACC15]">{profile.gold.toLocaleString()}</strong>
              {' · '}
              <span
                style={{ color: CURRENCY_META.transmuteShards.color }}
                title={CURRENCY_META.transmuteShards.flavorText}
              >
                변성 {profile.currencies.transmuteShards}
              </span>
              {' · '}
              <span
                style={{ color: CURRENCY_META.regalShards.color }}
                title={CURRENCY_META.regalShards.flavorText}
              >
                제왕 {profile.currencies.regalShards}
              </span>
              {' · '}
              <span
                style={{ color: CURRENCY_META.chaosShards.color }}
                title={CURRENCY_META.chaosShards.flavorText}
              >
                혼돈 {profile.currencies.chaosShards}
              </span>
              {' · '}
              <span
                style={{ color: CURRENCY_META.bloodRelics.color }}
                title={CURRENCY_META.bloodRelics.flavorText}
              >
                성유물 {profile.currencies.bloodRelics}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setTierToggle((v) => !v)}
              className={`px-2.5 py-1.5 border text-xs whitespace-nowrap shrink-0 cursor-pointer ${
                showTiers
                  ? 'border-[#C89B3C] bg-[#241E2B] text-[#FACC15]'
                  : 'border-[#2E2836] text-[#C2B9AC] hover:border-[#6A5A7E]'
              }`}
            >
              티어 상세 [Alt]
            </button>
            <button
              type="button"
              onClick={() => exportBuildCardPng(profile, stats, codex)}
              className="px-2.5 py-1.5 border border-[#4D3D24] bg-[#1E1812] text-xs text-[#E5C77B] hover:border-[#C89B3C] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>빌드 카드 저장</span>
            </button>
            <button
              type="button"
              onClick={handleCopyBuildCode}
              className="px-2.5 py-1.5 border border-[#2E2836] text-xs text-[#C2B9AC] hover:border-[#C89B3C] hover:text-white flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {codeCopied ? <Check className="w-3.5 h-3.5 text-[#86EFAC]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{codeCopied ? '코드 복사됨' : '빌드 코드'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 border border-[#2E2836] text-xs text-[#C2B9AC] hover:text-white hover:border-[#C89B3C] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>닫기 [I]</span>
            </button>
          </div>
        </div>

        {/* 3-Column Body */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#2E2836]">
          {/* Col 1: Portrait & Derived Stats */}
          <div className="lg:col-span-3 p-5 space-y-4 bg-[#100D14]">
            <div className="flex items-center gap-3">
              <div className="w-16 h-16 border border-[#5B4930] bg-[#1B1622] shrink-0 overflow-hidden">
                {!portraitFailed ? (
                  <img
                    src={portraitUrl}
                    alt="추방자 초상화"
                    referrerPolicy="no-referrer"
                    onError={() => setPortraitFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs text-[#C89B3C]">
                    EXILE
                  </div>
                )}
              </div>
              <div>
                <div className="font-display text-sm font-semibold text-[#F3EDE2]">
                  {profile.name}
                </div>
                <div className="text-xs text-[#9E9589] font-mono-num">
                  Lv.{profile.level} · {WEAPON_TYPE_LABELS[stats.weaponType]}
                </div>
                {stats.cursePenalty > 0 && (
                  <div className="text-[11px] text-[#F87171] mt-0.5">
                    심연 저주: 모든 저항 -{stats.cursePenalty}%
                  </div>
                )}
                {stats.legacyDamageBonusPct > 0 && (
                  <div className="text-[11px] text-[#E5C77B] mt-0.5 font-mono-num">
                    도감 유산: 피해 +{stats.legacyDamageBonusPct.toFixed(1)}%
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-3.5 text-xs">
              <div className="space-y-1.5">
                <div className="text-[#C89B3C] font-medium">공격 능력</div>
                <StatRow
                  label="추정 DPS"
                  value={stats.estimatedDps.toLocaleString()}
                  color="#FACC15"
                />
                <StatRow
                  label="기본 피해"
                  value={`${stats.baseDamageMin} ~ ${stats.baseDamageMax}`}
                />
                <StatRow label="공격/시전 속도" value={`x${stats.attackSpeed.toFixed(2)}`} />
                <StatRow label="치명타 확률" value={`${stats.critChance}%`} />
                <StatRow label="치명타 피해 배율" value={`${Math.round(stats.critMulti * 100)}%`} />
                <StatRow label="생명력 흡수" value={`${stats.leechPct}%`} />
                {stats.extraProjectiles > 0 && (
                  <StatRow
                    label="추가 투사체"
                    value={`+${stats.extraProjectiles}`}
                    color="#F97316"
                  />
                )}
              </div>

              <div className="pt-3 border-t border-[#26202F] space-y-1.5">
                <div className="text-[#C89B3C] font-medium">생존 및 기동</div>
                <StatRow label="최대 생명력" value={`${stats.maxHp}`} />
                <StatRow
                  label="최대 마나"
                  value={stats.keystones.bloodMagic ? '피의 마법' : `${stats.maxMana}`}
                />
                <StatRow label="방어도" value={`${stats.armor}`} />
                <StatRow label="회피율" value={`${stats.evasion}%`} />
                <StatRow label="이동 속도" value={`${stats.moveSpeed} px/s`} />
                <StatRow label="회피 쿨타임" value={`${stats.dodgeCooldown}초`} />
              </div>

              <div className="pt-3 border-t border-[#26202F] space-y-1.5">
                <div className="text-[#C89B3C] font-medium">
                  저항 (상한 {stats.maxResCap}%)
                </div>
                <StatRow
                  label="화염 저항"
                  value={`${stats.fireRes}%`}
                  color={stats.fireRes < 0 ? '#F87171' : '#EF6838'}
                />
                <StatRow
                  label="냉기 저항"
                  value={`${stats.coldRes}%`}
                  color={stats.coldRes < 0 ? '#F87171' : '#58A6FF'}
                />
                <StatRow
                  label="번개 저항"
                  value={`${stats.lightningRes}%`}
                  color={stats.lightningRes < 0 ? '#F87171' : '#FACC15'}
                />
                <StatRow
                  label="혼돈 저항"
                  value={`${stats.chaosRes}%`}
                  color={stats.chaosRes < 0 ? '#F87171' : '#C084FC'}
                />
              </div>
            </div>
          </div>

          {/* Col 2: Equipped 7 Slots & Inventory Grid */}
          <div className="lg:col-span-5 p-5 space-y-5">
            <div>
              <div className="text-xs font-medium text-[#C2B9AC] mb-2.5">
                장착 중인 장비 (7부위)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {EQUIP_SLOTS.map((slot) => {
                  const eq = profile.equipment[slot];
                  const isSel = selected?.equipped && selected.item.id === eq?.id;
                  const meta = eq ? RARITY_META[eq.rarity] : null;
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => eq && setSelected({ item: eq, equipped: true })}
                      className={`text-left p-2.5 border transition-colors cursor-pointer ${
                        isSel
                          ? 'border-[#C89B3C] bg-[#211C28]'
                          : 'border-[#2E2836] bg-[#17131E] hover:border-[#554865]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] text-[#8C8277]">
                        <span>{SLOT_LABELS[slot]}</span>
                        <span className="font-mono-num">
                          {eq?.corrupted ? (
                            <span className="text-[#EF4444]">타락 · </span>
                          ) : null}
                          {eq ? `Lv.${eq.requiredLevel}` : ''}
                        </span>
                      </div>
                      {eq && meta ? (
                        <div
                          className="text-xs font-semibold truncate mt-0.5"
                          style={{ color: meta.color }}
                        >
                          {eq.name}
                        </div>
                      ) : (
                        <div className="text-xs text-[#5E5668] mt-0.5">비어 있음</div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-[#2E2836]">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-medium text-[#C2B9AC]">
                  보관함 ({profile.inventory.length} / 28)
                </span>
                {lowTierCount > 0 && (
                  <button
                    type="button"
                    onClick={onBulkSalvageLow}
                    className="px-2.5 py-1 border border-[#3C3348] text-[11px] text-[#C2B9AC] hover:border-[#C89B3C] hover:text-white flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>일반·마법 일괄 분해 ({lowTierCount})</span>
                  </button>
                )}
              </div>

              {profile.inventory.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#7E748A] border border-dashed border-[#2A2433]">
                  보관 중인 장비가 없습니다. 전투에서 적을 처치해 장비를 획득하세요.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 max-h-[320px] overflow-y-auto pr-1">
                  {profile.inventory.map((item) => {
                    const meta = RARITY_META[item.rarity];
                    const isSel = !selected?.equipped && selected?.item.id === item.id;
                    const levelTooHigh = item.requiredLevel > profile.level;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelected({ item, equipped: false })}
                        onDoubleClick={() => !levelTooHigh && onEquip(item.id)}
                        className={`text-left p-2.5 border transition-colors cursor-pointer ${
                          isSel
                            ? 'border-[#C89B3C] bg-[#221D2B]'
                            : 'border-[#2E2836] bg-[#17131E] hover:border-[#554865]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10px] text-[#9E9589]">
                          <span>
                            {SLOT_LABELS[item.slot]}
                            {item.weaponType ? ` · ${WEAPON_TYPE_LABELS[item.weaponType]}` : ''}
                          </span>
                          <span
                            className={`font-mono-num ${
                              levelTooHigh ? 'text-[#F87171]' : 'text-[#9E9589]'
                            }`}
                          >
                            {item.corrupted ? <span className="text-[#EF4444]">타락 </span> : null}
                            Lv.{item.requiredLevel}
                          </span>
                        </div>
                        <div
                          className="text-xs font-semibold truncate mt-0.5"
                          style={{ color: meta.color }}
                        >
                          {item.name}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Col 3: Selected Item Inspector, Live Delta & 4-Tier Crafting */}
          <div className="lg:col-span-4 p-5 bg-[#100D14] flex flex-col justify-between gap-4">
            {selectedItem ? (
              <div className="space-y-3.5">
                <ItemDetailCard
                  item={selectedItem}
                  playerLevel={profile.level}
                  showTiers={showTiers}
                />

                {/* Live Equip Stat Delta Comparison */}
                {equipDelta && (
                  <div className="border border-[#2E2836] bg-[#15111C] p-3 space-y-1.5 text-xs">
                    <div className="text-[11px] font-medium text-[#C89B3C]">
                      장착 시 능력치 변화 (실시간 비교)
                    </div>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-1 font-mono-num text-[11px]">
                      <DeltaLine label="예상 DPS" value={equipDelta.dpsPctDelta} suffix="%" />
                      <DeltaLine label="최대 생명력" value={equipDelta.hpDelta} />
                      <DeltaLine label="방어도" value={equipDelta.armorDelta} />
                      <DeltaLine
                        label="화염 저항"
                        value={equipDelta.fireResDelta}
                        suffix="%"
                        capped={equipDelta.nextFireRes >= equipDelta.maxResCap}
                      />
                      <DeltaLine
                        label="냉기 저항"
                        value={equipDelta.coldResDelta}
                        suffix="%"
                        capped={equipDelta.nextColdRes >= equipDelta.maxResCap}
                      />
                      <DeltaLine
                        label="번개 저항"
                        value={equipDelta.lightningResDelta}
                        suffix="%"
                        capped={equipDelta.nextLightningRes >= equipDelta.maxResCap}
                      />
                      <DeltaLine
                        label="혼돈 저항"
                        value={equipDelta.chaosResDelta}
                        suffix="%"
                        capped={equipDelta.nextChaosRes >= equipDelta.maxResCap}
                      />
                    </div>
                  </div>
                )}

                {/* Equip / Unequip / Salvage */}
                <div className="space-y-2">
                  {selected?.equipped ? (
                    <button
                      type="button"
                      onClick={() => {
                        onUnequip(selectedItem.slot);
                        setSelected(null);
                      }}
                      className="w-full py-2 border border-[#3E3649] bg-[#191521] text-xs font-medium text-[#E6E0D4] hover:border-[#C89B3C] cursor-pointer"
                    >
                      장착 해제
                    </button>
                  ) : (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={selectedItem.requiredLevel > profile.level}
                        onClick={() => {
                          onEquip(selectedItem.id);
                          setSelected({ item: selectedItem, equipped: true });
                        }}
                        className="flex-1 py-2 bg-[#C89B3C] text-[#0B0A0D] text-xs font-semibold hover:bg-[#D8AD4E] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      >
                        {selectedItem.requiredLevel > profile.level
                          ? `레벨 ${selectedItem.requiredLevel} 필요`
                          : '장착하기'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSalvage(selectedItem.id);
                          setSelected(null);
                        }}
                        className="px-3 py-2 border border-[#4E282E] bg-[#1E1216] text-xs text-[#FCA5A5] hover:bg-[#2E171D] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Hammer className="w-3.5 h-3.5" />
                        <span>분해 ({formatSalvageLabel(selectedItem)})</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* 4-Tier Crafting & Blood Altar */}
                <div className="pt-3 border-t border-[#2E2836] space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#C89B3C] font-medium">4단계 크래프팅 &amp; 피의 제단</span>
                    {selectedItem.corrupted && (
                      <span className="text-[#EF4444] font-semibold">타락함 (수정 불가)</span>
                    )}
                  </div>

                  {craftFeedback && (
                    <div
                      className={`p-2.5 border text-xs leading-snug ${
                        craftFeedback.tone === 'gold'
                          ? 'border-[#C89B3C] bg-[#241E14] text-[#FDE68A]'
                          : craftFeedback.tone === 'crimson'
                          ? 'border-[#991B1B] bg-[#261115] text-[#FCA5A5]'
                          : 'border-[#3B5998] bg-[#141A29] text-[#93C5FD]'
                      }`}
                    >
                      {craftFeedback.text}
                    </div>
                  )}

                  {!selectedItem.corrupted && (
                    <div className="space-y-1.5">
                      {(selectedItem.rarity === 'NORMAL' || selectedItem.rarity === 'MAGIC') && (
                        <button
                          type="button"
                          disabled={profile.currencies.transmuteShards < 1}
                          onClick={() => {
                            onTransmute(selectedItem.id, !!selected?.equipped);
                            setCraftFeedback({
                              tone: 'blue',
                              text: '변성의 파편으로 마법 옵션을 새롭게 부여했습니다.',
                            });
                          }}
                          className="w-full py-2 border border-[#2563EB]/60 bg-[#131A2C] text-xs text-[#93C5FD] hover:bg-[#1B2540] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>
                            변성의 파편 1 ·{' '}
                            {selectedItem.rarity === 'NORMAL' ? '마법 승급' : '마법 재굴림'}
                          </span>
                        </button>
                      )}

                      {selectedItem.rarity === 'MAGIC' && (
                        <button
                          type="button"
                          disabled={profile.currencies.regalShards < 1}
                          onClick={() => {
                            onRegal(selectedItem.id, !!selected?.equipped);
                            setCraftFeedback({
                              tone: 'gold',
                              text: '제왕의 파편으로 희귀 등급으로 승급했습니다! (고티어 접사 추가)',
                            });
                          }}
                          className="w-full py-2 border border-[#CA8A04]/70 bg-[#231C0F] text-xs text-[#FDE047] hover:bg-[#312614] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>제왕의 파편 1 · 희귀 승급 (기존 옵션 유지 + 신규 추가)</span>
                        </button>
                      )}

                      {selectedItem.rarity === 'RARE' && (
                        <>
                          <button
                            type="button"
                            disabled={profile.currencies.chaosShards < 1}
                            onClick={() => {
                              onChaosReforge(selectedItem.id, !!selected?.equipped);
                              setCraftFeedback({
                                tone: 'blue',
                                text: '혼돈의 결정으로 희귀 옵션을 전체 재련했습니다.',
                              });
                            }}
                            className="w-full py-2 border border-[#5B3B85] bg-[#1A1324] text-xs text-[#D8B4FE] hover:bg-[#261B36] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>혼돈의 결정 1 · 희귀 옵션 전체 재련</span>
                          </button>

                          {/* Bench Craft guaranteed Res/HP */}
                          <div className="flex gap-1.5">
                            <select
                              value={benchOption}
                              onChange={(e) => setBenchOption(e.target.value as BenchCraftOptionId)}
                              className="flex-1 bg-[#16121D] border border-[#383045] px-2.5 py-1.5 text-xs text-[#E6E0D4] focus:outline-none focus:border-[#C89B3C]"
                            >
                              {BENCH_CRAFT_OPTIONS.map((opt) => (
                                <option key={opt.id} value={opt.id}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              disabled={profile.currencies.chaosShards < 1}
                              onClick={() => {
                                onBenchCraft(selectedItem.id, !!selected?.equipped, benchOption);
                                setCraftFeedback({
                                  tone: 'gold',
                                  text: '작업대 확정 각인이 장비에 새겨졌습니다.',
                                });
                              }}
                              className="px-3 py-1.5 border border-[#5B4930] bg-[#1F1A14] text-xs text-[#E5C77B] hover:border-[#C89B3C] disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <Wrench className="w-3.5 h-3.5" />
                              <span>혼돈 1 각인</span>
                            </button>
                          </div>
                        </>
                      )}

                      {(selectedItem.rarity === 'RARE' || selectedItem.rarity === 'UNIQUE') && (
                        <button
                          type="button"
                          disabled={profile.currencies.bloodRelics < 1}
                          onClick={() => {
                            const res = onBloodCorrupt(selectedItem.id, !!selected?.equipped);
                            if (res) {
                              setCraftFeedback({
                                tone: res.outcome === 'BRICKED' ? 'crimson' : 'gold',
                                text: res.message,
                              });
                            }
                          }}
                          className="w-full py-2 border border-[#991B1B] bg-[#241014] text-xs text-[#FCA5A5] hover:bg-[#35151B] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Flame className="w-3.5 h-3.5 text-[#EF4444]" />
                          <span>피의 제단 타락 봉헌 (성유물 1 · 초월 옵션 또는 변질)</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Comparison with currently equipped item */}
                {equippedInSameSlot && (
                  <div className="pt-3 border-t border-[#2E2836]">
                    <div className="text-[11px] text-[#9E9589] mb-2">현재 장착 중인 장비</div>
                    <ItemDetailCard
                      item={equippedInSameSlot}
                      playerLevel={profile.level}
                      showTiers={showTiers}
                      compact
                    />
                  </div>
                )}
              </div>
            ) : (
              <div className="my-auto text-center text-xs text-[#7E748A] py-12">
                장비를 선택하면 상세 능력치, 실시간 DPS/저항 비교 및 4단계 크래프팅 옵션을 확인할 수 있습니다.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const StatRow: React.FC<{ label: string; value: string; color?: string }> = ({
  label,
  value,
  color,
}) => (
  <div className="flex items-center justify-between">
    <span className="text-[#9E9589]">{label}</span>
    <span className="font-mono-num font-medium" style={{ color: color ?? '#E6E0D4' }}>
      {value}
    </span>
  </div>
);

const DeltaLine: React.FC<{
  label: string;
  value: number;
  suffix?: string;
  capped?: boolean;
}> = ({ label, value, suffix = '', capped }) => {
  const color = value > 0 ? '#86EFAC' : value < 0 ? '#F87171' : '#7E748A';
  const sign = value > 0 ? '+' : '';
  return (
    <div className="flex items-center justify-between">
      <span className="text-[#9E9589]">{label}</span>
      <span style={{ color }}>
        {sign}
        {value}
        {suffix}
        {capped ? ' (상한)' : ''}
      </span>
    </div>
  );
};

const TIER_COLORS: Record<number, string> = {
  1: '#FACC15',
  2: '#60A5FA',
  3: '#C2B9AC',
  4: '#8C8277',
  5: '#6B6275',
};

const ItemDetailCard: React.FC<{
  item: EquipmentItem;
  playerLevel: number;
  showTiers: boolean;
  compact?: boolean;
}> = ({ item, playerLevel, showTiers, compact }) => {
  const meta = RARITY_META[item.rarity];
  return (
    <div
      className="border p-3.5 space-y-2.5"
      style={{ borderColor: item.corrupted ? '#991B1B' : meta.border, backgroundColor: meta.bg }}
    >
      <div>
        <div className="flex items-center justify-between text-[11px] text-[#9E9589]">
          <span>
            {meta.label} {SLOT_LABELS[item.slot]}
            {item.weaponType ? ` · ${WEAPON_TYPE_LABELS[item.weaponType]}` : ''}
          </span>
          <span
            className={`font-mono-num ${
              item.requiredLevel > playerLevel ? 'text-[#F87171]' : 'text-[#C2B9AC]'
            }`}
          >
            요구 Lv.{item.requiredLevel}
          </span>
        </div>
        <div
          className={`font-display font-semibold mt-0.5 ${compact ? 'text-xs' : 'text-base'}`}
          style={{ color: meta.color }}
        >
          {item.name}
        </div>
        <div className="text-[11px] text-[#9E9589] flex items-center justify-between">
          <span>
            {item.baseName} · iLv.{item.itemLevel}
          </span>
          {item.corrupted && <span className="text-[#EF4444] font-semibold">타락함</span>}
        </div>
      </div>

      <div className="pt-2 border-t border-white/10 text-xs text-[#E6E0D4]">
        {item.implicit.label}
      </div>

      {item.corruptedImplicit && (
        <div className="pt-2 border-t border-[#991B1B]/60 text-xs font-medium text-[#FCA5A5]">
          {item.corruptedImplicit.label}
        </div>
      )}

      {item.affixes.length > 0 && (
        <div className="pt-2 border-t border-white/10 space-y-1">
          {item.affixes.map((af, idx) => (
            <div
              key={idx}
              className="text-xs flex items-baseline justify-between gap-2"
              style={{ color: af.crafted ? '#E5C77B' : '#93C5FD' }}
            >
              <span>{af.label}</span>
              {showTiers && af.tier !== undefined && (
                <span
                  className="text-[10px] font-mono-num whitespace-nowrap shrink-0"
                  style={{ color: TIER_COLORS[af.tier] ?? '#9E9589' }}
                >
                  [T{af.tier}
                  {af.minRoll !== undefined && af.maxRoll !== undefined
                    ? ` ${af.minRoll}~${af.maxRoll}`
                    : ''}
                  ]
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {item.uniqueEffect && (
        <div className="pt-2 border-t border-white/10 text-xs text-[#FDBA74] leading-relaxed">
          고유 효과: {item.uniqueEffect}
        </div>
      )}

      {!compact && item.flavorText && (
        <div className="pt-1 text-[11px] italic text-[#9E9589]">{item.flavorText}</div>
      )}
    </div>
  );
};
