"use client";

import React from "react";
import { Mic, MicOff, Volume2, Sparkles, Send } from "lucide-react";

interface VoiceBarProps {
  currentSpeech: string;
  isListening: boolean;
  isPlayingAudio: boolean;
  coachNote?: string;
  onToggleMic: () => void;
  onSubmitText: (text: string) => void;
  onReplayVoice: () => void;
}

export const VoiceBar: React.FC<VoiceBarProps> = ({
  currentSpeech,
  isListening,
  isPlayingAudio,
  coachNote,
  onToggleMic,
  onSubmitText,
  onReplayVoice,
}) => {
  const [textInput, setTextInput] = React.useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    onSubmitText(textInput.trim());
    setTextInput("");
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 pb-4">
      {/* Coach Pedagogical Note Pill */}
      {coachNote && (
        <div className="flex justify-center mb-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 backdrop-blur-sm animate-fade-in">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>Pedagogical Intent: {coachNote}</span>
          </div>
        </div>
      )}

      {/* Main Glassmorphic Voice & Caption Card */}
      <div className="relative bg-slate-900/80 backdrop-blur-md border border-slate-800 rounded-2xl p-4 shadow-2xl flex flex-col md:flex-row items-center gap-4">
        {/* Animated Tutor Orb */}
        <div className="relative flex-shrink-0">
          <div
            className={`w-14 h-14 rounded-full flex items-center justify-center transition-all duration-500 ${
              isPlayingAudio
                ? "bg-gradient-to-tr from-indigo-500 to-pink-500 shadow-lg shadow-indigo-500/50 scale-105 animate-pulse"
                : "bg-slate-800 border border-slate-700"
            }`}
          >
            <Volume2
              className={`w-6 h-6 ${
                isPlayingAudio ? "text-white animate-bounce" : "text-slate-400"
              }`}
            />
          </div>
          {isPlayingAudio && (
            <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pink-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-pink-500"></span>
            </span>
          )}
        </div>

        {/* Live Subtitle / Spoken Text Display */}
        <div className="flex-1 min-w-0 text-center md:text-left">
          <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold mb-1 flex items-center justify-center md:justify-start gap-2">
            <span>Tutor Voice</span>
            <button
              onClick={onReplayVoice}
              title="Replay Voice"
              className="text-[10px] text-indigo-400 hover:text-indigo-300 underline font-normal cursor-pointer"
            >
              Replay
            </button>
          </div>
          <p className="text-base md:text-lg font-medium text-slate-100 leading-snug line-clamp-3">
            {currentSpeech || "..."}
          </p>
        </div>

        {/* Action Controls: Mic + Text Fallback */}
        <div className="flex items-center gap-2 w-full md:w-auto justify-center flex-shrink-0">
          {/* Big Mic Button */}
          <button
            onClick={onToggleMic}
            className={`relative p-3.5 rounded-xl font-semibold flex items-center gap-2 transition-all duration-200 cursor-pointer ${
              isListening
                ? "bg-rose-500 text-white shadow-lg shadow-rose-500/50 scale-105 animate-pulse"
                : "bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/30"
            }`}
          >
            {isListening ? (
              <>
                <MicOff className="w-5 h-5" />
                <span className="text-xs md:text-sm">Listening...</span>
              </>
            ) : (
              <>
                <Mic className="w-5 h-5" />
                <span className="text-xs md:text-sm">Push to Talk</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Quick Input Bar for Typing Answers or 'Why?' questions */}
      <form onSubmit={handleSubmit} className="mt-2 flex gap-2">
        <input
          type="text"
          value={textInput}
          onChange={(e) => setTextInput(e.target.value)}
          placeholder="Or type an answer / ask a 'Why?' question..."
          className="flex-1 bg-slate-900/60 border border-slate-800 focus:border-indigo-500 rounded-xl px-4 py-2 text-sm text-slate-200 placeholder:text-slate-500 outline-none transition-colors"
        />
        <button
          type="submit"
          disabled={!textInput.trim()}
          className="bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 px-4 py-2 rounded-xl text-sm font-medium transition-colors flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
        >
          <span>Send</span>
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
};
