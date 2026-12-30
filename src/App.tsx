/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccountCodex,
  ActStageType,
  CraftingCurrencies,
  DeathSummary,
  EquipSlot,
  EquipmentItem,
  GamePhase,
  HudSnapshot,
  PlayerProfile,
  SkillId,
  SkillSlotKey,
  StageVictorySummary,
  SupportRuneId,
  WaystoneItem,
} from './game/types';
import {
  STAGE_ORDER,
  getActById,
  getStageKey,
  getStageQuota,
} from './game/data/acts';
import {
  BenchCraftOptionId,
  benchCraftItem,
  corruptItemAtBloodAltar,
  craftRegalItem,
  craftTransmuteItem,
  createFlasksForAct,
  generateWaystone,
  getSalvageReward,
  reforgeRareItem,
} from './game/data/items';
import { PASSIVE_NODE_MAP } from './game/data/passiveTree';
import {
  applyDeathXpPenalty,
  clearSavedProfile,
  computeAdjustedXp,
  computeDerivedStats,
  createStarterProfile,
  grantPlayerXp,
  loadCodex,
  loadProfile,
  saveCodex,
  saveProfile,
} from './game/progression';
import { CombatEngine } from './game/engine/CombatEngine';
import { sfx } from './game/audio';
import { TitleScreen } from './components/TitleScreen';
import { CampView } from './components/CampView';
import { CombatHud } from './components/CombatHud';
import { InventoryModal } from './components/InventoryModal';
import { PassiveTreeModal } from './components/PassiveTreeModal';
import { SkillLoadoutModal } from './components/SkillLoadoutModal';
import { WorldMapModal } from './components/WorldMapModal';
import { CodexModal } from './components/CodexModal';
import { ReliquaryModal } from './components/ReliquaryModal';
import {
  DeathOverlay,
  PauseOverlay,
  StageVictoryOverlay,
} from './components/CombatOverlays';

type ActiveOverlay =
  | 'NONE'
  | 'INVENTORY'
  | 'PASSIVE'
  | 'SKILLS'
  | 'MAP'
  | 'CODEX'
  | 'RELIQUARY'
  | 'PAUSE';

const INITIAL_HUD: HudSnapshot = {
  hp: 100,
  maxHp: 100,
  mana: 50,
  maxMana: 50,
  lowHpPulse: false,
  perfectDodgeTimer: 0,
  dodgeCooldownRemaining: 0,
  dodgeCooldownMax: 1.35,
  isDodging: false,
  skillCooldowns: {
    LMB: { remaining: 0, max: 0.42 },
    RMB: { remaining: 0, max: 0.78 },
    Q: { remaining: 0, max: 0.72 },
    E: { remaining: 0, max: 3.6 },
    R: { remaining: 0, max: 13 },
  },
  flasks: [
    { currentCharges: 45, maxCharges: 45, activeRemaining: 0 },
    { currentCharges: 40, maxCharges: 40, activeRemaining: 0 },
    { currentCharges: 40, maxCharges: 40, activeRemaining: 0 },
    { currentCharges: 40, maxCharges: 40, activeRemaining: 0 },
  ],
  killsInStage: 0,
  quotaInStage: 20,
  championsKilledInStage: 0,
  portalActive: false,
  bossInfo: null,
  activeBuffs: [],
  minimap: [],
  nearbyLootCount: 0,
  nearbyEventPrompt: null,
  riftState: null,
  statusWarning: null,
  combatLog: [],
};

function addCurrencies(
  base: CraftingCurrencies,
  delta: Partial<CraftingCurrencies>
): CraftingCurrencies {
  return {
    transmuteShards: base.transmuteShards + (delta.transmuteShards ?? 0),
    regalShards: base.regalShards + (delta.regalShards ?? 0),
    chaosShards: base.chaosShards + (delta.chaosShards ?? 0),
    bloodRelics: base.bloodRelics + (delta.bloodRelics ?? 0),
  };
}

function updateItemInProfile(
  prev: PlayerProfile,
  itemId: string,
  isEquipped: boolean,
  transform: (item: EquipmentItem) => EquipmentItem
): PlayerProfile | null {
  if (isEquipped) {
    const slot = (Object.keys(prev.equipment) as EquipSlot[]).find(
      (s) => prev.equipment[s]?.id === itemId
    );
    if (!slot) return null;
    const eq = prev.equipment[slot];
    if (!eq) return null;
    return {
      ...prev,
      equipment: { ...prev.equipment, [slot]: transform(eq) },
    };
  }
  const idx = prev.inventory.findIndex((i) => i.id === itemId);
  if (idx === -1) return null;
  const nextInv = [...prev.inventory];
  nextInv[idx] = transform(prev.inventory[idx]);
  return {
    ...prev,
    inventory: nextInv,
  };
}

