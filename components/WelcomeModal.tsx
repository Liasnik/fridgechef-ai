"use client";

import React, { useState } from "react";
import { useAppStore } from "../store/useAppStore";
import { translations } from "../utils/translations";
import { ExternalLink, Key, Check, X } from "lucide-react";

export const WelcomeModal: React.FC = () => {
  const { language, setApiKey, setHasSeenWelcome } = useAppStore();
  const t = translations[language];
  const [inputKey, setInputKey] = useState("");

  const handleSave = () => {
    if (inputKey.trim()) {
      setApiKey(inputKey.trim());
      setHasSeenWelcome(true);
    }
  };

  const handleSkip = () => {
    setHasSeenWelcome(true);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={handleSkip}
      />

      <div className="bg-white rounded-t-3xl rounded-b-none shadow-2xl w-full max-w-md relative z-10 flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-300">
        <div className="bg-gradient-to-br from-emerald-500 to-teal-600 p-6 text-white text-center relative flex-shrink-0">
          <div className="absolute top-4 right-4">
            <button
              onClick={handleSkip}
              className="p-1 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
            >
              <X size={20} />
            </button>
          </div>
          <div className="w-12 h-12 md:w-16 md:h-16 bg-white/20 backdrop-blur-md rounded-2xl mx-auto mb-3 md:mb-4 flex items-center justify-center rotate-3">
            <Key size={24} className="md:w-8 md:h-8 text-white" />
          </div>
          <h2 className="text-xl md:text-2xl font-bold mb-1">
            {t.welcome.title}
          </h2>
          <p className="text-emerald-50 font-medium opacity-90 text-sm md:text-base">
            {t.welcome.subtitle}
          </p>
        </div>

        <div className="p-6 md:p-8 overflow-y-auto">
          <p className="text-slate-600 text-sm mb-6 leading-relaxed text-center">
            {t.welcome.description}
          </p>

          <div className="space-y-4 mb-6 md:mb-8">
            <a
              href="https://aistudio.google.com/app/apikey"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 p-3 md:p-4 rounded-xl border border-emerald-100 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 transition-colors group"
            >
              <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center shadow-sm flex-shrink-0">
                <ExternalLink size={16} className="text-emerald-600" />
              </div>
              <span className="font-medium text-sm flex-1 leading-tight">
                {t.welcome.step1}
              </span>
            </a>

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wide mb-2 pl-1">
                {t.welcome.step2}
              </label>
              <input
                type="text"
                value={inputKey}
                onChange={(e) => setInputKey(e.target.value)}
                placeholder="AIzaSy..."
                className="w-full p-3 md:p-4 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-mono text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none focus:bg-white transition-all"
              />
            </div>
          </div>

          <div className="space-y-3">
            <button
              onClick={handleSave}
              disabled={!inputKey.trim()}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white rounded-xl font-bold text-lg shadow-lg shadow-emerald-200 hover:shadow-xl transition-all flex items-center justify-center gap-2"
            >
              <Check size={20} strokeWidth={3} />
              {t.save}
            </button>

            <button
              onClick={handleSkip}
              className="w-full py-2 text-slate-400 hover:text-slate-600 text-sm font-medium transition-colors"
            >
              {t.welcome.skip}
            </button>
          </div>

          <p className="mt-4 md:mt-6 text-center text-sm font-medium text-slate-500">
            {t.welcome.addLater}
          </p>
        </div>
      </div>
    </div>
  );
};
