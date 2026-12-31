import React, { useMemo, useState } from 'react';
import { PassiveNode, PlayerProfile } from '../game/types';
import { PASSIVE_NODES, PASSIVE_NODE_MAP } from '../game/data/passiveTree';
import { RotateCcw, X } from 'lucide-react';

interface PassiveTreeModalProps {
  profile: PlayerProfile;
  canReset: boolean;
  onUnlockNode: (nodeId: string) => void;
  onResetTree: () => void;
  onClose: () => void;
}

const VIEW_W = 1200;
const VIEW_H = 920;
const CENTER_X = 600;
const CENTER_Y = 500;

export const PassiveTreeModal: React.FC<PassiveTreeModalProps> = ({
  profile,
  canReset,
  onUnlockNode,
  onResetTree,
  onClose,
}) => {
  const [hovered, setHovered] = useState<PassiveNode | null>(PASSIVE_NODE_MAP['origin']);
  const unlockedSet = useMemo(() => new Set(profile.unlockedNodes), [profile.unlockedNodes]);

  const edges = useMemo(() => {
    const seen = new Set<string>();
    const list: { from: PassiveNode; to: PassiveNode; active: boolean; reachable: boolean }[] = [];
    for (const node of PASSIVE_NODES) {
      for (const nbId of node.neighbors) {
        const key = [node.id, nbId].sort().join('--');
        if (seen.has(key)) continue;
        seen.add(key);
        const nb = PASSIVE_NODE_MAP[nbId];
        if (!nb) continue;
        const a = unlockedSet.has(node.id);
        const b = unlockedSet.has(nb.id);
        list.push({
          from: node,
          to: nb,
          active: a && b,
          reachable: a !== b,
        });
      }
    }
    return list;
  }, [unlockedSet]);

  const isReachable = (node: PassiveNode): boolean => {
    if (unlockedSet.has(node.id)) return false;
    return node.neighbors.some((n) => unlockedSet.has(n));
  };

  const resetCost = Math.max(40, (profile.unlockedNodes.length - 1) * 35);

  return (
    <div className="fixed inset-0 z-40 bg-black/80 flex items-center justify-center p-4">
      <div className="w-full max-w-6xl h-[90vh] bg-[#0F0C14] border border-[#3B3348] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#2E2836]">
          <div className="flex items-baseline gap-4">
            <h2 className="font-display text-lg font-semibold text-[#F3EDE2]">
              패시브 스킬 트리
            </h2>
            <span className="text-xs font-mono-num text-[#C89B3C]">
              남은 포인트: {profile.passivePoints}
            </span>
            <span className="hidden md:inline text-xs text-[#9E9589]">
              상단: 지능/원소 · 좌하단: 힘/생존 · 우하단: 민첩/치명타
            </span>
          </div>
          <div className="flex items-center gap-2">
            {canReset && profile.unlockedNodes.length > 1 && (
              <button
                type="button"
                disabled={profile.gold < resetCost}
                onClick={onResetTree}
                className="px-3 py-1.5 border border-[#4E3C25] bg-[#1C1611] text-xs text-[#F5D28A] hover:bg-[#2A2016] disabled:opacity-40 flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>초기화 ({resetCost} 골드)</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 border border-[#2E2836] text-xs text-[#C2B9AC] hover:text-white hover:border-[#C89B3C] flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>닫기 [P]</span>
            </button>
          </div>
        </div>

        {/* Interactive Constellation Graph + Inspector */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
          {/* SVG Graph Canvas */}
          <div className="flex-1 min-h-[260px] relative overflow-auto bg-[#0A080E] flex items-center justify-center p-2">
            <svg
              viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
              className="w-full h-full max-h-[760px] select-none"
            >
              {/* Subtle branch labels */}
              <text
                x={CENTER_X}
                y={30}
                textAnchor="middle"
                fill="#5B82C4"
                fontSize="14"
                fontWeight="600"
              >
                비전 · 원소 · 마나 (지능)
              </text>
              <text
                x={140}
                y={890}
                textAnchor="middle"
                fill="#C85555"
                fontSize="14"
                fontWeight="600"
              >
                강철 · 생명력 · 물리 (힘)
              </text>
              <text
                x={1060}
                y={890}
                textAnchor="middle"
                fill="#5CB87A"
                fontSize="14"
                fontWeight="600"
              >
                질풍 · 치명타 · 회피 (민첩)
              </text>

              {/* Edges */}
              {edges.map((e, i) => (
                <line
                  key={i}
                  x1={CENTER_X + e.from.x}
                  y1={CENTER_Y + e.from.y}
                  x2={CENTER_X + e.to.x}
                  y2={CENTER_Y + e.to.y}
                  stroke={e.active ? '#C89B3C' : e.reachable ? '#6D5B47' : '#262030'}
                  strokeWidth={e.active ? 3 : 1.8}
                  strokeDasharray={e.reachable && !e.active ? '5 4' : undefined}
                />
              ))}

              {/* Nodes */}
              {PASSIVE_NODES.map((node) => {
                const unlocked = unlockedSet.has(node.id);
                const reachable = isReachable(node);
                const canClick = reachable && profile.passivePoints > 0;
                const radius =
                  node.kind === 'KEYSTONE'
                    ? 24
                    : node.kind === 'START'
                    ? 22
                    : node.kind === 'NOTABLE'
                    ? 17
                    : 12;

                const branchColor =
                  node.branch === 'STR'
                    ? '#DC2626'
                    : node.branch === 'DEX'
                    ? '#22C55E'
                    : node.branch === 'INT'
                    ? '#3B82F6'
                    : '#C89B3C';

                return (
                  <g
                    key={node.id}
                    transform={`translate(${CENTER_X + node.x}, ${CENTER_Y + node.y})`}
                    onMouseEnter={() => setHovered(node)}
                    onClick={() => {
                      setHovered(node);
                      if (canClick) onUnlockNode(node.id);
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    {canClick && (
                      <circle
                        r={radius + 6}
                        fill="none"
                        stroke="#FACC15"
                        strokeWidth={1.5}
                        opacity={0.7}
                      />
                    )}
                    <circle
                      r={radius}
                      fill={unlocked ? '#2C2214' : '#14111B'}
                      stroke={
                        unlocked
                          ? '#F5C453'
                          : canClick
                          ? '#C89B3C'
                          : hovered?.id === node.id
                          ? '#E6E0D4'
                          : '#3B3249'
                      }
                      strokeWidth={node.kind === 'KEYSTONE' ? 3 : unlocked ? 2.5 : 1.6}
                    />
                    <circle
                      r={radius * 0.48}
                      fill={unlocked ? '#FACC15' : branchColor}
                      opacity={unlocked ? 1 : reachable ? 0.8 : 0.35}
                    />
                    {(node.kind === 'KEYSTONE' || node.kind === 'NOTABLE' || node.kind === 'START') && (
                      <text
                        y={radius + 14}
                        textAnchor="middle"
                        fill={unlocked ? '#F5ECD9' : '#9E9589'}
                        fontSize={node.kind === 'KEYSTONE' ? '11.5' : '10.5'}
                        fontWeight={node.kind === 'KEYSTONE' ? '700' : '500'}
                      >
                        {node.name.replace('키스톤: ', '')}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Right Node Inspector */}
          <div className="w-full lg:w-80 max-h-[38vh] lg:max-h-none overflow-y-auto border-t lg:border-t-0 lg:border-l border-[#2E2836] bg-[#131018] p-5 flex flex-col justify-between gap-4">
            {hovered ? (
              <div className="space-y-4">
                <div>
                  <div className="text-[11px] text-[#9E9589]">
                    {hovered.kind === 'KEYSTONE'
                      ? '핵심 키스톤 (빌드 규칙 변경)'
                      : hovered.kind === 'NOTABLE'
                      ? '주요 패시브 노드'
                      : hovered.kind === 'START'
                      ? '출발점'
                      : '일반 패시브 노드'}
                  </div>
                  <h3 className="font-display text-base font-semibold text-[#F5C453] mt-1">
                    {hovered.name}
                  </h3>
                </div>

                <p className="text-xs text-[#E6E0D4] leading-relaxed">{hovered.description}</p>

                <div className="pt-3 border-t border-[#2E2836] text-xs">
                  {unlockedSet.has(hovered.id) ? (
                    <span className="text-[#86EFAC]">이미 활성화됨</span>
                  ) : isReachable(hovered) ? (
                    profile.passivePoints > 0 ? (
                      <button
                        type="button"
                        onClick={() => onUnlockNode(hovered.id)}
                        className="w-full py-2.5 bg-[#C89B3C] text-[#0B0A0D] font-semibold hover:bg-[#D8AD4E] cursor-pointer"
                      >
                        포인트 1점 투자하여 해금
                      </button>
                    ) : (
                      <span className="text-[#FCA5A5]">
                        남은 패시브 포인트가 없습니다 (레벨업 시 1점 획득)
                      </span>
                    )
                  ) : (
                    <span className="text-[#9E9589]">
                      연결된 인접 노드를 먼저 해금해야 투자할 수 있습니다.
                    </span>
                  )}
                </div>
              </div>
            ) : null}

            <div className="pt-4 border-t border-[#2E2836] text-[11px] text-[#9E9589] space-y-1">
              <div>활성화된 노드: {profile.unlockedNodes.length} / {PASSIVE_NODES.length}</div>
              <div>거점에서는 골드를 소모해 언제든 패시브를 초기화하고 새로운 빌드를 시험할 수 있습니다.</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
