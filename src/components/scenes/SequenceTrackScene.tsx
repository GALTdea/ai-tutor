"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  SequenceTrackBoardState,
  SequenceTrackStage,
} from "@/lib/cartridge/schema";
import { formatNumberLineValue, RefereeResult } from "@/lib/cartridge/referee";
import { SceneHeader } from "@/components/visuals";
import { resolveVisualPack } from "@/components/visualPacks";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  Sparkles,
} from "lucide-react";

export interface SequenceTrackSceneProps {
  stage: SequenceTrackStage;
  board: SequenceTrackBoardState;
  referee: RefereeResult;
  hasCheckedBoard?: boolean;
  update: (u: Partial<SequenceTrackBoardState>) => void;
  onAction: (summary: string) => void;
}

const FRACTION_EPSILON = 1e-4;
const formatTickValue = formatNumberLineValue;

export function SequenceTrackScene({
  stage,
  board,
  referee,
  hasCheckedBoard = false,
  update,
  onAction,
}: SequenceTrackSceneProps) {
  const { config, theme } = stage;
  const pack = resolveVisualPack(theme);

  const resetBoard = () => {
    if (config.layoutMode === "TIMELINE_RAIL") {
      const ids = config.items.map((i) => i.id);
      const goalOrder =
        stage.referee.boardGoal.type === "EXACT_SEQUENCE_ORDER"
          ? stage.referee.boardGoal.orderedIds
          : null;
      const alreadySolved =
        goalOrder &&
        goalOrder.length === ids.length &&
        goalOrder.every((id, idx) => id === ids[idx]);
      const nextIds =
        alreadySolved && ids.length >= 2 ? [...ids.slice(1), ids[0]] : ids;
      update({
        orderedIds: nextIds,
        selectedItemId: null,
        showSequenceHints: false,
      });
      onAction(`Reset ${config.trackLabel}`);
      return;
    }

    const pinValues: Record<string, number> = {};
    for (const pin of config.pins) {
      pinValues[pin.id] = pin.initialValue;
    }
    update({
      pinValues,
      selectedItemId: config.pins[0]?.id ?? null,
      showSequenceHints: false,
    });
    onAction(`Reset all pins on ${config.trackLabel}`);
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
        {/* Status Banner (shown only after Check My Work) */}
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
                <span>Track aligned! Answer Coach&apos;s question below.</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-black text-amber-800">
                <Sparkles className="h-4 w-4 text-amber-600" />
                <span>Keep adjusting — check the order or positions!</span>
              </div>
            )}
          </div>
        )}

        {config.layoutMode === "TIMELINE_RAIL" ? (
          <TimelineRailView
            stage={stage}
            board={board}
            pack={pack}
            update={update}
            onAction={onAction}
          />
        ) : (
          <NumberLineView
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

function TimelineRailView({
  stage,
  board,
  pack,
  update,
  onAction,
}: {
  stage: SequenceTrackStage;
  board: SequenceTrackBoardState;
  pack: ReturnType<typeof resolveVisualPack>;
  update: (u: Partial<SequenceTrackBoardState>) => void;
  onAction: (summary: string) => void;
}) {
  if (stage.config.layoutMode !== "TIMELINE_RAIL") return null;
  const { items, trackLabel } = stage.config;
  const itemById = new Map(items.map((item) => [item.id, item]));
  const goalOrder =
    stage.referee.boardGoal.type === "EXACT_SEQUENCE_ORDER"
      ? stage.referee.boardGoal.orderedIds
      : [];

  const moveIndex = (fromIdx: number, toIdx: number) => {
    if (
      fromIdx === toIdx ||
      fromIdx < 0 ||
      toIdx < 0 ||
      fromIdx >= board.orderedIds.length ||
      toIdx >= board.orderedIds.length
    ) {
      return;
    }
    const next = [...board.orderedIds];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    update({ orderedIds: next, selectedItemId: null });
    const label = itemById.get(moved)?.label || moved;
    onAction(`Moved "${label}" to position ${toIdx + 1}`);
  };

  const swapIds = (idA: string, idB: string) => {
    const idxA = board.orderedIds.indexOf(idA);
    const idxB = board.orderedIds.indexOf(idB);
    if (idxA === -1 || idxB === -1 || idxA === idxB) {
      update({ selectedItemId: null });
      return;
    }
    const next = [...board.orderedIds];
    next[idxA] = idB;
    next[idxB] = idA;
    update({ orderedIds: next, selectedItemId: null });
    onAction(
      `Swapped "${itemById.get(idA)?.label || idA}" and "${
        itemById.get(idB)?.label || idB
      }"`
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-black uppercase tracking-wider opacity-80">
          {trackLabel}
        </span>
        <span className="text-[11px] font-bold opacity-75">
          {board.selectedItemId
            ? "Tap another card to swap positions"
            : "Use arrows, drag cards, or tap two cards to swap"}
        </span>
      </div>

      <div className="relative flex flex-wrap items-stretch gap-3">
        {board.orderedIds.map((id, idx) => {
          const item = itemById.get(id);
          if (!item) return null;
          const isSelected = board.selectedItemId === id;
          const goalIdx = goalOrder.indexOf(id);
          const needsMove =
            board.showSequenceHints && goalIdx !== -1 && goalIdx !== idx;

          return (
            <motion.div
              key={id}
              layout
              draggable
              onDragStart={(e) => {
                const dt = (e as unknown as React.DragEvent).dataTransfer;
                if (dt) {
                  dt.setData("text/plain", String(idx));
                  dt.effectAllowed = "move";
                }
              }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const fromIdx = Number(e.dataTransfer.getData("text/plain"));
                if (!Number.isNaN(fromIdx)) moveIndex(fromIdx, idx);
              }}
              onClick={() => {
                if (!board.selectedItemId) {
                  update({ selectedItemId: id });
                } else if (board.selectedItemId === id) {
                  update({ selectedItemId: null });
                } else {
                  swapIds(board.selectedItemId, id);
                }
              }}
              className={`relative flex min-w-[145px] flex-1 basis-[160px] flex-col justify-between rounded-2xl p-3.5 cursor-pointer transition-all select-none touch-manipulation ${
                isSelected
                  ? pack.selectedCardClass
                  : needsMove
                  ? "border-2 border-amber-400 bg-amber-50 text-amber-950 ring-2 ring-amber-300"
                  : pack.surfaceCardClass
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-black ${pack.badgeClass}`}
                >
                  #{idx + 1}
                </span>
                {needsMove && (
                  <span className="text-[11px] font-black text-amber-700">
                    {goalIdx < idx ? "← Earlier" : "Later →"}
                  </span>
                )}
              </div>

              <div className="my-1 text-center">
                {item.emoji && (
                  <div className="text-2xl mb-1">{item.emoji}</div>
                )}
                <div className="text-sm font-black leading-snug">
                  {item.label}
                </div>
                {item.subtitle && (
                  <div className="text-[11px] font-semibold opacity-75 mt-0.5">
                    {item.subtitle}
                  </div>
                )}
              </div>

              <div className="mt-3 flex items-center justify-between gap-1 pt-2 border-t border-current/10">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={(e) => {
                    e.stopPropagation();
                    moveIndex(idx, idx - 1);
                  }}
                  aria-label={`Move ${item.label} left`}
                  className="flex min-h-[40px] min-w-[44px] items-center justify-center rounded-xl px-3 py-2 text-xs font-black hover:bg-black/10 disabled:opacity-25 cursor-pointer disabled:cursor-default touch-manipulation"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={idx === board.orderedIds.length - 1}
                  onClick={(e) => {
                    e.stopPropagation();
                    moveIndex(idx, idx + 1);
                  }}
                  aria-label={`Move ${item.label} right`}
                  className="flex min-h-[40px] min-w-[44px] items-center justify-center rounded-xl px-3 py-2 text-xs font-black hover:bg-black/10 disabled:opacity-25 cursor-pointer disabled:cursor-default touch-manipulation"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

function NumberLineView({
  stage,
  board,
  pack,
  update,
  onAction,
}: {
  stage: SequenceTrackStage;
  board: SequenceTrackBoardState;
  pack: ReturnType<typeof resolveVisualPack>;
  update: (u: Partial<SequenceTrackBoardState>) => void;
  onAction: (summary: string) => void;
}) {
  if (stage.config.layoutMode !== "NUMBER_LINE") return null;
  const { min, max, step, tickFormat = "decimal", pins, trackLabel } =
    stage.config;

  const span = max - min;
  const stepCount = Math.max(1, Math.round(span / step));
  const ticks = Array.from({ length: stepCount + 1 }, (_, i) =>
    i === stepCount ? max : min + i * step
  );

  const activePinId =
    board.selectedItemId && pins.some((p) => p.id === board.selectedItemId)
      ? board.selectedItemId
      : pins[0]?.id ?? null;

  const activePin = pins.find((p) => p.id === activePinId) ?? null;
  const targets =
    stage.referee.boardGoal.type === "TARGET_LINE_POSITIONS"
      ? stage.referee.boardGoal.targets
      : {};

  const setPinValue = (pinId: string, nextValue: number) => {
    const clamped = Math.max(min, Math.min(max, nextValue));
    const pinLabel = pins.find((p) => p.id === pinId)?.label || pinId;
    update({
      pinValues: { ...board.pinValues, [pinId]: clamped },
      selectedItemId: pinId,
    });
    onAction(
      `Placed "${pinLabel}" at ${formatTickValue(clamped, tickFormat)}`
    );
  };

  // Show labels cleanly if there are many ticks
  const labelInterval = ticks.length > 13 ? 2 : 1;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-black uppercase tracking-wider opacity-80">
          {trackLabel}
        </span>
        <span className="text-[11px] font-bold opacity-75">
          Select a marker chip, then tap any tick on the line to move it
        </span>
      </div>

      {/* Pin Selector Chips */}
      <div className="flex flex-wrap gap-2.5">
        {pins.map((pin) => {
          const currentVal = board.pinValues[pin.id] ?? pin.initialValue;
          const isSelected = activePinId === pin.id;
          const targetVal = targets[pin.id];
          const isOffTarget =
            board.showSequenceHints &&
            typeof targetVal === "number" &&
            Math.abs(currentVal - targetVal) > FRACTION_EPSILON;

          return (
            <button
              key={pin.id}
              type="button"
              onClick={() => update({ selectedItemId: pin.id })}
              className={`flex min-h-[44px] items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-black transition-all cursor-pointer touch-manipulation ${
                isSelected
                  ? pack.selectedCardClass
                  : isOffTarget
                  ? "border-2 border-amber-400 bg-amber-50 text-amber-950"
                  : pack.surfaceCardClass
              }`}
            >
              {pin.emoji && <span className="text-lg">{pin.emoji}</span>}
              <span>{pin.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-black ${pack.badgeClass}`}
              >
                @ {formatTickValue(currentVal, tickFormat)}
              </span>
              {isOffTarget && typeof targetVal === "number" && (
                <span className="text-xs font-black text-amber-700">
                  {targetVal > currentVal ? "→" : "←"}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Scaled Number Line Axis */}
      <div className={`rounded-2xl p-6 pt-16 pb-8 ${pack.mutedZoneClass}`}>
        <div className="relative h-16 select-none">
          {/* Rail */}
          <div
            className={`absolute left-4 right-4 top-8 h-1.5 rounded-full ${pack.trackLineClass}`}
          />

          {/* Ticks & Stacked Pins */}
          <div className="relative mx-4 h-full">
            {ticks.map((tickVal, idx) => {
              const pct = span > 0 ? ((tickVal - min) / span) * 100 : 0;
              const pinsHere = pins.filter((p) => {
                const v = board.pinValues[p.id] ?? p.initialValue;
                return Math.abs(v - tickVal) <= FRACTION_EPSILON;
              });
              const showTickLabel =
                idx === 0 ||
                idx === ticks.length - 1 ||
                idx % labelInterval === 0 ||
                pinsHere.length > 0;
              const pinAlignClass =
                pct <= 18
                  ? "left-1/2 justify-start"
                  : pct >= 82
                    ? "right-1/2 justify-end"
                    : "left-1/2 -translate-x-1/2 justify-center";

              return (
                <div
                  key={idx}
                  style={{ left: `${pct}%` }}
                  className="absolute top-0 -translate-x-1/2 flex flex-col items-center"
                >
                  {/* Pins currently resting on this tick (edge-clamped inside card) */}
                  {pinsHere.length > 0 && (
                    <div
                      className={`absolute -top-2 -translate-y-full flex flex-wrap sm:flex-nowrap items-center gap-1 whitespace-nowrap max-w-[260px] sm:max-w-none ${pinAlignClass}`}
                    >
                      {pinsHere.map((pin) => (
                        <motion.button
                          key={pin.id}
                          layoutId={`pin-${pin.id}`}
                          type="button"
                          onClick={() => update({ selectedItemId: pin.id })}
                          className={`flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-black shadow-md cursor-pointer ${
                            activePinId === pin.id
                              ? pack.selectedCardClass
                              : pack.badgeClass
                          }`}
                        >
                          {pin.emoji && <span>{pin.emoji}</span>}
                          <span>{pin.label}</span>
                        </motion.button>
                      ))}
                    </div>
                  )}

                  {/* Clickable Tick Button */}
                  <button
                    type="button"
                    onClick={() => {
                      if (activePinId) setPinValue(activePinId, tickVal);
                    }}
                    aria-label={`Move marker to ${formatTickValue(
                      tickVal,
                      tickFormat
                    )}`}
                    className="group flex min-h-[44px] min-w-[36px] flex-col items-center pt-5 pb-1 px-2.5 cursor-pointer touch-manipulation"
                  >
                    <span
                      className={`h-6 w-1 rounded-full transition-transform group-hover:scale-y-125 ${
                        pinsHere.length > 0
                          ? "bg-amber-500 w-1.5"
                          : "bg-current opacity-60"
                      }`}
                    />
                    {showTickLabel && (
                      <span className="mt-1.5 text-xs font-black tabular-nums whitespace-nowrap">
                        {formatTickValue(tickVal, tickFormat)}
                      </span>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Fine Step Nudge Controls for Active Pin */}
        {activePin && (
          <div className="mt-4 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() =>
                setPinValue(
                  activePin.id,
                  (board.pinValues[activePin.id] ?? activePin.initialValue) - step
                )
              }
              disabled={
                (board.pinValues[activePin.id] ?? activePin.initialValue) <=
                min + FRACTION_EPSILON
              }
              className={`flex min-h-[44px] items-center gap-1 rounded-xl px-4 py-2 text-xs font-black cursor-pointer disabled:opacity-35 touch-manipulation ${pack.surfaceCardClass}`}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Step Left
            </button>
            <span className="text-xs font-black opacity-80">
              Active: {activePin.emoji} {activePin.label}
            </span>
            <button
              type="button"
              onClick={() =>
                setPinValue(
                  activePin.id,
                  (board.pinValues[activePin.id] ?? activePin.initialValue) + step
                )
              }
              disabled={
                (board.pinValues[activePin.id] ?? activePin.initialValue) >=
                max - FRACTION_EPSILON
              }
              className={`flex min-h-[44px] items-center gap-1 rounded-xl px-4 py-2 text-xs font-black cursor-pointer disabled:opacity-35 touch-manipulation ${pack.surfaceCardClass}`}
            >
              Step Right
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
