"use client";

import React, { useRef, useState, useEffect } from "react";
import { Mic, Loader2, Sparkles, AlertCircle, MicOff } from "lucide-react";
import { useAppStore } from "../store/useAppStore";
import { translations } from "../utils/translations";
import {
  transcribeUserQuery,
  generateRecipesFromPrompt,
} from "../services/geminiService";

export const VoiceRequest: React.FC = () => {
  const {
    language,
    selectedFilter,
    servingsCount,
    setRecipes,
    setGeneratingRecipes,
    isGeneratingRecipes,
    setError,
    setCurrentImage,
    setIngredients,
  } = useAppStore();

  const t = translations[language];

  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transcribedText, setTranscribedText] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [loadingStage, setLoadingStage] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // Silence Detection Refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const maxVolumeRef = useRef<number>(0);
  const animationFrameRef = useRef<number | null>(null);

  const startTimeRef = useRef<number>(0);
  const shouldProcessRef = useRef<boolean>(false);
  const MIN_HOLD_DURATION = 800; // ms
  const SILENCE_THRESHOLD = 10;

  useEffect(() => {
    if (!isGeneratingRecipes) {
      setLoadingStage(0);
      return;
    }

    const timer1 = setTimeout(() => setLoadingStage(1), 8000);
    const timer2 = setTimeout(() => setLoadingStage(2), 18000);
    const timer3 = setTimeout(() => setLoadingStage(3), 25000);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
    };
  }, [isGeneratingRecipes]);

  const getLoadingMessage = () => {
    if (loadingStage === 3) return t.thinking3;
    if (loadingStage === 2) return t.almostReady;
    if (loadingStage === 1) return t.thinking2;
    return t.thinking;
  };

  const startRecording = async () => {
    setLocalError(null);
    setTranscribedText(null);
    maxVolumeRef.current = 0;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      const AudioContextClass =
        (window as any).AudioContext || (window as any).webkitAudioContext;
      const audioContext = new AudioContextClass();
      const analyser = audioContext.createAnalyser();
      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);

      analyser.fftSize = 256;
      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      audioContextRef.current = audioContext;
      analyserRef.current = analyser;
      sourceRef.current = source;

      const checkVolume = () => {
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          sum += dataArray[i];
        }
        const average = sum / bufferLength;
        if (average > maxVolumeRef.current) {
          maxVolumeRef.current = average;
        }
        animationFrameRef.current = requestAnimationFrame(checkVolume);
      };
      checkVolume();

      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      shouldProcessRef.current = true;
      startTimeRef.current = Date.now();

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        if (animationFrameRef.current)
          cancelAnimationFrame(animationFrameRef.current);
        if (sourceRef.current) sourceRef.current.disconnect();
        if (audioContextRef.current) {
          audioContextRef.current.close();
          audioContextRef.current = null;
        }

        stream.getTracks().forEach((track) => track.stop());

        if (!shouldProcessRef.current) {
          setIsProcessing(false);
          setIsRecording(false);
          return;
        }

        if (maxVolumeRef.current < SILENCE_THRESHOLD) {
          setLocalError("No sound detected. Is mic muted?");
          setIsProcessing(false);
          setIsRecording(false);
          return;
        }

        await processAudio();
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Mic Error:", err);
      setLocalError("Could not access microphone.");
    }
  };

  const stopRecording = () => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state === "recording"
    ) {
      mediaRecorderRef.current.stop();
      if (
        shouldProcessRef.current &&
        maxVolumeRef.current >= SILENCE_THRESHOLD
      ) {
        setIsProcessing(true);
      }
      setIsRecording(false);
    }
  };

  const processAudio = async () => {
    if (chunksRef.current.length === 0) {
      setIsProcessing(false);
      return;
    }

    const blob = new Blob(chunksRef.current, { type: "audio/webm" });
    const reader = new FileReader();

    reader.onloadend = async () => {
      const base64String = reader.result as string;
      const base64Data = base64String.split(",")[1];

      try {
        const text = await transcribeUserQuery(
          base64Data,
          "audio/webm",
          language,
        );

        if (!text || text.trim().length === 0) {
          setLocalError("Sorry, I didn't hear anything.");
          setIsProcessing(false);
          return;
        }

        setTranscribedText(text);
        setGeneratingRecipes(true);
        setCurrentImage(null);
        setIngredients([]);

        const recipes = await generateRecipesFromPrompt(
          text,
          selectedFilter,
          language,
          servingsCount,
        );

        setRecipes(recipes);
      } catch (error: any) {
        console.error("Voice Request Failed:", error);
        setLocalError("Failed to process voice request.");
        setError("Failed to process voice request.");
      } finally {
        setIsProcessing(false);
        setGeneratingRecipes(false);
      }
    };

    reader.readAsDataURL(blob);
  };

  const handleStart = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isProcessing && !isGeneratingRecipes) {
      startRecording();
    }
  };

  const handleEnd = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();

    if (isRecording) {
      const duration = Date.now() - startTimeRef.current;

      if (duration < MIN_HOLD_DURATION) {
        shouldProcessRef.current = false;
        setLocalError("Hold button longer to speak");
        setTimeout(() => setLocalError(null), 2000);
      }

      stopRecording();
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto mb-10 px-4">
      <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-2xl p-6 border border-emerald-100 shadow-sm relative overflow-hidden">
        <div className="flex items-center gap-2 mb-2 text-emerald-800 font-semibold">
          <Sparkles size={18} className="text-emerald-500" />
          {t.askAi}
        </div>
        <p className="text-slate-500 text-sm mb-6">{t.voicePromptHint}</p>

        <div className="flex flex-col items-center justify-center gap-4">
          <button
            onMouseDown={handleStart}
            onMouseUp={handleEnd}
            onMouseLeave={handleEnd}
            onTouchStart={handleStart}
            onTouchEnd={handleEnd}
            disabled={isProcessing || isGeneratingRecipes}
            className={`relative w-24 h-24 rounded-full flex items-center justify-center transition-all duration-300 shadow-lg select-none touch-none ${
              isRecording
                ? "bg-red-500 text-white scale-110 shadow-red-200"
                : isProcessing || isGeneratingRecipes
                  ? "bg-slate-100 text-slate-400 cursor-wait"
                  : "bg-white text-emerald-600 border-2 border-emerald-100 hover:border-emerald-300 hover:scale-105"
            }`}
            style={{ WebkitTapHighlightColor: "transparent" }}
          >
            {isRecording && (
              <span className="absolute inset-0 rounded-full bg-red-500 animate-ping opacity-75" />
            )}

            {isProcessing || isGeneratingRecipes ? (
              <Loader2 size={32} className="animate-spin" />
            ) : (
              <Mic size={32} fill={isRecording ? "currentColor" : "none"} />
            )}
          </button>

          <div className="text-center h-8 flex items-center justify-center">
            {isRecording && (
              <span className="text-red-500 font-bold animate-pulse text-lg">
                {t.listening}
              </span>
            )}
            {(isProcessing || isGeneratingRecipes) && (
              <span className="text-emerald-600 font-medium animate-pulse">
                {isGeneratingRecipes ? getLoadingMessage() : t.processingVoice}
              </span>
            )}
            {!isRecording &&
              !isProcessing &&
              !isGeneratingRecipes &&
              !localError && (
                <span className="text-slate-700 font-bold text-lg uppercase tracking-wide">
                  {t.holdToSpeak}
                </span>
              )}
            {localError && (
              <span
                className={`text-sm font-bold flex items-center justify-center gap-1 px-3 py-1 rounded-full ${localError.includes("mic") ? "bg-amber-100 text-amber-700" : "bg-red-50 text-red-500"}`}
              >
                {localError.includes("mic") ? (
                  <MicOff size={14} />
                ) : (
                  <AlertCircle size={14} />
                )}{" "}
                {localError}
              </span>
            )}
          </div>

          {transcribedText && !isRecording && (
            <div className="mt-2 bg-white/60 px-4 py-2 rounded-lg border border-emerald-100 text-emerald-900 text-sm italic">
              "{transcribedText}"
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
