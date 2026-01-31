"use client";

import React, { useState, useMemo, useRef } from "react";
import { useAppStore } from "../store/useAppStore";
import { translations } from "../utils/translations";
import { AppView, PantryItem } from "../types";
import {
  Package,
  Calendar,
  AlertTriangle,
  Trash2,
  Plus,
  ChefHat,
  Loader2,
  Mic,
  Square,
  Clock,
  ArrowLeft,
  AlertCircle,
  MicOff,
  Edit2,
  X,
  Check,
} from "lucide-react";
import {
  generateRecipes,
  extractShoppingItemsFromAudio,
} from "../services/geminiService";
import { SwipeableItem } from "./SwipeableItem";

export const Pantry: React.FC = () => {
  const {
    pantry,
    addToPantry,
    removeFromPantry,
    updatePantryItem,
    language,
    setRecipes,
    setGeneratingRecipes,
    setError,
    setIngredients,
    selectedFilter,
    servingsCount,
    isGeneratingRecipes,
    setView,
  } = useAppStore();
  const t = translations[language];

  const [localError, setLocalError] = useState<string | null>(null);
  const [newItem, setNewItem] = useState({
    name: "",
    quantity: "",
    expiryDate: "",
  });
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<PantryItem>>({});

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const audioContextRef = useRef<AudioContext | null>(null);
  const maxVolumeRef = useRef<number>(0);
  const animationFrameRef = useRef<number | null>(null);
  const SILENCE_THRESHOLD = 10;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (newItem.name) {
      addToPantry(newItem);
      setNewItem({ name: "", quantity: "", expiryDate: "" });
      setError(null);
      setLocalError(null);
    }
  };

  const startEditing = (item: PantryItem) => {
    setEditingId(item.id);
    setEditForm({
      name: item.name,
      quantity: item.quantity,
      expiryDate: item.expiryDate,
    });
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditForm({});
  };

  const saveEdit = (id: string) => {
    if (editForm.name && editForm.name.trim()) {
      updatePantryItem(id, editForm);
      setEditingId(null);
      setEditForm({});
    }
  };

  const startRecording = async () => {
    setError(null);
    setLocalError(null);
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
          setLocalError("No sound. Is mic muted?");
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
                  addToPantry({ name: trimmed, quantity: "", expiryDate: "" });
                }
              });
              setNewItem({ name: "", quantity: "", expiryDate: "" });
            }
          } catch (error: any) {
            console.error("Transcription failed", error);
            setLocalError("Voice transcription failed.");
          } finally {
            setIsTranscribing(false);
          }
        };
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Error accessing mic", err);
      setLocalError("Microphone access denied.");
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

  const today = new Date();

  const getDaysUntilExpiry = (dateStr: string) => {
    if (!dateStr) return Infinity;
    const expiry = new Date(dateStr);
    const diffTime = expiry.getTime() - today.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const sortedPantry = useMemo(() => {
    return [...pantry].sort((a, b) => {
      const dateA = a.expiryDate
        ? new Date(a.expiryDate).getTime()
        : Number.MAX_SAFE_INTEGER;
      const dateB = b.expiryDate
        ? new Date(b.expiryDate).getTime()
        : Number.MAX_SAFE_INTEGER;
      return dateA - dateB;
    });
  }, [pantry]);

  const expiringItems = useMemo(() => {
    return pantry.filter(
      (item) => item.expiryDate && getDaysUntilExpiry(item.expiryDate) <= 3,
    );
  }, [pantry]);

  const handleGenerateRecipes = async () => {
    if (pantry.length === 0) return;

    setGeneratingRecipes(true);
    setError(null);
    try {
      const ingredients = pantry.map((i) => i.name);
      const expiringNames = expiringItems.map((i) => i.name);

      setIngredients(ingredients);

      const recipes = await generateRecipes(
        ingredients,
        selectedFilter,
        language,
        servingsCount,
        expiringNames,
      );
      setRecipes(recipes);
      setView(AppView.DASHBOARD);
    } catch (err: any) {
      console.error(err);
      setError("Failed to generate recipes from pantry.");
    } finally {
      setGeneratingRecipes(false);
    }
  };

  return (
    <div className="animate-in fade-in duration-500 pb-12">
      <div className="flex items-center gap-3 mb-8">
        <button
          onClick={() => setView(AppView.DASHBOARD)}
          className="p-2 -ml-2 mr-1 hover:bg-slate-100 rounded-full transition-colors text-slate-500"
        >
          <ArrowLeft size={24} />
        </button>
        <div className="bg-amber-100 p-2 rounded-lg text-amber-600">
          <Package size={24} />
        </div>
        <h2 className="text-3xl font-bold text-slate-800">
          {t.pantryManagement}
        </h2>
      </div>

      {expiringItems.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-8 flex items-start gap-3">
          <AlertTriangle
            className="text-amber-500 flex-shrink-0 mt-0.5"
            size={24}
          />
          <div>
            <h3 className="font-bold text-amber-800 mb-1">{t.expiringSoon}</h3>
            <p className="text-amber-700 text-sm">{t.expiringAlert}</p>
          </div>
        </div>
      )}

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 mb-8 relative">
        <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <Plus size={20} className="text-emerald-500" />
          {t.addItem}
        </h3>

        {localError && (
          <div
            className={`absolute top-6 right-6 flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full border animate-in fade-in ${localError.includes("muted") ? "bg-amber-100 text-amber-700 border-amber-200" : "bg-red-50 text-red-500 border-red-100"}`}
          >
            {localError.includes("muted") ? (
              <MicOff size={14} />
            ) : (
              <AlertCircle size={14} />
            )}
            {localError}
          </div>
        )}

        <form
          onSubmit={handleAdd}
          className="flex flex-col md:flex-row gap-4 items-end"
        >
          <div className="flex-1 w-full">
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
              {t.itemName}
            </label>
            <div className="relative flex items-center">
              <input
                type="text"
                required
                value={newItem.name}
                onChange={(e) => {
                  setNewItem({ ...newItem, name: e.target.value });
                  if (localError) setLocalError(null);
                }}
                disabled={isTranscribing}
                className="w-full border border-slate-300 bg-white rounded-lg pl-4 pr-12 py-2 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                placeholder={isTranscribing ? t.transcribing : "e.g. Milk"}
              />
              {isTranscribing && (
                <div className="absolute right-10">
                  <Loader2
                    size={16}
                    className="animate-spin text-emerald-600"
                  />
                </div>
              )}
              <button
                type="button"
                onClick={toggleRecording}
                disabled={isTranscribing}
                className={`absolute right-1 p-1.5 rounded-md transition-all ${
                  isRecording
                    ? "text-red-600 animate-pulse bg-red-50"
                    : "text-slate-400 hover:text-emerald-600"
                }`}
              >
                {isRecording ? (
                  <Square size={18} fill="currentColor" />
                ) : (
                  <Mic size={18} />
                )}
              </button>
            </div>
          </div>
          <div className="w-full md:w-32">
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
              {t.quantity}{" "}
              <span className="text-slate-300 font-normal normal-case">
                (opt)
              </span>
            </label>
            <input
              type="text"
              value={newItem.quantity}
              onChange={(e) =>
                setNewItem({ ...newItem, quantity: e.target.value })
              }
              className="w-full border border-slate-300 bg-white rounded-lg px-4 py-2 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              placeholder="e.g. 1L"
            />
          </div>
          <div className="w-full md:w-48">
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
              {t.expiryDate}{" "}
              <span className="text-slate-300 font-normal normal-case">
                (opt)
              </span>
            </label>
            <input
              type="date"
              value={newItem.expiryDate}
              onChange={(e) =>
                setNewItem({ ...newItem, expiryDate: e.target.value })
              }
              className="w-full border border-slate-300 bg-white rounded-lg px-4 py-2 focus:ring-2 focus:ring-emerald-500 focus:outline-none text-slate-600 [color-scheme:light]"
            />
          </div>
          <div className="w-full md:w-auto">
            <button
              type="submit"
              className="w-full bg-slate-900 text-white px-6 py-2 rounded-lg font-medium hover:bg-emerald-600 transition-colors"
            >
              {t.addItem}
            </button>
          </div>
        </form>
      </div>

      <div className="space-y-2">
        {pantry.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 text-center py-12 px-4">
            <Package size={48} className="mx-auto text-slate-200 mb-4" />
            <p className="text-slate-500">{t.pantryEmpty}</p>
          </div>
        ) : (
          sortedPantry.map((item) => {
            const days = getDaysUntilExpiry(item.expiryDate);
            let statusColor =
              "bg-emerald-100 text-emerald-700 border-emerald-200";
            let label = `${days} ${t.days}`;
            let Icon = Calendar;

            if (days <= 3) {
              statusColor = "bg-red-100 text-red-700 border-red-200";
            } else if (days <= 7) {
              statusColor = "bg-amber-100 text-amber-700 border-amber-200";
            }

            if (days < 0) label = "Expired";

            if (!item.expiryDate) {
              statusColor = "bg-slate-100 text-slate-500 border-slate-200";
              label = "--";
              Icon = Clock;
            }

            if (editingId === item.id) {
              return (
                <div
                  key={item.id}
                  className="bg-blue-50 border border-blue-200 rounded-lg p-3 shadow-sm animate-in fade-in"
                >
                  <div className="flex flex-col gap-3">
                    <input
                      type="text"
                      value={editForm.name || ""}
                      onChange={(e) =>
                        setEditForm({ ...editForm, name: e.target.value })
                      }
                      className="w-full border border-blue-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:border-blue-500"
                      placeholder={t.itemName}
                      autoFocus
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={editForm.quantity || ""}
                        onChange={(e) =>
                          setEditForm({ ...editForm, quantity: e.target.value })
                        }
                        className="w-1/3 border border-blue-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:border-blue-500"
                        placeholder={t.quantity}
                      />
                      <input
                        type="date"
                        value={editForm.expiryDate || ""}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            expiryDate: e.target.value,
                          })
                        }
                        className="flex-1 border border-blue-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:border-blue-500 [color-scheme:light]"
                      />
                    </div>
                    <div className="flex justify-end gap-2 mt-1">
                      <button
                        onClick={cancelEditing}
                        className="p-1.5 bg-white text-slate-500 border border-slate-300 rounded hover:bg-slate-50 transition-colors"
                      >
                        <X size={16} />
                      </button>
                      <button
                        onClick={() => saveEdit(item.id)}
                        className="p-1.5 bg-emerald-600 text-white border border-emerald-600 rounded hover:bg-emerald-700 transition-colors"
                      >
                        <Check size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <SwipeableItem
                key={item.id}
                onDelete={() => removeFromPantry(item.id)}
                className="rounded-lg"
              >
                <div className="p-3 bg-white border border-slate-200 rounded-lg flex items-center justify-between">
                  <div className="flex-1 min-w-0 pr-2">
                    <h4 className="font-semibold text-slate-800 truncate">
                      {item.name}
                    </h4>
                    {item.quantity && (
                      <p className="text-sm text-slate-500 truncate">
                        {item.quantity}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 md:gap-4 shrink-0">
                    <div
                      className={`px-2 py-1 rounded-full text-[10px] md:text-xs font-bold border flex items-center gap-1 md:gap-2 whitespace-nowrap ${statusColor}`}
                    >
                      <Icon size={12} />
                      {label}
                    </div>
                    <div className="flex items-center">
                      <button
                        onClick={() => startEditing(item)}
                        className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-full transition-all"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        onClick={() => removeFromPantry(item.id)}
                        className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-all md:block hidden"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              </SwipeableItem>
            );
          })
        )}
      </div>

      {pantry.length > 0 && (
        <div className="mt-8 flex justify-center">
          <button
            onClick={handleGenerateRecipes}
            disabled={isGeneratingRecipes}
            className="bg-emerald-600 text-white px-8 py-4 rounded-full font-bold text-lg shadow-lg shadow-emerald-200 hover:bg-emerald-700 hover:scale-105 transition-all flex items-center gap-2"
          >
            {isGeneratingRecipes ? (
              <Loader2 className="animate-spin" />
            ) : (
              <ChefHat />
            )}
            {t.generateFromPantry}
          </button>
        </div>
      )}
    </div>
  );
};
