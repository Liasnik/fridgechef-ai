"use client";

import React, { useRef, useState, useEffect } from "react";
import {
  Camera,
  Upload,
  Loader2,
  Image as ImageIcon,
  X,
  RefreshCw,
} from "lucide-react";
import {
  identifyIngredients,
  generateRecipes,
} from "../services/geminiService";
import { useAppStore } from "../store/useAppStore";
import { translations } from "../utils/translations";

export const ImageUploader: React.FC = () => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [loadingStage, setLoadingStage] = useState(0);

  const {
    setIngredients,
    ingredients,
    setAnalyzing,
    isAnalyzing,
    setGeneratingRecipes,
    isGeneratingRecipes,
    setRecipes,
    setError,
    selectedFilter,
    language,
    servingsCount,
    currentImage,
    setCurrentImage,
    addToPantry,
    pantry,
  } = useAppStore();

  const t = translations[language];

  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, []);

  useEffect(() => {
    if (!isGeneratingRecipes) {
      setLoadingStage(0);
      return;
    }

    const timer1 = setTimeout(() => setLoadingStage(1), 8000);
    const timer2 = setTimeout(() => setLoadingStage(2), 18000);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, [isGeneratingRecipes]);

  const stopCameraStream = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }
  };

  const startCamera = async () => {
    try {
      setIsCameraOpen(true);
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });

      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 100);
    } catch (err) {
      console.error("Error accessing camera:", err);
      setError(
        "Could not access camera. Please check permissions or use Upload instead.",
      );
      setIsCameraOpen(false);
    }
  };

  const stopCamera = () => {
    stopCameraStream();
    setIsCameraOpen(false);
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const video = videoRef.current;
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg");

        stopCamera();
        setCurrentImage(dataUrl);

        const base64Data = dataUrl.split(",")[1];
        processImage(base64Data, "image/jpeg");
      }
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = reader.result as string;
      setCurrentImage(base64String);
      const base64Data = base64String.split(",")[1];
      await processImage(base64Data, file.type);
    };
    reader.readAsDataURL(file);
  };

  const processImage = async (base64Data: string, mimeType: string) => {
    try {
      setAnalyzing(true);
      setError(null);

      const detectedIngredients = await identifyIngredients(
        base64Data,
        mimeType,
        language,
      );

      setIngredients(detectedIngredients);
      setAnalyzing(false);

      if (detectedIngredients.length > 0) {
        detectedIngredients.forEach((item) => {
          const exists = pantry.some(
            (p) => p.name.toLowerCase() === item.toLowerCase(),
          );
          if (!exists) {
            addToPantry({
              name: item,
              quantity: "",
              expiryDate: "",
            });
          }
        });

        setGeneratingRecipes(true);
        const recipes = await generateRecipes(
          detectedIngredients,
          selectedFilter,
          language,
          servingsCount,
          [],
        );
        setRecipes(recipes);
        setGeneratingRecipes(false);
      } else {
        setError("No ingredients found in photo.");
      }
    } catch (err) {
      console.error(err);
      setError(
        "Failed to process image. Please try again or use a different photo.",
      );
      setAnalyzing(false);
      setGeneratingRecipes(false);
    }
  };

  const handleRegenerateRecipes = async () => {
    if (ingredients.length === 0) return;

    setGeneratingRecipes(true);
    setError(null);
    try {
      const recipes = await generateRecipes(
        ingredients,
        selectedFilter,
        language,
        servingsCount,
        [],
      );
      setRecipes(recipes);
    } catch (e) {
      console.error("Failed to regenerate recipes", e);
      setError("Failed to generate new recipes. Please try again.");
    } finally {
      setGeneratingRecipes(false);
    }
  };

  const getLoadingMessage = () => {
    if (isAnalyzing) return t.analyzing;
    if (loadingStage === 2) return t.thinking3;
    if (loadingStage === 1) return t.thinking2;
    return t.thinking;
  };

  if (isCameraOpen) {
    return (
      <div className="w-full max-w-2xl mx-auto mb-8 bg-black rounded-2xl overflow-hidden relative shadow-xl border border-slate-800">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-[400px] object-cover"
        />

        <div className="absolute inset-x-0 bottom-0 p-6 bg-gradient-to-t from-black/80 to-transparent flex justify-center items-center gap-8">
          <button
            onClick={stopCamera}
            className="bg-white/20 backdrop-blur-md p-3 rounded-full text-white hover:bg-white/30 transition-all"
            title="Close Camera"
          >
            <X size={24} />
          </button>

          <button
            onClick={capturePhoto}
            className="bg-white p-1.5 rounded-full hover:scale-105 transition-transform shadow-lg shadow-black/50"
            title="Take Photo"
          >
            <div className="w-14 h-14 rounded-full border-4 border-emerald-600 bg-white flex items-center justify-center">
              <div className="w-10 h-10 bg-emerald-600 rounded-full" />
            </div>
          </button>

          <div className="w-12" />
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto mb-8">
      {!currentImage ? (
        <div className="border-2 border-dashed border-slate-300 rounded-2xl p-10 text-center hover:bg-slate-50 transition-colors cursor-pointer group flex flex-col items-center justify-center min-h-[300px]">
          <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <Camera size={32} />
          </div>
          <h3 className="text-xl font-semibold text-slate-800 mb-2">
            {t.snapFridge}
          </h3>
          <p className="text-slate-500 mb-8 max-w-sm">{t.takePhotoText}</p>

          <div className="flex flex-col sm:flex-row gap-4 w-full justify-center">
            <button
              onClick={startCamera}
              className="bg-emerald-600 text-white px-6 py-3 rounded-xl font-medium shadow-lg shadow-emerald-200 hover:bg-emerald-700 transition-all flex items-center justify-center gap-2 flex-1 max-w-xs"
            >
              <Camera size={18} />
              {t.useCamera}
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="bg-white text-slate-700 border border-slate-200 px-6 py-3 rounded-xl font-medium hover:bg-slate-50 hover:border-emerald-200 transition-all flex items-center justify-center gap-2 flex-1 max-w-xs"
            >
              <Upload size={18} />
              {t.uploadFile}
            </button>
          </div>
          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            accept="image/*"
            onChange={handleFileChange}
          />
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden relative">
          <div className="h-64 w-full bg-slate-100 relative">
            <img
              src={currentImage}
              alt="Fridge"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center p-4">
              {(isAnalyzing || isGeneratingRecipes) && (
                <div className="text-white text-center">
                  <Loader2 size={48} className="animate-spin mx-auto mb-3" />
                  <p className="text-lg font-medium animate-pulse">
                    {getLoadingMessage()}
                  </p>
                </div>
              )}
              {!isAnalyzing && !isGeneratingRecipes && (
                <div className="flex flex-col sm:flex-row gap-4 w-full justify-center px-4">
                  <button
                    onClick={() => {
                      setCurrentImage(null);
                      setIngredients([]);
                      setRecipes([]);
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                    className="bg-white/20 backdrop-blur-md text-white px-6 py-3 rounded-xl hover:bg-white/30 transition-colors flex items-center justify-center gap-2 font-medium"
                  >
                    <ImageIcon size={18} />
                    {t.takeNewPhoto}
                  </button>

                  {ingredients.length > 0 && (
                    <button
                      onClick={handleRegenerateRecipes}
                      className="bg-emerald-500/40 backdrop-blur-md text-white border border-emerald-400/30 px-6 py-3 rounded-xl hover:bg-emerald-500/50 transition-colors flex items-center justify-center gap-2 font-medium shadow-lg"
                    >
                      <RefreshCw size={18} />
                      {t.generateNewRecipes}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
