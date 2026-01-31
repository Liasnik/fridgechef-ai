"use client";

import React, { useState, useEffect, useRef } from "react";
import { useAppStore } from "../store/useAppStore";
import { AppView } from "../types";
import {
  X,
  ChevronLeft,
  ChevronRight,
  Volume2,
  Loader2,
  VolumeX,
} from "lucide-react";
import { speakText, playAudioBuffer } from "../services/geminiService";
import { translations } from "../utils/translations";

export const CookingMode: React.FC = () => {
  const { currentRecipe, setView, language } = useAppStore();
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(true);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const timersRef = useRef<number[]>([]);

  const t = translations[language];

  if (!currentRecipe) return null;

  const steps = currentRecipe.instructions;
  const progress = ((currentStepIndex + 1) / steps.length) * 100;

  useEffect(() => {
    let isMounted = true;

    const initAudioGuide = async () => {
      setIsLoadingAudio(true);
      try {
        const separator = ". ";
        const fullText = steps.join(separator);

        const buffer = await speakText(fullText);

        if (!isMounted) return;

        setIsLoadingAudio(false);
        setIsPlaying(true);

        const source = await playAudioBuffer(buffer);
        audioSourceRef.current = source;

        source.onended = () => {
          if (isMounted) setIsPlaying(false);
        };

        const totalChars = fullText.length;
        const totalDuration = buffer.duration;
        let accumulatedTime = 0;

        timersRef.current.forEach((id) => clearTimeout(id));
        timersRef.current = [];

        steps.forEach((step, index) => {
          if (index === steps.length - 1) return;

          const stepLength = step.length + separator.length;
          const stepDuration = (stepLength / totalChars) * totalDuration;

          accumulatedTime += stepDuration;

          const timerId = setTimeout(() => {
            if (isMounted) {
              setCurrentStepIndex((prev) => {
                if (prev === index) return index + 1;
                return prev;
              });
            }
          }, accumulatedTime * 1000);

          timersRef.current.push(timerId as unknown as number);
        });
      } catch (error) {
        console.error("Audio Init Failed", error);
        if (isMounted) {
          setIsLoadingAudio(false);
          setIsPlaying(false);
        }
      }
    };

    initAudioGuide();

    return () => {
      isMounted = false;
      if (audioSourceRef.current) {
        try {
          audioSourceRef.current.stop();
        } catch (e) {}
      }
      timersRef.current.forEach((id) => clearTimeout(id));
    };
  }, []);

  const handleNext = () => {
    if (currentStepIndex < steps.length - 1) {
      setCurrentStepIndex((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex((prev) => prev - 1);
    }
  };

  const toggleMute = () => {
    if (isPlaying && audioSourceRef.current) {
      audioSourceRef.current.stop();
      setIsPlaying(false);
      timersRef.current.forEach((id) => clearTimeout(id));
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") handleNext();
      if (e.key === "ArrowLeft") handlePrev();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentStepIndex]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900 text-white flex flex-col">
      <div className="p-6 flex items-center justify-between">
        <div className="flex flex-col">
          <h2 className="text-xl font-bold text-emerald-400">
            {currentRecipe.title}
          </h2>
          <span className="text-slate-400 text-sm">
            {t.step} {currentStepIndex + 1} {t.of} {steps.length}
          </span>
        </div>
        <div className="flex items-center gap-4">
          {isPlaying && (
            <button
              onClick={toggleMute}
              className="bg-white/10 hover:bg-white/20 p-3 rounded-full transition-colors text-emerald-400 animate-pulse"
              title="Stop Audio"
            >
              <Volume2 size={24} />
            </button>
          )}
          {!isPlaying && !isLoadingAudio && (
            <div className="bg-white/5 p-3 rounded-full text-slate-500">
              <VolumeX size={24} />
            </div>
          )}
          <button
            onClick={() => setView(AppView.RECIPE_DETAILS)}
            className="bg-white/10 hover:bg-white/20 p-3 rounded-full transition-colors"
          >
            <X size={24} />
          </button>
        </div>
      </div>

      <div className="w-full bg-slate-800 h-2">
        <div
          className="bg-emerald-500 h-full transition-all duration-500 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="flex-1 flex items-center justify-center p-8 md:p-16 relative overflow-y-auto">
        <div className="w-full max-w-4xl text-center">
          {isLoadingAudio && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-slate-800/80 px-4 py-2 rounded-full text-emerald-400 text-sm font-medium border border-slate-700">
              <Loader2 size={16} className="animate-spin" />
              Generating Audio Guide...
            </div>
          )}

          <div
            className="text-3xl md:text-5xl font-bold leading-tight transition-all animate-in fade-in slide-in-from-bottom-4 duration-500"
            key={currentStepIndex}
          >
            {steps[currentStepIndex]}
          </div>
        </div>
      </div>

      <div className="p-8 flex items-center justify-between bg-slate-800/50 backdrop-blur-md border-t border-white/5">
        <button
          onClick={handlePrev}
          disabled={currentStepIndex === 0}
          className={`flex items-center gap-2 px-6 py-3 rounded-xl font-medium transition-colors ${
            currentStepIndex === 0
              ? "text-slate-600 cursor-not-allowed"
              : "text-white hover:bg-white/10"
          }`}
        >
          <ChevronLeft size={24} />
          {t.previous}
        </button>

        <div className="flex gap-2">
          {steps.map((_, idx) => (
            <div
              key={idx}
              className={`w-2 h-2 rounded-full transition-colors ${
                idx === currentStepIndex ? "bg-emerald-500" : "bg-slate-700"
              }`}
            />
          ))}
        </div>

        <button
          onClick={handleNext}
          disabled={currentStepIndex === steps.length - 1}
          className={`flex items-center gap-2 px-6 py-3 rounded-xl font-medium transition-colors ${
            currentStepIndex === steps.length - 1
              ? "text-slate-600 cursor-not-allowed"
              : "bg-white text-slate-900 hover:bg-slate-200"
          }`}
        >
          {t.next}
          <ChevronRight size={24} />
        </button>
      </div>
    </div>
  );
};
