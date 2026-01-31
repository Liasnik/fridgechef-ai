"use client";

import React, { useMemo } from "react";
import { Recipe } from "../types";
import {
  Clock,
  Flame,
  ChefHat,
  AlertCircle,
  ArrowRight,
  Heart,
  Gauge,
} from "lucide-react";
import { useAppStore } from "../store/useAppStore";
import { AppView } from "../types";
import { translations } from "../utils/translations";

interface RecipeCardProps {
  recipe: Recipe;
}

export const getRecipeGradient = (id: string) => {
  const gradients = [
    "from-teal-300 via-emerald-300 to-teal-400",
    "from-orange-200 via-amber-200 to-orange-300",
    "from-rose-300 via-pink-300 to-rose-400",
    "from-indigo-300 via-blue-300 to-indigo-400",
    "from-violet-300 via-purple-300 to-violet-400",
    "from-cyan-300 via-sky-300 to-cyan-400",
  ];
  // Default to first if id is missing or can't be computed
  const val = (id || "default")
    .split("")
    .reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return gradients[val % gradients.length];
};

export const RecipeCard: React.FC<RecipeCardProps> = ({ recipe }) => {
  const { setCurrentRecipe, setView, language, favorites, toggleFavorite } =
    useAppStore();
  const t = translations[language];

  const missingCount = recipe.ingredients.filter((i) => !i.inFridge).length;
  const hasAllIngredients = missingCount === 0;
  const isFavorite = favorites.some((r) => r.id === recipe.id);
  const gradientClass = useMemo(
    () => getRecipeGradient(recipe.id),
    [recipe.id],
  );

  const handleSelect = () => {
    setCurrentRecipe(recipe);
    setView(AppView.RECIPE_DETAILS);
  };

  const handleToggleFavorite = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleFavorite(recipe);
  };

  return (
    <div
      className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-md transition-all flex flex-col h-full group relative cursor-pointer"
      onClick={handleSelect}
    >
      <div
        className={`h-12 relative overflow-hidden bg-gradient-to-br ${gradientClass}`}
      >
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              "radial-gradient(circle, #fff 1px, transparent 1px)",
            backgroundSize: "8px 8px",
          }}
        ></div>
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent -translate-x-full group-hover:animate-shimmer" />
        <button
          onClick={handleToggleFavorite}
          className="absolute top-2 right-2 p-1.5 rounded-full transition-all z-10 hover:bg-white/20"
        >
          <Heart
            size={16}
            className={`transition-colors drop-shadow-sm ${isFavorite ? "fill-white text-white" : "text-white/90 hover:text-white"}`}
          />
        </button>
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <h3 className="text-lg font-bold text-slate-900 mb-2 leading-tight group-hover:text-emerald-700 transition-colors">
          {recipe.title}
        </h3>
        <p className="text-sm text-slate-500 mb-4 line-clamp-2">
          {recipe.description}
        </p>

        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 mb-4">
          <div className="flex items-center gap-1 bg-slate-50 px-2 py-1 rounded-md border border-slate-100">
            <Clock size={12} className="text-emerald-500" />
            <span>{recipe.prepTimeMinutes}m</span>
          </div>
          <div className="flex items-center gap-1 bg-slate-50 px-2 py-1 rounded-md border border-slate-100">
            <Flame size={12} className="text-orange-500" />
            <span>{recipe.calories}</span>
          </div>
          <div className="flex items-center gap-1 bg-slate-50 px-2 py-1 rounded-md border border-slate-100">
            <Gauge size={12} className="text-purple-500" />
            <span>{recipe.difficulty}</span>
          </div>
        </div>

        <div className="mt-auto pt-4 border-t border-slate-100 flex items-center justify-between">
          {hasAllIngredients ? (
            <span className="text-xs font-medium text-emerald-600 flex items-center gap-1">
              <ChefHat size={14} /> {t.youHaveEverything}
            </span>
          ) : (
            <span className="text-xs font-medium text-amber-600 flex items-center gap-1">
              <AlertCircle size={14} /> {t.missing} {missingCount}{" "}
              {missingCount !== 1 ? t.items : t.item}
            </span>
          )}

          <button
            className="bg-slate-50 text-slate-400 p-2 rounded-full group-hover:bg-emerald-600 group-hover:text-white transition-colors"
            aria-label="View Recipe"
          >
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};
