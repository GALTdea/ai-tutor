"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  FactorTreeNode,
  isPrimeNumber,
  NodeTreeBoardState,
  NodeTreeBuilderStage,
} from "@/lib/cartridge/schema";
import { inspectFactorTree, RefereeResult } from "@/lib/cartridge/referee";
import { SceneHeader } from "@/components/visuals";
import { resolveVisualPack } from "@/components/visualPacks";
import {
  AlertTriangle,
  CheckCircle2,
  GitBranch,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";

export interface NodeTreeBuilderSceneProps {
  stage: NodeTreeBuilderStage;
  board: NodeTreeBoardState;
  referee: RefereeResult;
  hasCheckedBoard?: boolean;
  update: (u: Partial<NodeTreeBoardState>) => void;
  onAction: (summary: string) => void;
}

function getFactorPairs(n: number): Array<[number, number]> {
  const pairs: Array<[number, number]> = [];
  for (let a = 2; a * a <= n; a++) {
    if (n % a === 0) {
      pairs.push([a, n / a]);
    }
  }
  return pairs;
}

export function NodeTreeBuilderScene({
  stage,
  board,
  referee,
  hasCheckedBoard = false,
  update,
  onAction,
}: NodeTreeBuilderSceneProps) {
  const { config, theme } = stage;
  const pack = resolveVisualPack(theme);

  const resetBoard = () => {
    if (config.layoutMode === "FACTOR_TREE") {
      update({
        nodes: { root: { id: "root", value: config.rootValue } },
        rootId: "root",
        selectedNodeId: "root",
        showTreeHint: false,
      });
      onAction(`Reset ${config.treeLabel} back to ${config.rootValue}`);
      return;
    }

    update({
      conceptParents: {},
      selectedNodeId: null,
      showTreeHint: false,
    });
    onAction(`Reset ${config.treeLabel}`);
  };

  return (
    <div className="w-full max-w-5xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SceneHeader
          emoji={theme.badgeEmoji}
          title={stage.title}
          subtitle={stage.subtitle}
        />

        <div className="flex items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-black ${pack.accentPillClass}`}
          >
            {theme.badgeEmoji} {theme.badgeLabel}
          </span>
          <button
            type="button"
            onClick={resetBoard}
            className="flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold text-slate-600 tactile-card hover:bg-slate-50 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      <div className={`p-5 md:p-6 space-y-5 tactile-card ${pack.boardContainerClass}`}>
        {hasCheckedBoard && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            {referee.activeMisconception ? (
              <div className="flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-black text-rose-800">
                <AlertTriangle className="h-4 w-4 text-rose-600" />
                <span>{referee.activeMisconception.coachNote}</span>
              </div>
            ) : referee.boardGoalReached ? (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-black text-emerald-800">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span>Tree complete! Answer Coach&apos;s question below.</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-black text-amber-800">
                <Sparkles className="h-4 w-4 text-amber-600" />
                <span>Keep branching — check every bottom leaf!</span>
              </div>
            )}
          </div>
        )}

        {config.layoutMode === "FACTOR_TREE" ? (
          <FactorTreeView
            stage={stage}
            board={board}
            pack={pack}
            update={update}
            onAction={onAction}
          />
        ) : (
          <ConceptTreeView
            stage={stage}
            board={board}
            pack={pack}
            update={update}
            onAction={onAction}
          />
        )}
      </div>
    </div>
  );
}

