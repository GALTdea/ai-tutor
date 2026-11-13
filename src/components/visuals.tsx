"use client";

import React from "react";
import { motion } from "framer-motion";

/** Stacked fraction (numerator over denominator), the way kids see it in a textbook. */
export function Frac({
  n,
  d,
  size = "md",
  className = "",
}: {
  n: number | string;
  d: number | string;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const sizes = {
    sm: "text-[11px]",
    md: "text-sm",
    lg: "text-2xl",
    xl: "text-4xl md:text-5xl",
  } as const;
  const bar = { sm: "h-[1.5px]", md: "h-[2px]", lg: "h-[3px]", xl: "h-[4px]" } as const;
  return (
    <span
      className={`inline-flex flex-col items-center leading-none font-extrabold tabular-nums align-middle ${sizes[size]} ${className}`}
    >
      <span>{n}</span>
      <span className={`w-full my-[3px] rounded-full bg-current ${bar[size]}`} style={{ minWidth: "1.1em" }} />
      <span>{d}</span>
    </span>
  );
}

export type PieceColor = "blue" | "orange" | "green" | "purple" | "rose";

export const PIECE_COLORS: Record<PieceColor, { light: string; base: string; dark: string }> = {
  blue: { light: "#8EC5FF", base: "#3B82F6", dark: "#1D4ED8" },
  orange: { light: "#FFC27A", base: "#F97316", dark: "#C2410C" },
  green: { light: "#7EEBC0", base: "#10B981", dark: "#047857" },
  purple: { light: "#CDBEFF", base: "#8B5CF6", dark: "#6D28D9" },
  rose: { light: "#FFB1BC", base: "#F43F5E", dark: "#BE123C" },
};

export function pieceStyle(color: PieceColor): React.CSSProperties {
  const c = PIECE_COLORS[color];
  return {
    background: `linear-gradient(180deg, ${c.light} 0%, ${c.base} 75%)`,
    boxShadow: `inset 0 -6px 0 ${c.dark}66, inset 0 2px 0 rgba(255,255,255,0.6), 0 2px 6px ${c.dark}33`,
  };
}

interface FractionBarProps {
  pieces: number;
  filled: number;
  color: PieceColor;
  height?: number;
  onTap?: () => void;
  highlight?: boolean;
  /** When the filled pieces have "flown" elsewhere, show dashed ghosts where they used to be. */
  ghostFilled?: boolean;
  /** Shared-layout id prefix so pieces can fly between bars. */
  layoutIdPrefix?: string;
  showLabels?: boolean;
}

/** A chunky, tactile fraction bar. Changing `pieces` plays a knife-sweep + split animation. */
export function FractionBar({
  pieces,
  filled,
  color,
  height = 72,
  onTap,
  highlight = false,
  ghostFilled = false,
  layoutIdPrefix,
  showLabels = true,
}: FractionBarProps) {
  return (
    <motion.div
      onClick={onTap}
      whileTap={onTap ? { scale: 0.985 } : undefined}
      whileHover={onTap ? { y: -2 } : undefined}
      className={`relative w-full rounded-[20px] bg-white p-1 overflow-hidden transition-colors ${
        highlight ? "border-[3px] border-amber-400" : "border-2 border-[#E7E2D8]"
      } ${onTap ? "cursor-pointer" : ""}`}
      style={{ height, boxShadow: highlight ? "0 6px 0 #F59E0B55, 0 0 0 6px #FDE68A88" : "0 6px 0 #E7E2D8" }}
    >
      <div className="flex h-full w-full">
        {Array.from({ length: pieces }).map((_, i) => {
          const isFilled = i < filled;
          const isGhost = isFilled && ghostFilled;
          return (
            <div key={`${pieces}-${i}`} className="h-full p-[2px]" style={{ width: `${100 / pieces}%` }}>
              {isFilled && !isGhost ? (
                <motion.div
                  layoutId={layoutIdPrefix ? `${layoutIdPrefix}-${i}` : undefined}
                  initial={{ scale: 0.85, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 380, damping: 22, delay: i * 0.04 }}
                  className="h-full w-full rounded-[14px] flex items-center justify-center text-white"
                  style={pieceStyle(color)}
                >
                  {showLabels && pieces <= 8 && (
                    <Frac n={1} d={pieces} size={pieces > 6 ? "sm" : "md"} className="drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]" />
                  )}
                </motion.div>
              ) : (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className={`h-full w-full rounded-[14px] ${
                    isGhost ? "border-2 border-dashed border-slate-300 bg-slate-50" : "bg-[#F4F0E8] shadow-[inset_0_2px_4px_rgba(0,0,0,0.06)]"
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Knife sweep shimmer — replays whenever the bar is sliced */}
      <motion.div
        key={`sweep-${pieces}`}
        initial={{ left: "-15%", opacity: 0.9 }}
        animate={{ left: "115%", opacity: 0 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
        className="pointer-events-none absolute top-0 bottom-0 w-10 -skew-x-12 bg-gradient-to-r from-transparent via-white/90 to-transparent"
      />
    </motion.div>
  );
}

/** Bouncy "tap me" hint bubble. */
export function TapHint({ label = "Tap to slice!" }: { label?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.6 }}
      animate={{ opacity: 1, scale: 1, y: [0, -6, 0] }}
      transition={{ y: { repeat: Infinity, duration: 1.4, ease: "easeInOut" }, default: { duration: 0.3 } }}
      className="pointer-events-none absolute -top-5 right-4 z-10 flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1.5 text-xs font-bold text-white shadow-lg"
    >
      <span>✂️</span>
      <span>{label}</span>
      <span className="absolute -bottom-1 right-6 h-2.5 w-2.5 rotate-45 bg-slate-900" />
    </motion.div>
  );
}

/** Big friendly header for each scene. */
export function SceneHeader({ emoji, title, subtitle }: { emoji: string; title: string; subtitle: string }) {
  return (
    <div className="flex items-center gap-4">
      <motion.div
        animate={{ rotate: [0, -6, 6, 0] }}
        transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white text-3xl tactile-card"
      >
        {emoji}
      </motion.div>
      <div>
        <h2 className="text-xl md:text-2xl font-black tracking-tight text-slate-800">{title}</h2>
        <p className="text-sm md:text-base font-semibold text-slate-500">{subtitle}</p>
      </div>
    </div>
  );
}
