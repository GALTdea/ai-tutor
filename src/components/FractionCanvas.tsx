"use client";

import React from "react";
import { BoardState, StageNumber } from "@/lib/lessonPrompt";
import { Sparkles, AlertTriangle, CheckCircle2, Scissors, Bot } from "lucide-react";

interface FractionCanvasProps {
  boardState: BoardState;
  onUpdateBoard: (updates: Partial<BoardState>) => void;
  onNotifyAction: (actionSummary: string) => void;
}

export const FractionCanvas: React.FC<FractionCanvasProps> = ({
  boardState,
  onUpdateBoard,
  onNotifyAction,
}) => {
  const { stage } = boardState;

  return (
    <div className="w-full h-full flex flex-col justify-center items-center p-4 select-none">
      {/* ========================================================
          STAGE 1 & 2: Jiu-Jitsu Training Rounds (1/2 + 1/4)
         ======================================================== */}
      {(stage === 1 || stage === 2) && (
        <div className="w-full max-w-2xl bg-slate-900/60 border border-slate-800 rounded-3xl p-6 md:p-8 backdrop-blur shadow-2xl space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <span className="text-xl">🥋</span>
              <span className="font-semibold text-slate-200">
                Training Rounds: Blue vs Orange Slices
              </span>
            </div>
            <span className="text-xs bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2.5 py-1 rounded-full font-mono">
              Stage {stage} of 4
            </span>
          </div>

          {/* Bar A: 1/2 Morning Jiu-Jitsu (Can slice into fourths in Stage 2) */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm font-medium">
              <span className="text-sky-400 flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-sky-500 inline-block"></span>
                Bar A: Morning Jiu-Jitsu (
                {boardState.barASubdivisions === 1 ? "1/2" : `${boardState.barASubdivisions}/${2 * boardState.barASubdivisions}`})
              </span>
              <span className="text-slate-400 text-xs">
                {boardState.barASubdivisions === 1
                  ? "1 big half slice"
                  : `${boardState.barASubdivisions} fourths slices`}
              </span>
            </div>

            {/* Visual Bar A Container */}
            <div className="h-14 w-full bg-slate-950 border-2 border-sky-500/40 rounded-2xl flex overflow-hidden shadow-inner p-1 gap-1">
              {Array.from({ length: 2 * boardState.barASubdivisions }).map((_, idx) => {
                const isShaded = idx < boardState.barASubdivisions;
                return (
                  <div
                    key={idx}
                    className={`flex-1 rounded-xl flex items-center justify-center font-bold text-sm transition-all duration-300 ${
                      isShaded
                        ? "bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-md"
                        : "bg-slate-900/80 text-slate-600 border border-slate-800"
                    }`}
                  >
                    {isShaded ? (boardState.barASubdivisions === 1 ? "1/2" : "1/4") : ""}
                  </div>
                );
              })}
            </div>

            {/* Stage 2 Slice Tool Slider for Bar A */}
            {stage === 2 && (
              <div className="pt-2 p-3 bg-indigo-950/30 border border-indigo-500/30 rounded-xl space-y-2 animate-fade-in">
                <div className="flex items-center justify-between text-xs text-indigo-300 font-medium">
                  <span className="flex items-center gap-1.5">
                    <Scissors className="w-3.5 h-3.5 text-indigo-400" />
                    Slice Tool: Cut Bar A into smaller pieces
                  </span>
                  <span className="font-mono font-bold text-indigo-200">
                    {boardState.barASubdivisions === 1
                      ? "Currently: 1/2"
                      : "Sliced into 2 fourths (2/4)!"}
                  </span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="2"
                  step="1"
                  value={boardState.barASubdivisions}
                  onChange={(e) => {
                    const val = parseInt(e.target.value);
                    onUpdateBoard({ barASubdivisions: val });
                    if (val === 2) {
                      onNotifyAction("Sliced Bar A into 2 fourths (2/4)");
                    }
                  }}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>
            )}
          </div>

          {/* Large Plus Sign */}
          <div className="flex justify-center -my-2">
            <span className="text-xl font-bold text-slate-500 bg-slate-900 border border-slate-800 w-8 h-8 rounded-full flex items-center justify-center">
              +
            </span>
          </div>

          {/* Bar B: 1/4 Afternoon Drills */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm font-medium">
              <span className="text-amber-400 flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-amber-500 inline-block"></span>
                Bar B: Afternoon Drills (1/4)
              </span>
              <span className="text-slate-400 text-xs">Fixed at fourths</span>
            </div>

            <div className="h-14 w-full bg-slate-950 border-2 border-amber-500/40 rounded-2xl flex overflow-hidden shadow-inner p-1 gap-1">
              {[0, 1, 2, 3].map((idx) => {
                const isShaded = idx === 0;
                return (
                  <div
                    key={idx}
                    className={`flex-1 rounded-xl flex items-center justify-center font-bold text-sm transition-all duration-300 ${
                      isShaded
                        ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md"
                        : "bg-slate-900/80 text-slate-600 border border-slate-800"
                    }`}
                  >
                    {isShaded ? "1/4" : ""}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Stuck Visual for Stage 1: 2/6 Misconception Bar */}
          {boardState.showTwoSixthsComparison && (
            <div className="p-4 bg-rose-950/40 border-2 border-rose-500/40 rounded-2xl space-y-2 animate-shake">
              <div className="flex items-center gap-2 text-rose-300 font-semibold text-xs uppercase tracking-wider">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
                <span>Misconception Visual: What if we called it 2/6?</span>
              </div>
              <p className="text-xs text-rose-200">
                Notice: 2 tiny sixths (2/6) is actually <strong>smaller</strong> than our single 1/2 morning round!
              </p>
              <div className="h-10 w-full bg-slate-950 border border-rose-500/30 rounded-xl flex p-1 gap-1">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className={`flex-1 rounded-lg text-xs font-bold flex items-center justify-center ${
                      idx < 2 ? "bg-rose-500 text-white" : "bg-slate-900 text-slate-600"
                    }`}
                  >
                    {idx < 2 ? "1/6" : ""}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Target Combined Bar */}
          <div className="pt-2 space-y-2">
            <div className="flex justify-between items-center text-sm font-medium">
              <span className="text-slate-300 font-semibold">Total Combined Bar</span>
              {boardState.combinedInTarget && (
                <span className="text-emerald-400 text-xs font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  3 fourths (3/4) combined!
                </span>
              )}
            </div>

            <div className="h-16 w-full bg-slate-950/90 border-2 border-dashed border-slate-700 hover:border-slate-500 rounded-2xl flex overflow-hidden p-1 gap-1 transition-all">
              {boardState.combinedInTarget ? (
                // Render combined 3/4
                [0, 1, 2, 3].map((idx) => {
                  if (idx < 2) {
                    return (
                      <div
                        key={idx}
                        className="flex-1 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 text-white font-bold text-sm flex items-center justify-center animate-pulse"
                      >
                        1/4 (Blue)
                      </div>
                    );
                  }
                  if (idx === 2) {
                    return (
                      <div
                        key={idx}
                        className="flex-1 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 text-white font-bold text-sm flex items-center justify-center animate-pulse"
                      >
                        1/4 (Orange)
                      </div>
                    );
                  }
                  return (
                    <div
                      key={idx}
                      className="flex-1 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-center text-slate-600 text-xs"
                    >
                      empty
                    </div>
                  );
                })
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-500 text-sm italic">
                  Empty target bar — can we combine them yet?
                </div>
              )}
            </div>

            {/* Quick button for student to test pushing into target */}
            <div className="flex justify-end gap-2 pt-1">
              <button
                onClick={() => {
                  onUpdateBoard({ combinedInTarget: !boardState.combinedInTarget });
                  onNotifyAction(
                    boardState.combinedInTarget
                      ? "Emptied the target bar"
                      : "Pushed pieces into the combined bar"
                  );
                }}
                className="text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors font-medium cursor-pointer"
              >
                {boardState.combinedInTarget ? "Reset Target Bar" : "Push Slices Together"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          STAGE 3: Choco's Water Bowls (1/2 + 1/3 -> 3/6 + 2/6 = 5/6)
         ======================================================== */}
      {stage === 3 && (
        <div className="w-full max-w-2xl bg-slate-900/60 border border-slate-800 rounded-3xl p-6 md:p-8 backdrop-blur shadow-2xl space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <span className="text-xl">🐶</span>
              <span className="font-semibold text-slate-200">
                Choco's Water Bowls: Match the Grid Lines!
              </span>
            </div>
            <span className="text-xs bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2.5 py-1 rounded-full font-mono">
              Stage 3 of 4
            </span>
          </div>

          {/* Alignment status indicator */}
          <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-950/70 border border-slate-800 text-xs">
            <span className="text-slate-400">
              Grid Lines Match Status:{" "}
              {2 * boardState.bowlTopSubdivisions === 3 * boardState.bowlBottomSubdivisions ? (
                <strong className="text-emerald-400">
                  PERFECT MATCH ({2 * boardState.bowlTopSubdivisions} slices each)!
                </strong>
              ) : (
                <strong className="text-amber-400">
                  Mismatch ({2 * boardState.bowlTopSubdivisions} slices vs{" "}
                  {3 * boardState.bowlBottomSubdivisions} slices)
                </strong>
              )}
            </span>
            <button
              onClick={() => {
                onUpdateBoard({
                  bowlTopSubdivisions: 3,
                  bowlBottomSubdivisions: 2,
                });
                onNotifyAction("Snapped both bowl sliders to 6 slices");
              }}
              className="text-[11px] text-emerald-400 hover:underline cursor-pointer"
            >
              Snap both to 6
            </button>
          </div>

          {/* Top Bowl: 1/2 */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm font-medium">
              <span className="text-sky-400">
                Top Bowl (Before Walk): 1/2 bowl ={" "}
                <strong>
                  {boardState.bowlTopSubdivisions}/{2 * boardState.bowlTopSubdivisions}
                </strong>
              </span>
              <span className="text-xs text-slate-400">
                Total slices: {2 * boardState.bowlTopSubdivisions}
              </span>
            </div>

            <div className="h-12 w-full bg-slate-950 border border-sky-500/40 rounded-xl flex overflow-hidden p-1 gap-1">
              {Array.from({ length: 2 * boardState.bowlTopSubdivisions }).map((_, idx) => (
                <div
                  key={idx}
                  className={`flex-1 rounded-lg text-xs font-bold flex items-center justify-center transition-all ${
                    idx < boardState.bowlTopSubdivisions
                      ? "bg-sky-500 text-white"
                      : "bg-slate-900 text-slate-600"
                  }`}
                >
                  {idx < boardState.bowlTopSubdivisions
                    ? `1/${2 * boardState.bowlTopSubdivisions}`
                    : ""}
                </div>
              ))}
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-400">
              <span>Slice halves by:</span>
              <input
                type="range"
                min="1"
                max="4"
                value={boardState.bowlTopSubdivisions}
                onChange={(e) => {
                  const val = parseInt(e.target.value);
                  onUpdateBoard({ bowlTopSubdivisions: val });
                  onNotifyAction(`Adjusted top bowl to ${2 * val} slices`);
                }}
                className="flex-1 accent-sky-500 cursor-pointer"
              />
              <span className="font-mono text-slate-200">
                ×{boardState.bowlTopSubdivisions} = {2 * boardState.bowlTopSubdivisions} slices
              </span>
            </div>
          </div>

          {/* Red Guide Wire visual for stuck cases */}
          {boardState.showRedGuideWire && (
            <div className="relative py-1">
              <div className="border-t-2 border-dashed border-rose-500 w-full animate-pulse"></div>
              <div className="text-center text-[11px] text-rose-400 font-semibold mt-1">
                Guide Wire: Notice the vertical cut marks don't line up yet!
              </div>
            </div>
          )}

          {/* Bottom Bowl: 1/3 */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm font-medium">
              <span className="text-emerald-400">
                Bottom Bowl (After Walk): 1/3 bowl ={" "}
                <strong>
                  {boardState.bowlBottomSubdivisions}/{3 * boardState.bowlBottomSubdivisions}
                </strong>
              </span>
              <span className="text-xs text-slate-400">
                Total slices: {3 * boardState.bowlBottomSubdivisions}
              </span>
            </div>

            <div className="h-12 w-full bg-slate-950 border border-emerald-500/40 rounded-xl flex overflow-hidden p-1 gap-1">
              {Array.from({ length: 3 * boardState.bowlBottomSubdivisions }).map((_, idx) => (
                <div
                  key={idx}
                  className={`flex-1 rounded-lg text-xs font-bold flex items-center justify-center transition-all ${
                    idx < boardState.bowlBottomSubdivisions
                      ? "bg-emerald-500 text-white"
                      : "bg-slate-900 text-slate-600"
                  }`}
                >
                  {idx < boardState.bowlBottomSubdivisions
                    ? `1/${3 * boardState.bowlBottomSubdivisions}`
                    : ""}
                </div>
              ))}
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-400">
              <span>Slice thirds by:</span>
              <input
                type="range"
                min="1"
                max="3"
                value={boardState.bowlBottomSubdivisions}
                onChange={(e) => {
                  const val = parseInt(e.target.value);
                  onUpdateBoard({ bowlBottomSubdivisions: val });
                  onNotifyAction(`Adjusted bottom bowl to ${3 * val} slices`);
                }}
                className="flex-1 accent-emerald-500 cursor-pointer"
              />
              <span className="font-mono text-slate-200">
                ×{boardState.bowlBottomSubdivisions} = {3 * boardState.bowlBottomSubdivisions} slices
              </span>
            </div>
          </div>

          {/* Combined Choco Total */}
          <div className="pt-2">
            <div className="flex justify-between items-center text-sm font-medium mb-1.5">
              <span className="text-slate-300 font-semibold">Total Water Drank (in Sixths)</span>
              {2 * boardState.bowlTopSubdivisions === 6 &&
                3 * boardState.bowlBottomSubdivisions === 6 && (
                  <span className="text-emerald-400 text-xs font-bold">
                    3/6 + 2/6 = 5/6 bowl!
                  </span>
                )}
            </div>

            <div className="h-14 w-full bg-slate-950 border border-slate-700 rounded-xl flex overflow-hidden p-1 gap-1">
              {Array.from({ length: 6 }).map((_, idx) => {
                const isBlue = idx < 3;
                const isGreen = idx >= 3 && idx < 5;
                return (
                  <div
                    key={idx}
                    className={`flex-1 rounded-lg text-xs font-bold flex items-center justify-center ${
                      isBlue
                        ? "bg-sky-500 text-white"
                        : isGreen
                        ? "bg-emerald-500 text-white"
                        : "bg-slate-900 text-slate-600"
                    }`}
                  >
                    {isBlue ? "1/6" : isGreen ? "1/6" : "empty"}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          STAGE 4: Math Bot "Teach It Back" Boss Challenge
         ======================================================== */}
      {stage === 4 && (
        <div className="w-full max-w-2xl bg-slate-900/60 border border-slate-800 rounded-3xl p-6 md:p-8 backdrop-blur shadow-2xl space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Bot className="w-6 h-6 text-indigo-400" />
              <span className="font-semibold text-slate-200">
                Math Bot's Whiteboard: Boss Challenge
              </span>
            </div>
            <span className="text-xs bg-purple-500/20 text-purple-300 border border-purple-500/30 px-2.5 py-1 rounded-full font-mono">
              Stage 4 of 4
            </span>
          </div>

          {/* Math Bot Whiteboard Card */}
          <div
            className={`p-6 rounded-2xl border-2 transition-all duration-500 ${
              boardState.mathBotFixed
                ? "bg-emerald-950/30 border-emerald-500/50"
                : "bg-slate-950 border-rose-500/50"
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="text-2xl">{boardState.mathBotFixed ? "🎉" : "🤖"}</span>
                <span className="font-mono text-sm text-slate-300">
                  {boardState.mathBotFixed ? "Math Bot has been taught!" : "Math Bot says:"}
                </span>
              </div>
              <span
                className={`text-xs px-2.5 py-1 rounded-full font-bold uppercase tracking-wider ${
                  boardState.mathBotFixed
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                    : "bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse"
                }`}
              >
                {boardState.mathBotFixed ? "FIXED & VERIFIED" : "ERROR DETECTED"}
              </span>
            </div>

            {/* Equation Display */}
            <div className="text-center py-4 bg-slate-900/90 rounded-xl border border-slate-800">
              {boardState.mathBotFixed ? (
                <div className="space-y-1">
                  <div className="text-2xl md:text-3xl font-mono font-bold text-emerald-400">
                    2/6 + 1/6 = 3/6 (or 1/2)
                  </div>
                  <div className="text-xs text-slate-400">
                    (Sliced 1/3 into two sixths first!)
                  </div>
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="text-2xl md:text-3xl font-mono font-bold text-rose-400 line-through decoration-rose-500 decoration-4">
                    1/3 + 1/6 = 2/9
                  </div>
                  <div className="text-xs text-rose-300 font-semibold">
                    Added straight across without matching slice sizes!
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Knife Hint Visual for Stage 4 */}
          {boardState.showMathBotKnifeHint && !boardState.mathBotFixed && (
            <div className="p-4 bg-amber-950/40 border border-amber-500/40 rounded-2xl space-y-2 animate-fade-in">
              <div className="flex items-center gap-2 text-amber-300 font-semibold text-xs">
                <Scissors className="w-4 h-4 text-amber-400" />
                <span>Tutor Visual Hint: Slice the 1/3 bar!</span>
              </div>
              <p className="text-xs text-amber-200">
                Notice: One third is exactly twice as big as one sixth. Cut it down the middle!
              </p>
              <div className="h-10 w-full bg-slate-950 border border-amber-500/30 rounded-xl flex p-1 gap-1">
                <div className="flex-1 bg-amber-500 text-white rounded-lg flex items-center justify-center text-xs font-bold">
                  1/6
                </div>
                <div className="flex-1 bg-amber-500 text-white rounded-lg flex items-center justify-center text-xs font-bold">
                  1/6
                </div>
                <div className="flex-1 bg-slate-900 text-slate-600 rounded-lg flex items-center justify-center text-xs">
                  empty
                </div>
              </div>
            </div>
          )}

          {/* Quick interactive test button to teach Math Bot */}
          {!boardState.mathBotFixed && (
            <div className="flex justify-center">
              <button
                onClick={() => {
                  onUpdateBoard({ mathBotFixed: true });
                  onNotifyAction("Fixed Math Bot's equation to 2/6 + 1/6 = 3/6");
                }}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-semibold shadow-lg shadow-indigo-600/30 transition-colors cursor-pointer"
              >
                Apply Fix: Slice 1/3 into 2/6
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