export default function App() {
  const [savedSnapshot, setSavedSnapshot] = useState<PlayerProfile | null>(() => loadProfile());
  const [profile, setProfile] = useState<PlayerProfile>(
    () => loadProfile() ?? createStarterProfile()
  );
  const [codex, setCodex] = useState<AccountCodex>(() => loadCodex());
  const [activeWaystone, setActiveWaystone] = useState<WaystoneItem | null>(null);
  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const [overlay, setOverlay] = useState<ActiveOverlay>('NONE');
  const [combatSessionId, setCombatSessionId] = useState(0);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [deathSummary, setDeathSummary] = useState<DeathSummary | null>(null);
  const [victorySummary, setVictorySummary] = useState<StageVictorySummary | null>(null);
  const [levelUpBanner, setLevelUpBanner] = useState<number | null>(null);
  const [muted, setMuted] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<CombatEngine | null>(null);
  const profileRef = useRef<PlayerProfile>(profile);
  profileRef.current = profile;
  const activeWaystoneRef = useRef<WaystoneItem | null>(activeWaystone);
  activeWaystoneRef.current = activeWaystone;

  const stats = useMemo(() => computeDerivedStats(profile, codex), [profile, codex]);
  const statsRef = useRef(stats);
  statsRef.current = stats;

  // Auto-save profile whenever it changes outside title menu
  useEffect(() => {
    if (phase !== 'TITLE_MENU') {
      saveProfile(profile);
      setSavedSnapshot(profile);
    }
  }, [profile, phase]);

  // Persist account-wide Codex whenever it changes
  useEffect(() => {
    saveCodex(codex);
  }, [codex]);

  const recordCodexUnique = useCallback((uniqueName: string) => {
    setCodex((prev) =>
      prev.discoveredUniques.includes(uniqueName)
        ? prev
        : { ...prev, discoveredUniques: [...prev.discoveredUniques, uniqueName] }
    );
  }, []);

  const recordCodexBoss = useCallback((bossDefId: string) => {
    setCodex((prev) =>
      prev.defeatedBosses.includes(bossDefId)
        ? prev
        : { ...prev, defeatedBosses: [...prev.defeatedBosses, bossDefId] }
    );
  }, []);

  // Sync live derived stats, skill loadout & support runes into active CombatEngine
  useEffect(() => {
    if (engineRef.current && phase === 'PLAYING') {
      engineRef.current.updateStatsAndLoadout(
        stats,
        profile.skillLoadout,
        profile.skillSupports,
        profile.flasks
      );
    }
  }, [stats, profile.skillLoadout, profile.skillSupports, profile.flasks, phase]);

  // Pause CombatEngine whenever an overlay modal is open
  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setPaused(overlay !== 'NONE' || phase !== 'PLAYING');
    }
  }, [overlay, phase]);

  // Global hotkeys in SAFE_CAMP and C-key Codex shortcut in PLAYING
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase === 'SAFE_CAMP') {
        if (e.code === 'Escape') setOverlay('NONE');
        else if (e.code === 'KeyI') setOverlay((o) => (o === 'INVENTORY' ? 'NONE' : 'INVENTORY'));
        else if (e.code === 'KeyP') setOverlay((o) => (o === 'PASSIVE' ? 'NONE' : 'PASSIVE'));
        else if (e.code === 'KeyK') setOverlay((o) => (o === 'SKILLS' ? 'NONE' : 'SKILLS'));
        else if (e.code === 'KeyM') setOverlay((o) => (o === 'MAP' ? 'NONE' : 'MAP'));
        else if (e.code === 'KeyC') setOverlay((o) => (o === 'CODEX' ? 'NONE' : 'CODEX'));
      } else if (phase === 'PLAYING') {
        if (e.code === 'KeyC') {
          setOverlay((o) => (o === 'CODEX' ? 'NONE' : 'CODEX'));
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase]);

  const handleToggleMute = useCallback(() => {
    const next = sfx.toggleMute();
    setMuted(next);
  }, []);

  const showLevelUpToast = useCallback((newLv: number) => {
    sfx.play('levelUp');
    setLevelUpBanner(newLv);
    setTimeout(() => {
      setLevelUpBanner((cur) => (cur === newLv ? null : cur));
    }, 3200);
  }, []);

  // Mount & run CombatEngine when entering PLAYING phase
  useEffect(() => {
    if (phase !== 'PLAYING') {
      sfx.setLowHpFilter(false);
      if (engineRef.current) {
        engineRef.current.destroy();
        engineRef.current = null;
      }
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    const p = profileRef.current;
    const s = statsRef.current;
    const ws = activeWaystoneRef.current;

    const engine = new CombatEngine(
      canvas,
      ws ? ws.actId : p.currentAct,
      ws ? 'ACT_BOSS' : p.currentStage,
      s,
      p.skillLoadout,
      p.skillSupports,
      p.flasks,
      {
        onHudUpdate: (snapshot) => setHud(snapshot),
        onGainXp: (rawXp, zoneRecLevel) => {
          setProfile((prev) => {
            const adjusted = computeAdjustedXp(rawXp, prev.level, zoneRecLevel);
            const { updated, leveledUp, newLevel } = grantPlayerXp(prev, adjusted);
            if (leveledUp) {
              showLevelUpToast(newLevel);
            }
            return updated;
          });
        },
        onLootPicked: (loot) => {
          if (loot.item) {
            if (profileRef.current.inventory.length >= 28) {
              return false;
            }
            if (loot.item.rarity === 'UNIQUE') {
              recordCodexUnique(loot.item.name);
            }
            const pickedItem = loot.item;
            setProfile((prev) => ({
              ...prev,
              inventory: [pickedItem, ...prev.inventory],
            }));
            return true;
          }
          if (loot.waystone) {
            const pickedWs = loot.waystone;
            setProfile((prev) => ({
              ...prev,
              waystones: [pickedWs, ...prev.waystones],
            }));
            return true;
          }
          setProfile((prev) => {
            const nextCurrencies = loot.currency
              ? addCurrencies(prev.currencies, { [loot.currency.kind]: loot.currency.amount })
              : prev.currencies;
            return {
              ...prev,
              gold: prev.gold + (loot.gold ?? 0),
              currencies: nextCurrencies,
              chaosShards: nextCurrencies.chaosShards,
            };
          });
          return true;
        },
        onKillRecorded: (tier, bossDefId) => {
          if (bossDefId) {
            recordCodexBoss(bossDefId);
          }
          setProfile((prev) => ({
            ...prev,
            totalKills: prev.totalKills + 1,
            championsSlain:
              prev.championsSlain + (tier === 'CHAMPION' || tier === 'RARE' ? 1 : 0),
            bossesSlain:
              prev.bossesSlain + (tier === 'MID_BOSS' || tier === 'ACT_BOSS' ? 1 : 0),
          }));
        },
        onFlaskChargesSync: (charges) => {
          setProfile((prev) => ({
            ...prev,
            flasks: prev.flasks.map((f, i) => ({
              ...f,
              currentCharges: charges[i] ?? f.currentCharges,
            })),
          }));
        },
        onToggleOverlay: (panel) => {
          setOverlay((cur) => (cur === panel ? 'NONE' : panel));
        },
        onPlayerDeath: (rawSummary) => {
          sfx.setLowHpFilter(false);
          const cur = profileRef.current;
          const runWs = activeWaystoneRef.current;
          const { updated, xpLost, xpLostPct } = applyDeathXpPenalty(
            cur,
            rawSummary.actId,
            Boolean(runWs)
          );
          setProfile(updated);
          setDeathSummary({
            ...rawSummary,
            waystoneName: runWs?.name,
            xpLost,
            xpLostPct,
          });
          setOverlay('NONE');
          setPhase('DEAD');
        },
        onStageVictory: ({ bossName, bossDefId, xpBonus, goldBonus }) => {
          sfx.setLowHpFilter(false);
          if (bossDefId) {
            recordCodexBoss(bossDefId);
          }
          const cur = profileRef.current;
          const runWs = activeWaystoneRef.current;

          // Endgame Waystone victory flow
          if (runWs) {
            const act = getActById(runWs.actId);
            const adjustedXp = computeAdjustedXp(xpBonus, cur.level, act.recommendedLevel + runWs.tier);
            const { updated: xpProfile, leveledUp, newLevel } = grantPlayerXp(cur, adjustedXp);
            if (leveledUp) showLevelUpToast(newLevel);

            const rewardWs = generateWaystone(Math.min(10, runWs.tier + 1));
            setProfile({
              ...xpProfile,
              gold: xpProfile.gold + goldBonus,
              waystones: [rewardWs, ...xpProfile.waystones],
            });
            setCodex((prev) => ({
              ...prev,
              reliquaryClears: prev.reliquaryClears + 1,
              highestWaystoneTier: Math.max(prev.highestWaystoneTier, runWs.tier),
            }));
            setVictorySummary({
              actId: runWs.actId,
              stage: 'ACT_BOSS',
              waystoneName: runWs.name,
              waystoneTier: runWs.tier,
              bossName,
              xpGained: adjustedXp,
              goldGained: goldBonus,
            });
            setOverlay('NONE');
            setPhase('STAGE_VICTORY');
            return;
          }

          // Standard 10-Act Campaign victory flow
          const act = getActById(cur.currentAct);
          const stageKey = getStageKey(cur.currentAct, cur.currentStage);
          const alreadyCleared = cur.progress.clearedStages.includes(stageKey);
          const nextCleared = alreadyCleared
            ? cur.progress.clearedStages
            : [...cur.progress.clearedStages, stageKey];

          let nextActUnlocked: number | undefined;
          let highestAct = cur.progress.highestActUnlocked;
          let curseTriggered: { label: string; resPenalty: number } | null = null;
          let act5CurseActive = cur.progress.act5CurseActive;
          let act9CurseActive = cur.progress.act9CurseActive;
          let reliquaryUnlocked = cur.progress.reliquaryUnlocked;
          let reliquaryNewlyUnlocked = false;
          let bonusWaystones = cur.waystones;

          if (cur.currentStage === 'ACT_BOSS') {
            if (cur.currentAct < 10 && highestAct < cur.currentAct + 1) {
              highestAct = cur.currentAct + 1;
              nextActUnlocked = highestAct;
            }
            if (cur.currentAct === 5 && !act5CurseActive && act.curseAfterClear) {
              act5CurseActive = true;
              curseTriggered = act.curseAfterClear;
            }
            if (cur.currentAct === 9 && !act9CurseActive && act.curseAfterClear) {
              act9CurseActive = true;
              curseTriggered = act.curseAfterClear;
            }
            if (cur.currentAct === 10 && !reliquaryUnlocked) {
              reliquaryUnlocked = true;
              reliquaryNewlyUnlocked = true;
              bonusWaystones = [generateWaystone(1), ...cur.waystones];
            }
          }

          const adjustedXp = computeAdjustedXp(xpBonus, cur.level, act.recommendedLevel);
          const { updated: xpProfile, leveledUp, newLevel } = grantPlayerXp(cur, adjustedXp);
          if (leveledUp) showLevelUpToast(newLevel);

          setProfile({
            ...xpProfile,
            gold: xpProfile.gold + goldBonus,
            waystones: bonusWaystones,
            progress: {
              highestActUnlocked: highestAct,
              clearedStages: nextCleared,
              act5CurseActive,
              act9CurseActive,
              reliquaryUnlocked,
            },
          });

          setVictorySummary({
            actId: cur.currentAct,
            stage: cur.currentStage,
            bossName,
            xpGained: adjustedXp,
            goldGained: goldBonus,
            nextActUnlocked,
            curseTriggered,
            campaignComplete: cur.currentAct === 10 && cur.currentStage === 'ACT_BOSS',
            reliquaryNewlyUnlocked,
          });
          setOverlay('NONE');
          setPhase('STAGE_VICTORY');
        },
      },
      ws
    );

    engineRef.current = engine;
    engine.start();

    return () => {
      sfx.setLowHpFilter(false);
      engine.destroy();
      engineRef.current = null;
    };
  }, [phase, combatSessionId, showLevelUpToast, recordCodexUnique, recordCodexBoss]);

  // ==================== NAVIGATION & DEPLOY ACTIONS ====================

  const startNewGame = () => {
    clearSavedProfile();
    const fresh = createStarterProfile();
    saveProfile(fresh);
    setProfile(fresh);
    setSavedSnapshot(fresh);
    setActiveWaystone(null);
    setOverlay('NONE');
    setPhase('SAFE_CAMP');
  };

  const continueSavedGame = () => {
    const loaded = loadProfile() ?? profile;
    setProfile(loaded);
    setActiveWaystone(null);
    setOverlay('NONE');
    setPhase('SAFE_CAMP');
  };

  const deployToCombat = (targetAct?: number, targetStage?: ActStageType) => {
    setActiveWaystone(null);
    activeWaystoneRef.current = null;
    setProfile((prev) => ({
      ...prev,
      currentAct: targetAct ?? prev.currentAct,
      currentStage: targetStage ?? prev.currentStage,
      flasks: prev.flasks.map((f) => ({ ...f, currentCharges: f.maxCharges })),
    }));
    const actId = targetAct ?? profile.currentAct;
    const st = targetStage ?? profile.currentStage;
    setHud({ ...INITIAL_HUD, quotaInStage: getStageQuota(actId, st) });
    setDeathSummary(null);
    setVictorySummary(null);
    setOverlay('NONE');
    setCombatSessionId((n) => n + 1);
    setPhase('PLAYING');
  };

  const handleLaunchWaystone = (waystone: WaystoneItem) => {
    setProfile((prev) => ({
      ...prev,
      waystones: prev.waystones.filter((w) => w.id !== waystone.id),
      flasks: prev.flasks.map((f) => ({ ...f, currentCharges: f.maxCharges })),
    }));
    setActiveWaystone(waystone);
    activeWaystoneRef.current = waystone;
    setHud({ ...INITIAL_HUD, quotaInStage: 1 });
    setDeathSummary(null);
    setVictorySummary(null);
    setOverlay('NONE');
    setCombatSessionId((n) => n + 1);
    setPhase('PLAYING');
  };

  const handleForgeWaystone = (tier: number) => {
    const costGold = 180 + tier * 60;
    setProfile((prev) => {
      if (!prev.progress.reliquaryUnlocked) return prev;
      if (prev.gold < costGold || prev.currencies.chaosShards < 1) return prev;
      const nextCurrencies = addCurrencies(prev.currencies, { chaosShards: -1 });
      sfx.play('lootRare');
      return {
        ...prev,
        gold: prev.gold - costGold,
        currencies: nextCurrencies,
        chaosShards: nextCurrencies.chaosShards,
        waystones: [generateWaystone(tier), ...prev.waystones],
      };
    });
  };

  const returnToCamp = () => {
    setActiveWaystone(null);
    activeWaystoneRef.current = null;
    setProfile((prev) => ({
      ...prev,
      flasks: prev.flasks.map((f) => ({ ...f, currentCharges: f.maxCharges })),
    }));
    setDeathSummary(null);
    setVictorySummary(null);
    setOverlay('NONE');
    setPhase('SAFE_CAMP');
  };

  const advanceToNextStage = () => {
    const idx = STAGE_ORDER.indexOf(profile.currentStage);
    if (idx < STAGE_ORDER.length - 1) {
      deployToCombat(profile.currentAct, STAGE_ORDER[idx + 1]);
    } else if (profile.currentAct < 10) {
      deployToCombat(profile.currentAct + 1, 'OUTSKIRTS');
    } else {
      returnToCamp();
    }
  };

  // ==================== EQUIPMENT & 4-TIER CRAFTING ACTIONS ====================

  const handleEquip = (itemId: string) => {
    setProfile((prev) => {
      const idx = prev.inventory.findIndex((i) => i.id === itemId);
      if (idx === -1) return prev;
      const item = prev.inventory[idx];
      if (item.requiredLevel > prev.level) return prev;
      const currentlyEquipped = prev.equipment[item.slot];
      const nextInv = [...prev.inventory];
      nextInv.splice(idx, 1);
      if (currentlyEquipped) {
        nextInv.unshift(currentlyEquipped);
      }
      return {
        ...prev,
        equipment: { ...prev.equipment, [item.slot]: item },
        inventory: nextInv,
      };
    });
  };

  const handleUnequip = (slot: EquipSlot) => {
    setProfile((prev) => {
      const eq = prev.equipment[slot];
      if (!eq || prev.inventory.length >= 28) return prev;
      return {
        ...prev,
        equipment: { ...prev.equipment, [slot]: null },
        inventory: [eq, ...prev.inventory],
      };
    });
  };

  const handleSalvage = (itemId: string) => {
    setProfile((prev) => {
      const item = prev.inventory.find((i) => i.id === itemId);
      if (!item) return prev;
      const reward = getSalvageReward(item);
      const nextCurrencies = addCurrencies(prev.currencies, reward.currencies);
      return {
        ...prev,
        gold: prev.gold + reward.gold,
        currencies: nextCurrencies,
        chaosShards: nextCurrencies.chaosShards,
        inventory: prev.inventory.filter((i) => i.id !== itemId),
      };
    });
  };

  const handleBulkSalvageLow = () => {
    setProfile((prev) => {
      let goldAdd = 0;
      let nextCurrencies = { ...prev.currencies };
      const kept = prev.inventory.filter((item) => {
        if (item.rarity === 'NORMAL' || item.rarity === 'MAGIC') {
          const r = getSalvageReward(item);
          goldAdd += r.gold;
          nextCurrencies = addCurrencies(nextCurrencies, r.currencies);
          return false;
        }
        return true;
      });
      return {
        ...prev,
        gold: prev.gold + goldAdd,
        currencies: nextCurrencies,
        chaosShards: nextCurrencies.chaosShards,
        inventory: kept,
      };
    });
  };

  const handleTransmute = (itemId: string, isEquipped: boolean) => {
    setProfile((prev) => {
      if (prev.currencies.transmuteShards < 1) return prev;
      const updated = updateItemInProfile(prev, itemId, isEquipped, (it) =>
        it.corrupted || (it.rarity !== 'NORMAL' && it.rarity !== 'MAGIC')
          ? it
          : craftTransmuteItem(it)
      );
      if (!updated) return prev;
      sfx.play('buff');
      const nextCurrencies = addCurrencies(prev.currencies, { transmuteShards: -1 });
      return {
        ...updated,
        currencies: nextCurrencies,
        chaosShards: nextCurrencies.chaosShards,
      };
    });
  };

  const handleRegal = (itemId: string, isEquipped: boolean) => {
    setProfile((prev) => {
      if (prev.currencies.regalShards < 1) return prev;
      const updated = updateItemInProfile(prev, itemId, isEquipped, (it) =>
        it.corrupted || it.rarity !== 'MAGIC' ? it : craftRegalItem(it)
      );
      if (!updated) return prev;
      sfx.play('buff');
      const nextCurrencies = addCurrencies(prev.currencies, { regalShards: -1 });
      return {
        ...updated,
        currencies: nextCurrencies,
        chaosShards: nextCurrencies.chaosShards,
      };
    });
  };

  const handleChaosReforge = (itemId: string, isEquipped: boolean) => {
    setProfile((prev) => {
      if (prev.currencies.chaosShards < 1) return prev;
      const updated = updateItemInProfile(prev, itemId, isEquipped, (it) =>
        it.corrupted || it.rarity !== 'RARE' ? it : reforgeRareItem(it)
      );
      if (!updated) return prev;
      sfx.play('buff');
      const nextCurrencies = addCurrencies(prev.currencies, { chaosShards: -1 });
      return {
        ...updated,
        currencies: nextCurrencies,
        chaosShards: nextCurrencies.chaosShards,
      };
    });
  };

  const handleBenchCraft = (
    itemId: string,
    isEquipped: boolean,
    optionId: BenchCraftOptionId
  ) => {
    setProfile((prev) => {
      if (prev.currencies.chaosShards < 1) return prev;
      const updated = updateItemInProfile(prev, itemId, isEquipped, (it) =>
        it.corrupted || it.rarity !== 'RARE' ? it : benchCraftItem(it, optionId)
      );
      if (!updated) return prev;
      sfx.play('buff');
      const nextCurrencies = addCurrencies(prev.currencies, { chaosShards: -1 });
      return {
        ...updated,
        currencies: nextCurrencies,
        chaosShards: nextCurrencies.chaosShards,
      };
    });
  };

  const handleBloodCorrupt = (
    itemId: string,
    isEquipped: boolean
  ): { outcome: 'TRANSCENDENT' | 'EMPOWERS' | 'BRICKED'; message: string } | null => {
    const cur = profileRef.current;
    if (cur.currencies.bloodRelics < 1) return null;

    let target: EquipmentItem | null = null;
    if (isEquipped) {
      const slot = (Object.keys(cur.equipment) as EquipSlot[]).find(
        (s) => cur.equipment[s]?.id === itemId
      );
      target = slot ? cur.equipment[slot] : null;
    } else {
      target = cur.inventory.find((i) => i.id === itemId) ?? null;
    }
    if (!target || target.corrupted || (target.rarity !== 'RARE' && target.rarity !== 'UNIQUE')) {
      return null;
    }

    const res = corruptItemAtBloodAltar(target);
    sfx.play(res.outcome === 'BRICKED' ? 'corruptBrick' : 'corruptSuccess');

    setProfile((prev) => {
      const updated = updateItemInProfile(prev, itemId, isEquipped, () => res.item);
      if (!updated) return prev;
      const nextCurrencies = addCurrencies(prev.currencies, { bloodRelics: -1 });
      return {
        ...updated,
        currencies: nextCurrencies,
        chaosShards: nextCurrencies.chaosShards,
      };
    });

    return { outcome: res.outcome, message: res.message };
  };

  // ==================== PASSIVE TREE, SKILLS & FLASKS ====================

  const handleUnlockNode = (nodeId: string) => {
    setProfile((prev) => {
      if (prev.passivePoints <= 0) return prev;
      if (prev.unlockedNodes.includes(nodeId)) return prev;
      const node = PASSIVE_NODE_MAP[nodeId];
      if (!node) return prev;
      const connected = node.neighbors.some((n) => prev.unlockedNodes.includes(n));
      if (!connected) return prev;
      sfx.play('buff');
      return {
        ...prev,
        passivePoints: prev.passivePoints - 1,
        unlockedNodes: [...prev.unlockedNodes, nodeId],
      };
    });
  };

  const handleResetTree = () => {
    setProfile((prev) => {
      const refunded = prev.unlockedNodes.length - 1;
      if (refunded <= 0) return prev;
      const cost = Math.max(40, refunded * 35);
      if (prev.gold < cost) return prev;
      return {
        ...prev,
        gold: prev.gold - cost,
        passivePoints: prev.passivePoints + refunded,
        unlockedNodes: ['origin'],
      };
    });
  };

  const handleAssignSkill = (slot: SkillSlotKey, skillId: SkillId) => {
    setProfile((prev) => ({
      ...prev,
      skillLoadout: { ...prev.skillLoadout, [slot]: skillId },
    }));
  };

  const handleToggleSupportRune = (slot: SkillSlotKey, runeId: SupportRuneId) => {
    setProfile((prev) => {
      const current = prev.skillSupports[slot] ?? [];
      let next: SupportRuneId[];
      if (current.includes(runeId)) {
        next = current.filter((r) => r !== runeId);
      } else if (current.length < 2) {
        next = [...current, runeId];
      } else {
        next = [current[1], runeId];
      }
      sfx.play('buff');
      return {
        ...prev,
        skillSupports: { ...prev.skillSupports, [slot]: next },
      };
    });
  };

  const handleUpgradeFlasks = () => {
    setProfile((prev) => {
      const curTier = prev.flasks[0]?.tier ?? 1;
      const maxAllowed = Math.min(10, prev.progress.highestActUnlocked);
      if (curTier >= maxAllowed) return prev;
      const cost = curTier * 85;
      if (prev.gold < cost) return prev;
      sfx.play('flask');
      return {
        ...prev,
        gold: prev.gold - cost,
        flasks: createFlasksForAct(curTier + 1),
      };
    });
  };

  const activeAct = getActById(activeWaystone ? activeWaystone.actId : profile.currentAct);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0B0A0D] text-[#E6E0D4]">
      {/* TITLE SCREEN */}
      {phase === 'TITLE_MENU' && (
        <TitleScreen
          savedProfile={savedSnapshot}
          muted={muted}
          onToggleMute={handleToggleMute}
          onContinue={continueSavedGame}
          onNewGame={startNewGame}
        />
      )}

      {/* SAFE CAMP / WAYPOINT */}
      {phase === 'SAFE_CAMP' && (
        <CampView
          profile={profile}
          stats={stats}
          codex={codex}
          muted={muted}
          onToggleMute={handleToggleMute}
          onDeploy={() => deployToCombat()}
          onUpgradeFlasks={handleUpgradeFlasks}
          onOpenPanel={(p) => setOverlay(p)}
          onReturnTitle={() => setPhase('TITLE_MENU')}
        />
      )}

      {/* REAL-TIME 2D CANVAS COMBAT ARENA */}
      {(phase === 'PLAYING' || phase === 'DEAD' || phase === 'STAGE_VICTORY') && (
        <div className="relative h-full w-full">
          <canvas ref={canvasRef} className="block h-full w-full cursor-crosshair" />

          <CombatHud
            act={activeAct}
            stage={activeWaystone ? 'ACT_BOSS' : profile.currentStage}
            waystone={activeWaystone}
            profile={profile}
            stats={stats}
            hud={hud}
            muted={muted}
            onToggleMute={handleToggleMute}
            onUseFlask={(idx) => engineRef.current?.triggerFlask(idx)}
            onUseSkill={(slot) => engineRef.current?.triggerSkillSlot(slot)}
            onDodge={() => engineRef.current?.triggerDodge()}
            onPickupLoot={() => engineRef.current?.interactOrPickup()}
            onEnterPortal={() => engineRef.current?.enterPortalIfReady()}
            onOpenPanel={(p) => setOverlay((cur) => (cur === p ? 'NONE' : p))}
          />

          {/* Level Up Notification Banner */}
          {levelUpBanner !== null && (
            <div className="pointer-events-none fixed top-24 left-1/2 -translate-x-1/2 z-30 bg-[#1B1510]/95 border border-[#C89B3C] px-6 py-3 text-center">
              <div className="font-display text-base font-semibold text-[#F5C453]">
                레벨 상승 — Lv.{levelUpBanner}
              </div>
              <div className="text-xs text-[#E6E0D4] mt-0.5">
                패시브 포인트 +1 획득 (P 키로 패시브 트리를 열어 투자하세요)
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODALS & OVERLAYS */}
      {overlay === 'INVENTORY' && (
        <InventoryModal
          profile={profile}
          stats={stats}
          codex={codex}
          onEquip={handleEquip}
          onUnequip={handleUnequip}
          onSalvage={handleSalvage}
          onBulkSalvageLow={handleBulkSalvageLow}
          onTransmute={handleTransmute}
          onRegal={handleRegal}
          onChaosReforge={handleChaosReforge}
          onBenchCraft={handleBenchCraft}
          onBloodCorrupt={handleBloodCorrupt}
          onClose={() => setOverlay('NONE')}
        />
      )}

      {overlay === 'PASSIVE' && (
        <PassiveTreeModal
          profile={profile}
          canReset={phase === 'SAFE_CAMP'}
          onUnlockNode={handleUnlockNode}
          onResetTree={handleResetTree}
          onClose={() => setOverlay('NONE')}
        />
      )}

      {overlay === 'SKILLS' && (
        <SkillLoadoutModal
          profile={profile}
          stats={stats}
          onAssignSkill={handleAssignSkill}
          onToggleSupportRune={handleToggleSupportRune}
          onClose={() => setOverlay('NONE')}
        />
      )}

      {overlay === 'MAP' && (
        <WorldMapModal
          profile={profile}
          onSelectDestination={(actId, st) => deployToCombat(actId, st)}
          onClose={() => setOverlay('NONE')}
        />
      )}

      {overlay === 'CODEX' && (
        <CodexModal codex={codex} onClose={() => setOverlay('NONE')} />
      )}

      {overlay === 'RELIQUARY' && (
        <ReliquaryModal
          profile={profile}
          codex={codex}
          onForgeWaystone={handleForgeWaystone}
          onLaunchWaystone={handleLaunchWaystone}
          onClose={() => setOverlay('NONE')}
        />
      )}

      {overlay === 'PAUSE' && phase === 'PLAYING' && (
        <PauseOverlay
          actId={activeAct.id}
          waystoneName={activeWaystone?.name}
          onResume={() => setOverlay('NONE')}
          onReturnCamp={returnToCamp}
          onReturnTitle={() => {
            setActiveWaystone(null);
            setOverlay('NONE');
            setPhase('TITLE_MENU');
          }}
        />
      )}

      {phase === 'DEAD' && deathSummary && (
        <DeathOverlay
          summary={deathSummary}
          profile={profile}
          stats={stats}
          onRespawnCamp={returnToCamp}
          onRetryStage={() => deployToCombat()}
        />
      )}

      {phase === 'STAGE_VICTORY' && victorySummary && (
        <StageVictoryOverlay
          summary={victorySummary}
          onAdvanceNext={advanceToNextStage}
          onReturnCamp={returnToCamp}
        />
      )}
    </div>
  );
}