function FactorTreeView({
  stage,
  board,
  pack,
  update,
  onAction,
}: {
  stage: NodeTreeBuilderStage;
  board: NodeTreeBoardState;
  pack: ReturnType<typeof resolveVisualPack>;
  update: (u: Partial<NodeTreeBoardState>) => void;
  onAction: (summary: string) => void;
}) {
  if (stage.config.layoutMode !== "FACTOR_TREE") return null;

  const { leaves } = inspectFactorTree(board);
  const selectedNode = board.selectedNodeId
    ? board.nodes[board.selectedNodeId]
    : undefined;
  const factorPairs =
    selectedNode && !selectedNode.children && !isPrimeNumber(selectedNode.value)
      ? getFactorPairs(selectedNode.value)
      : [];

  const splitNode = (nodeId: string, a: number, b: number) => {
    const target = board.nodes[nodeId];
    if (!target || target.children) return;
    const leftId = `${nodeId}-L`;
    const rightId = `${nodeId}-R`;
    const updatedNodes: Record<string, FactorTreeNode> = {
      ...board.nodes,
      [nodeId]: { ...target, children: [leftId, rightId] },
      [leftId]: { id: leftId, value: a },
      [rightId]: { id: rightId, value: b },
    };

    // Auto-select the next composite child if one exists for quick tablet flow
    const nextComposite = !isPrimeNumber(a)
      ? leftId
      : !isPrimeNumber(b)
      ? rightId
      : null;

    update({
      nodes: updatedNodes,
      selectedNodeId: nextComposite,
    });
    onAction(`Split ${target.value} into ${a} × ${b}`);
  };

  const collapseBranch = (nodeId: string) => {
    const target = board.nodes[nodeId];
    if (!target || !target.children) return;

    const toDelete = new Set<string>();
    const collectDescendants = (id: string) => {
      const n = board.nodes[id];
      if (!n?.children) return;
      for (const childId of n.children) {
        toDelete.add(childId);
        collectDescendants(childId);
      }
    };
    collectDescendants(nodeId);

    const updatedNodes: Record<string, FactorTreeNode> = {};
    for (const [id, n] of Object.entries(board.nodes)) {
      if (toDelete.has(id)) continue;
      if (id === nodeId) {
        updatedNodes[id] = { id: n.id, value: n.value };
      } else {
        updatedNodes[id] = n;
      }
    }

    update({
      nodes: updatedNodes,
      selectedNodeId: nodeId,
    });
    onAction(`Collapsed branch under ${target.value}`);
  };

  const renderBranch = (nodeId: string): React.ReactNode => {
    const node = board.nodes[nodeId];
    if (!node) return null;
    const isLeaf = !node.children;
    const isPrime = isPrimeNumber(node.value);
    const isSelected = board.selectedNodeId === nodeId;
    const needsSplitHint = board.showTreeHint && isLeaf && !isPrime;

    return (
      <div key={nodeId} className="flex flex-col items-center">
        <div className="relative flex items-center gap-1">
          <motion.button
            layout
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              if (!isLeaf) {
                collapseBranch(nodeId);
              } else if (!isPrime) {
                update({ selectedNodeId: isSelected ? null : nodeId });
              }
            }}
            className={`relative flex h-12 min-w-[3.25rem] items-center justify-center rounded-2xl px-3.5 text-base font-black transition-all ${
              isLeaf && isPrime
                ? "border-2 border-emerald-400 bg-emerald-100 text-emerald-900 shadow-sm cursor-default"
                : isSelected
                ? `${pack.selectedCardClass} cursor-pointer`
                : needsSplitHint
                ? "border-2 border-amber-400 bg-amber-100 text-amber-950 ring-2 ring-amber-300 cursor-pointer"
                : `${pack.surfaceCardClass} cursor-pointer hover:ring-2 hover:ring-indigo-300`
            }`}
          >
            <span>{node.value}</span>
            {isLeaf && isPrime && (
              <span className="ml-1.5 rounded-full bg-emerald-600 px-1.5 py-0.5 text-[9px] font-black uppercase text-white">
                Prime
              </span>
            )}
            {!isLeaf && (
              <span
                title="Tap to undo split"
                className="ml-1.5 rounded-full bg-black/10 p-0.5 text-[10px]"
              >
                <X className="h-3 w-3" />
              </span>
            )}
          </motion.button>
        </div>

        {node.children && (
          <div className="mt-2 flex flex-col items-center">
            <div className={`h-4 w-0.5 ${pack.trackLineClass}`} />
            <div className="flex items-start">
              {node.children.map((childId, childIdx) => {
                const isFirst = childIdx === 0;
                const isLast = childIdx === node.children!.length - 1;
                return (
                  <div
                    key={childId}
                    className="relative flex flex-col items-center px-3 md:px-5 pt-2.5"
                  >
                    {node.children!.length > 1 && (
                      <div
                        className={`absolute top-0 h-0.5 ${pack.trackLineClass} ${
                          isFirst
                            ? "left-1/2 right-0"
                            : isLast
                              ? "left-0 right-1/2"
                              : "left-0 right-0"
                        }`}
                      />
                    )}
                    <div
                      className={`h-2.5 w-0.5 -mt-2.5 ${pack.trackLineClass}`}
                    />
                    {renderBranch(childId)}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-black uppercase tracking-wider opacity-80">
          {stage.config.treeLabel}
        </span>
        <span className="text-[11px] font-bold opacity-75">
          Tap any composite number to split it into prime factors • Bottom leaves:{" "}
          <strong>{leaves.join(" × ")}</strong>
        </span>
      </div>

      {/* Tree Canvas */}
      <div
        className={`flex min-h-[200px] items-start justify-center overflow-x-auto rounded-2xl p-6 ${pack.mutedZoneClass}`}
      >
        {renderBranch(board.rootId)}
      </div>

      {/* Tappable Factor-Pair Pills for Selected Composite Node */}
      {selectedNode && factorPairs.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className={`rounded-2xl p-4 ${pack.surfaceCardClass}`}
        >
          <div className="mb-2.5 flex items-center gap-2 text-xs font-black uppercase tracking-wider opacity-80">
            <GitBranch className="h-4 w-4 text-indigo-500" />
            <span>Choose a factor pair to split {selectedNode.value}:</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {factorPairs.map(([a, b]) => (
              <button
                key={`${a}x${b}`}
                type="button"
                onClick={() => splitNode(selectedNode.id, a, b)}
                className={`rounded-xl px-4 py-2 text-sm font-black transition-transform active:scale-95 cursor-pointer ${pack.accentPillClass} hover:ring-2 hover:ring-indigo-400`}
              >
                {a} × {b}
              </button>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}

function ConceptTreeView({
  stage,
  board,
  pack,
  update,
  onAction,
}: {
  stage: NodeTreeBuilderStage;
  board: NodeTreeBoardState;
  pack: ReturnType<typeof resolveVisualPack>;
  update: (u: Partial<NodeTreeBoardState>) => void;
  onAction: (summary: string) => void;
}) {
  if (stage.config.layoutMode !== "CONCEPT_TREE") return null;

  const { rootLabel, rootEmoji, availableNodes, treeLabel } = stage.config;
  const nodeById = new Map(availableNodes.map((n) => [n.id, n]));
  const unplaced = availableNodes.filter(
    (n) => board.conceptParents[n.id] === undefined
  );

  const attachSelectedTo = (parentId: string) => {
    if (!board.selectedNodeId) return;
    const childId = board.selectedNodeId;
    if (childId === parentId) return;
    const childLabel = nodeById.get(childId)?.label || childId;
    const parentLabel =
      parentId === "root" ? rootLabel : nodeById.get(parentId)?.label || parentId;

    update({
      conceptParents: { ...board.conceptParents, [childId]: parentId },
      selectedNodeId: null,
    });
    onAction(`Attached "${childLabel}" under "${parentLabel}"`);
  };

  const detachNode = (nodeId: string) => {
    const next = { ...board.conceptParents };
    const queue = [nodeId];
    while (queue.length > 0) {
      const curr = queue.shift()!;
      delete next[curr];
      for (const [k, p] of Object.entries(next)) {
        if (p === curr) queue.push(k);
      }
    }
    update({ conceptParents: next, selectedNodeId: null });
    onAction(`Removed "${nodeById.get(nodeId)?.label || nodeId}" from tree`);
  };

  const renderConceptChildren = (parentId: string) => {
    const children = availableNodes.filter(
      (n) => board.conceptParents[n.id] === parentId
    );
    if (children.length === 0) return null;

    return (
      <div className="mt-3 flex flex-wrap justify-center gap-4">
        {children.map((child) => (
          <div key={child.id} className="flex flex-col items-center">
            <div className={`h-3 w-0.5 ${pack.trackLineClass}`} />
            <div
              onClick={() => {
                if (board.selectedNodeId) attachSelectedTo(child.id);
              }}
              className={`flex items-center gap-2 rounded-2xl px-3.5 py-2 text-sm font-black transition-all ${
                pack.surfaceCardClass
              } ${board.selectedNodeId ? "ring-2 ring-indigo-400 cursor-pointer" : ""}`}
            >
              {child.emoji && <span>{child.emoji}</span>}
              <span>{child.label}</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  detachNode(child.id);
                }}
                aria-label={`Remove ${child.label}`}
                className="ml-1 rounded-full p-0.5 hover:bg-black/10 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            {renderConceptChildren(child.id)}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-black uppercase tracking-wider opacity-80">
          {treeLabel}
        </span>
        <span className="text-[11px] font-bold opacity-75">
          {board.selectedNodeId
            ? "Tap the root or an attached node to branch under it"
            : "Tap a concept chip below, then tap where it branches"}
        </span>
      </div>

      {/* Tree Workspace */}
      <div
        className={`flex min-h-[180px] flex-col items-center justify-start rounded-2xl p-5 ${pack.mutedZoneClass}`}
      >
        <button
          type="button"
          onClick={() => attachSelectedTo("root")}
          className={`flex items-center gap-2 rounded-2xl px-5 py-2.5 text-base font-black transition-all ${
            pack.surfaceCardClass
          } ${board.selectedNodeId ? "ring-2 ring-indigo-400 cursor-pointer" : "cursor-default"}`}
        >
          {rootEmoji && <span className="text-xl">{rootEmoji}</span>}
          <span>{rootLabel}</span>
        </button>

        {renderConceptChildren("root")}
      </div>

      {/* Available Concept Chips */}
      <div className={`rounded-2xl p-4 ${pack.mutedZoneClass}`}>
        <div className="mb-2 text-xs font-black uppercase tracking-wider opacity-80">
          Concept Chips ({unplaced.length})
        </div>
        <div className="flex flex-wrap gap-2">
          {unplaced.map((item) => {
            const isSelected = board.selectedNodeId === item.id;
            const hintHighlight =
              board.showTreeHint &&
              stage.referee.boardGoal.type === "TARGET_LEAF_SET" &&
              stage.referee.boardGoal.expectedLeafIds.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  update({ selectedNodeId: isSelected ? null : item.id })
                }
                className={`flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-sm font-black cursor-pointer transition-all ${
                  isSelected
                    ? pack.selectedCardClass
                    : hintHighlight
                    ? "border-2 border-amber-400 bg-amber-50 text-amber-950 ring-2 ring-amber-300"
                    : pack.surfaceCardClass
                }`}
              >
                {item.emoji && <span>{item.emoji}</span>}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
