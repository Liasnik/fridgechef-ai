"use client";

import React, { useState, useRef } from "react";
import { useAppStore } from "../store/useAppStore";
import {
  ShoppingCart,
  Trash2,
  Plus,
  Check,
  Mic,
  Square,
  Loader2,
  AlertCircle,
  MicOff,
} from "lucide-react";
import { translations } from "../utils/translations";
import { extractShoppingItemsFromAudio } from "../services/geminiService";
import { SwipeableItem } from "./SwipeableItem";

interface ShoppingListProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ShoppingList: React.FC<ShoppingListProps> = ({
  isOpen,
  onClose,
}) => {
  const {
    shoppingList,
    toggleShoppingItem,
    removeFromShoppingList,
    addToShoppingList,
    language,
  } = useAppStore();
  const [newItem, setNewItem] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const audioContextRef = useRef<AudioContext | null>(null);
  const maxVolumeRef = useRef<number>(0);
  const animationFrameRef = useRef<number | null>(null);
  const SILENCE_THRESHOLD = 10;

  const t = translations[language];

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (newItem.trim()) {
      addToShoppingList(newItem.trim());
      setNewItem("");
      setError(null);
    }
  };

  const startRecording = async () => {
    setError(null);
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
      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      audioContextRef.current = audioContext;

      const checkVolume = () => {
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
        const avg = sum / dataArray.length;
        if (avg > maxVolumeRef.current) maxVolumeRef.current = avg;
        animationFrameRef.current = requestAnimationFrame(checkVolume);
      };
      checkVolume();

      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        if (animationFrameRef.current)
          cancelAnimationFrame(animationFrameRef.current);
        if (audioContextRef.current) {
          audioContextRef.current.close();
          audioContextRef.current = null;
        }
        stream.getTracks().forEach((track) => track.stop());

        if (maxVolumeRef.current < SILENCE_THRESHOLD) {
          setIsRecording(false);
          setError("No sound detected. Mic muted?");
          return;
        }

        setIsRecording(false);
        setIsTranscribing(true);

        const blob = new Blob(chunksRef.current, { type: "audio/webm" });

        const reader = new FileReader();
        reader.readAsDataURL(blob);
        reader.onloadend = async () => {
          const base64String = reader.result as string;
          const base64Data = base64String.split(",")[1];

          try {
            const text = await extractShoppingItemsFromAudio(
              base64Data,
              "audio/webm",
              language,
            );
            if (text) {
              const items = text.split(",");
              items.forEach((item) => {
                const trimmed = item.trim();
                if (trimmed.length > 0) {
                  addToShoppingList(trimmed);
                }
              });
              setNewItem("");
            }
          } catch (error: any) {
            console.error("Transcription failed", error);
            setError("Voice recognition failed.");
          } finally {
            setIsTranscribing(false);
          }
        };
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Error accessing mic", err);
      setError("Microphone access denied or unavailable.");
    }
  };

  const stopRecording = () => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state === "recording"
    ) {
      mediaRecorderRef.current.stop();
    }
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div
        className="absolute inset-0 bg-black/20 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="absolute right-0 top-0 bottom-0 w-full max-w-md bg-white shadow-2xl transform transition-transform duration-300 flex flex-col">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-emerald-600 text-white">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <ShoppingCart size={20} />
            {t.shoppingList}
          </h2>
          <button
            onClick={onClose}
            className="hover:bg-emerald-500 p-1 rounded-full transition-colors"
          >
            <Check size={20} />
          </button>
        </div>

        <div className="p-4 bg-slate-50 border-b border-slate-200">
          {error && (
            <div
              className={`mb-3 p-2 border rounded text-xs flex items-center gap-1 font-medium ${error.includes("muted") ? "bg-amber-50 border-amber-200 text-amber-700" : "bg-red-50 border-red-200 text-red-600"}`}
            >
              {error.includes("muted") ? (
                <MicOff size={14} />
              ) : (
                <AlertCircle size={14} />
              )}
              {error}
            </div>
          )}
          <form onSubmit={handleAdd} className="flex gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                value={newItem}
                onChange={(e) => {
                  setNewItem(e.target.value);
                  if (error) setError(null);
                }}
                placeholder={isTranscribing ? t.transcribing : t.addManually}
                disabled={isTranscribing}
                className="w-full px-4 py-2 pr-10 rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none disabled:bg-slate-100"
              />
              {isTranscribing && (
                <div className="absolute right-3 top-2.5">
                  <Loader2
                    size={16}
                    className="animate-spin text-emerald-600"
                  />
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={toggleRecording}
              disabled={isTranscribing}
              className={`p-2 rounded-lg transition-all ${
                isRecording
                  ? "bg-red-50 text-red-600 border border-red-200 animate-pulse"
                  : "bg-white text-slate-500 border border-slate-300 hover:text-emerald-600 hover:border-emerald-300"
              }`}
            >
              {isRecording ? (
                <Square size={20} fill="currentColor" />
              ) : (
                <Mic size={20} />
              )}
            </button>

            <button
              type="submit"
              disabled={isRecording || isTranscribing}
              className="bg-emerald-600 text-white p-2 rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-50"
            >
              <Plus size={20} />
            </button>
          </form>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {shoppingList.length === 0 ? (
            <div className="text-center text-slate-400 py-10">
              <ShoppingCart size={48} className="mx-auto mb-3 opacity-20" />
              <p>{t.listEmpty}</p>
            </div>
          ) : (
            shoppingList.map((item) => (
              <SwipeableItem
                key={item.id}
                onDelete={() => removeFromShoppingList(item.id)}
                className="rounded-lg"
              >
                <div
                  className={`flex items-center gap-3 p-3 border transition-all rounded-lg ${
                    item.checked
                      ? "bg-slate-100 border-slate-200"
                      : "bg-white border-slate-200 hover:border-emerald-200"
                  }`}
                >
                  <button
                    onClick={() => toggleShoppingItem(item.id)}
                    className={`flex-shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${
                      item.checked
                        ? "bg-emerald-500 border-emerald-500 text-white"
                        : "border-slate-300 text-transparent hover:border-emerald-400"
                    }`}
                  >
                    <Check size={14} />
                  </button>
                  <span
                    className={`flex-1 font-medium ${item.checked ? "line-through text-slate-500" : "text-slate-700"}`}
                  >
                    {item.name}
                  </span>
                  <button
                    onClick={() => removeFromShoppingList(item.id)}
                    className="text-slate-400 hover:text-red-500 transition-colors p-1 md:block hidden"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </SwipeableItem>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
