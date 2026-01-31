"use client";

import React, { useMemo } from "react";
import { useAppStore } from "../store/useAppStore";
import { AppView } from "../types";
import {
  ArrowLeft,
  Clock,
  Flame,
  Users,
  Play,
  Plus,
  Check,
  Heart,
  Gauge,
} from "lucide-react";
import { translations } from "../utils/translations";
import { getRecipeGradient } from "./RecipeCard";

export const RecipeDetail: React.FC = () => {
  const {
    currentRecipe,
    setView,
    previousView,
    toggleIngredientInShoppingList,
    shoppingList,
    language,
    favorites,
    toggleFavorite,
  } = useAppStore();
  const t = translations[language];

  const gradientClass = useMemo(
    () => (currentRecipe ? getRecipeGradient(currentRecipe.id) : ""),
    [currentRecipe?.id],
  );

  if (!currentRecipe) return null;

  const isInShoppingList = (ingredientName: string) =>
    shoppingList.some(
      (item) => item.name.toLowerCase() === ingredientName.toLowerCase(),
    );

  const isFavorite = favorites.some((r) => r.id === currentRecipe.id);

  return (
    <div className="max-w-4xl mx-auto pb-20 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={() => setView(previousView)}
          className="flex items-center gap-2 text-slate-500 hover:text-emerald-600 transition-colors font-medium bg-white px-4 py-2 rounded-full shadow-sm border border-slate-200"
        >
          <ArrowLeft size={18} />
          {t.backToRecipes}
        </button>

        <button
          onClick={() => toggleFavorite(currentRecipe)}
          className={`p-2 rounded-full border transition-all flex items-center gap-2 px-4 shadow-sm ${
            isFavorite
              ? "bg-rose-50 border-rose-200 text-rose-600"
              : "bg-white border-slate-200 text-slate-500 hover:border-rose-200 hover:text-rose-500"
          }`}
        >
          <Heart size={18} className={isFavorite ? "fill-rose-600" : ""} />
          <span className="text-sm font-medium">{t.favorites}</span>
        </button>
      </div>

      <div className="bg-white rounded-3xl shadow-lg border border-slate-200 overflow-hidden">
        <div
          className={`min-h-[160px] md:min-h-[192px] w-full relative bg-gradient-to-br ${gradientClass} flex flex-col overflow-hidden`}
        >
          <div
            className="absolute inset-0 opacity-30"
            style={{
              backgroundImage:
                "radial-gradient(circle, #fff 1px, transparent 1px)",
              backgroundSize: "16px 16px",
            }}
          ></div>
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent"></div>
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
          <div className="absolute top-10 left-10 w-20 h-20 bg-white/10 rounded-full blur-xl"></div>

          <div className="p-6 md:p-8 w-full flex-grow flex flex-col relative z-10">
            <div className="flex-grow flex items-center">
              <h1 className="text-xl md:text-4xl font-bold text-white leading-tight drop-shadow-md break-words">
                {currentRecipe.title}
              </h1>
            </div>
            <div className="flex flex-wrap gap-2 mt-4">
              {currentRecipe.dietaryTags.map((tag) => (
                <span
                  key={tag}
                  className="bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-xs font-semibold text-white shadow-sm"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="p-6 md:p-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <div className="flex flex-col items-center justify-center p-4 bg-slate-50 rounded-2xl border border-slate-100 text-center">
              <Clock size={24} className="text-emerald-500 mb-2" />
              <p className="text-xs text-slate-500 uppercase font-bold tracking-wide">
                {t.prepTime}
              </p>
              <p className="font-semibold text-slate-800">
                {currentRecipe.prepTimeMinutes} m
              </p>
            </div>
            <div className="flex flex-col items-center justify-center p-4 bg-slate-50 rounded-2xl border border-slate-100 text-center">
              <Flame size={24} className="text-orange-500 mb-2" />
              <p className="text-xs text-slate-500 uppercase font-bold tracking-wide">
                {t.calories}
              </p>
              <p className="font-semibold text-slate-800">
                {currentRecipe.calories}
              </p>
            </div>
            <div className="flex flex-col items-center justify-center p-4 bg-slate-50 rounded-2xl border border-slate-100 text-center">
              <Users size={24} className="text-blue-500 mb-2" />
              <p className="text-xs text-slate-500 uppercase font-bold tracking-wide">
                {t.servings}
              </p>
              <p className="font-semibold text-slate-800">
                {currentRecipe.servings || 2} ppl
              </p>
            </div>
            <div className="flex flex-col items-center justify-center p-4 bg-slate-50 rounded-2xl border border-slate-100 text-center">
              <Gauge size={24} className="text-purple-500 mb-2" />
              <p className="text-xs text-slate-500 uppercase font-bold tracking-wide">
                {t.difficulty}
              </p>
              <p className="font-semibold text-slate-800">
                {currentRecipe.difficulty}
              </p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-8 md:gap-12">
            <div>
              <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                <span className="w-1 h-6 bg-emerald-500 rounded-full"></span>
                {t.ingredients}
              </h2>
              <ul className="space-y-3">
                {currentRecipe.ingredients.map((ing, idx) => {
                  const inList = isInShoppingList(ing.name);
                  return (
                    <li
                      key={idx}
                      onClick={() => toggleIngredientInShoppingList(ing.name)}
                      className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer group ${
                        inList
                          ? "border-emerald-500 bg-emerald-50 shadow-sm"
                          : "border-slate-100 bg-white hover:border-emerald-200 hover:shadow-sm"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-2 h-2 rounded-full flex-shrink-0 ${ing.inFridge ? "bg-emerald-500" : "bg-rose-400"}`}
                        />
                        <span
                          className={`${ing.inFridge ? "text-slate-800" : "text-slate-500"} ${inList ? "font-medium text-emerald-900" : ""}`}
                        >
                          {ing.name}
                        </span>
                      </div>
                      <div
                        className={`p-1.5 rounded-full transition-colors flex-shrink-0 ${
                          inList
                            ? "bg-emerald-200 text-emerald-700"
                            : "bg-slate-50 text-slate-300 group-hover:bg-emerald-100 group-hover:text-emerald-600"
                        }`}
                      >
                        {inList ? <Check size={16} /> : <Plus size={16} />}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                <span className="w-1 h-6 bg-orange-500 rounded-full"></span>
                {t.instructionsSummary}
              </h2>
              <div className="space-y-6 relative">
                <div className="absolute left-4 top-4 bottom-4 w-0.5 bg-slate-100"></div>

                {currentRecipe.instructions.map((step, idx) => (
                  <div key={idx} className="flex gap-4 relative">
                    <span className="flex-shrink-0 w-8 h-8 rounded-full bg-white border-2 border-slate-100 text-slate-500 font-bold flex items-center justify-center text-sm z-10 shadow-sm">
                      {idx + 1}
                    </span>
                    <p className="text-slate-600 text-sm leading-relaxed pt-1.5">
                      {step}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-10 pt-8 border-t border-slate-100 flex justify-center sticky bottom-4">
            <button
              onClick={() => setView(AppView.COOKING_MODE)}
              className="group bg-emerald-600 text-white pl-8 pr-10 py-4 rounded-full font-bold text-lg shadow-xl shadow-emerald-200 hover:bg-emerald-700 hover:shadow-emerald-300 hover:scale-105 transition-all flex items-center gap-3"
            >
              <span className="bg-white/10 p-2 rounded-full group-hover:bg-white/20 transition-colors">
                <Play size={20} fill="currentColor" />
              </span>
              {t.startCooking}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
