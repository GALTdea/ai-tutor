"use client";

import React, { useEffect, useRef, useState } from "react";
import { Lock, ShieldCheck, Delete } from "lucide-react";

interface AdminPinDialogProps {
  isOpen: boolean;
  onClose?: () => void;
  onVerify: (pin: string) => boolean;
  title?: string;
  subtitle?: string;
  allowCancel?: boolean;
}

const KEYPAD_DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

export function AdminPinDialog({
  isOpen,
  onClose,
  onVerify,
  title = "Parent & Admin PIN",
  subtitle = "Enter the 4-digit parent PIN to unlock",
  allowCancel = true,
}: AdminPinDialogProps) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setPin("");
      setError(null);
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const submitPin = (candidate: string) => {
    if (candidate.length !== 4) {
      setError("Please enter all 4 digits.");
      return;
    }
    const ok = onVerify(candidate);
    if (!ok) {
      setError("Incorrect PIN. Try again.");
      setPin("");
    }
  };

  const appendDigit = (digit: string) => {
    if (pin.length >= 4) return;
    const next = `${pin}${digit}`;
    setPin(next);
    setError(null);
    if (next.length === 4) {
      // Short visual tick so the 4th dot fills before unlocking or shaking
      setTimeout(() => submitPin(next), 90);
    }
  };

  const handleBackspace = () => {
    setPin((prev) => prev.slice(0, -1));
    setError(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-sm rounded-[28px] bg-white p-6 tactile-card space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-800">{title}</h2>
              <p className="text-xs font-semibold text-slate-500">{subtitle}</p>
            </div>
          </div>
          {allowCancel && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close PIN dialog"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-base font-bold text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer touch-manipulation"
            >
              ✕
            </button>
          )}
        </div>

        {/* Hidden keyboard input for desktop typing convenience */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitPin(pin);
          }}
          className="space-y-4"
        >
          <input
            ref={inputRef}
            type="password"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={4}
            value={pin}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, "").slice(0, 4);
              setPin(digits);
              setError(null);
              if (digits.length === 4) {
                setTimeout(() => submitPin(digits), 90);
              }
            }}
            aria-label="4-digit parent PIN"
            className="sr-only"
          />

          {/* 4 PIN Dots */}
          <div
            onClick={() => inputRef.current?.focus()}
            className="flex items-center justify-center gap-3.5 py-2 cursor-text"
          >
            {[0, 1, 2, 3].map((idx) => {
              const filled = idx < pin.length;
              return (
                <div
                  key={idx}
                  className={`flex h-12 w-12 items-center justify-center rounded-2xl border-2 transition-all ${
                    error
                      ? "border-rose-300 bg-rose-50"
                      : filled
                        ? "border-indigo-500 bg-indigo-50"
                        : "border-[#E7E2D8] bg-[#FCFBF8]"
                  }`}
                >
                  <span
                    className={`h-3.5 w-3.5 rounded-full transition-transform ${
                      filled ? "scale-100 bg-indigo-600" : "scale-75 bg-slate-200"
                    }`}
                  />
                </div>
              );
            })}
          </div>

          {error && (
            <p className="text-center text-xs font-black text-rose-600">
              {error}
            </p>
          )}

          {/* Touch-Friendly 44px+ iPad Keypad */}
          <div className="grid grid-cols-3 gap-2.5">
            {KEYPAD_DIGITS.map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => appendDigit(digit)}
                className="flex h-12 items-center justify-center rounded-2xl border-2 border-[#E7E2D8] bg-[#FCFBF8] text-lg font-black text-slate-800 hover:bg-indigo-50 hover:border-indigo-200 active:scale-95 transition-all cursor-pointer touch-manipulation select-none"
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              onClick={handleBackspace}
              aria-label="Delete digit"
              className="flex h-12 items-center justify-center rounded-2xl border-2 border-[#E7E2D8] bg-slate-50 text-slate-600 hover:bg-slate-100 active:scale-95 transition-all cursor-pointer touch-manipulation"
            >
              <Delete className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => appendDigit("0")}
              className="flex h-12 items-center justify-center rounded-2xl border-2 border-[#E7E2D8] bg-[#FCFBF8] text-lg font-black text-slate-800 hover:bg-indigo-50 hover:border-indigo-200 active:scale-95 transition-all cursor-pointer touch-manipulation select-none"
            >
              0
            </button>
            <button
              type="submit"
              aria-label="Unlock"
              className="flex h-12 items-center justify-center rounded-2xl bg-indigo-600 text-xs font-black text-white shadow-sm hover:bg-indigo-700 active:scale-95 transition-all cursor-pointer touch-manipulation"
            >
              <ShieldCheck className="h-5 w-5" />
            </button>
          </div>
        </form>

        {allowCancel && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl py-2 text-xs font-black text-slate-400 hover:text-slate-600 cursor-pointer touch-manipulation"
          >
            Cancel
          </button>
        )}
      </div>
    </div>
  );
}
