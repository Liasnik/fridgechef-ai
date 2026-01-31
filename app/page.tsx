"use client";

import { useState, useRef, useEffect } from "react";
import { useAppStore } from "../store/useAppStore";
import { AppView } from "../types";
import { Sidebar } from "../components/Sidebar";
import { ImageUploader } from "../components/ImageUploader";
import { VoiceRequest } from "../components/VoiceRequest";
import { RecipeCard } from "../components/RecipeCard";
import { RecipeDetail } from "../components/RecipeDetail";
import { CookingMode } from "../components/CookingMode";
import { ShoppingList } from "../components/ShoppingList";
import { Pantry } from "../components/Pantry";
import { WelcomeModal } from "../components/WelcomeModal";
import { ShoppingCart, Menu, Heart, ArrowLeft } from "lucide-react";
import { translations } from "../utils/translations";

export default function Home() {
  const {
    view,
    setView,
    recipes,
    ingredients,
    error,
    shoppingList,
    language,
    favorites,
    isShoppingListOpen,
    setShoppingListOpen,
    apiKey,
    hasSeenWelcome,
  } = useAppStore();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [shouldScrollToRecipes, setShouldScrollToRecipes] = useState(false);
  const recipeSectionRef = useRef<HTMLDivElement>(null);
  const mainScrollRef = useRef<HTMLDivElement>(null);

  // Hydration guard to avoid SSR mismatch with Zustand persistence
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    setIsMounted(true);
  }, []);

  const t = translations[language];

  // Watch for recipe updates to trigger scroll
  useEffect(() => {
    if (recipes.length > 0) {
      setShouldScrollToRecipes(true);
    }
  }, [recipes]);

  // Execute scroll when view is Dashboard and flag is set
  useEffect(() => {
    if (
      view === AppView.DASHBOARD &&
      shouldScrollToRecipes &&
      recipeSectionRef.current
    ) {
      const timer = setTimeout(() => {
        recipeSectionRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
        setShouldScrollToRecipes(false);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [view, shouldScrollToRecipes, recipes]);

  // Scroll to top on view change
  useEffect(() => {
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTop = 0;
    }
  }, [view]);

  if (!isMounted) return <div className="h-screen bg-slate-50" />;

  // Cooking mode takes over the whole screen
  if (view === AppView.COOKING_MODE) {
    return <CookingMode />;
  }

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* Welcome Modal for First Time Users */}
      {!apiKey && !hasSeenWelcome && <WelcomeModal />}

      {/* Sidebar Overlay - z-40 */}
      <div
        className={`fixed inset-0 z-40 bg-black/50 md:hidden transition-opacity duration-300 ${
          isMobileMenuOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        onClick={() => setIsMobileMenuOpen(false)}
      />

      {/* Sidebar Container */}
      <div
        className={`fixed md:relative z-[60] h-full transition-transform duration-300 transform ${
          isMobileMenuOpen
            ? "translate-x-0"
            : "-translate-x-full md:translate-x-0"
        }`}
      >
        <Sidebar onCloseMobileMenu={() => setIsMobileMenuOpen(false)} />
      </div>

      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
        {/* Mobile Header */}
        <div className="md:hidden bg-white p-4 flex items-center justify-between border-b border-slate-200">
          <button
            onClick={() => setIsMobileMenuOpen(true)}
            className="p-2 -ml-2 text-slate-600"
          >
            <Menu size={24} />
          </button>
          <span className="font-bold text-emerald-600">{t.fridgeChef}</span>
          <button
            onClick={() => setShoppingListOpen(true)}
            className="p-2 -mr-2 text-slate-600 relative"
          >
            <ShoppingCart size={24} />
            {shoppingList.filter((i) => !i.checked).length > 0 && (
              <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-white" />
            )}
          </button>
        </div>

        {/* Main Content Scroll Area */}
        <div ref={mainScrollRef} className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-6xl mx-auto">
            {/* Floating Shopping Button for Desktop */}
            <button
              onClick={() => setShoppingListOpen(true)}
              className="hidden md:flex absolute top-6 right-8 bg-white p-3 rounded-full shadow-lg text-slate-600 hover:text-emerald-600 transition-all z-20"
              title={t.shoppingList}
            >
              <ShoppingCart size={24} />
              {shoppingList.filter((i) => !i.checked).length > 0 && (
                <span className="absolute top-0 right-0 w-3 h-3 bg-emerald-500 rounded-full border-2 border-white" />
              )}
            </button>

            {error && (
              <div className="bg-red-50 text-red-600 p-4 rounded-xl mb-6 border border-red-100 flex items-center justify-center">
                {error}
              </div>
            )}

            {view === AppView.DASHBOARD && (
              <>
                <div className="text-center mb-10 mt-4 md:mt-10">
                  <h1 className="text-4xl md:text-5xl font-bold text-slate-900 mb-4 tracking-tight">
                    {t.whatsInFridge}
                  </h1>
                  <p className="text-lg text-slate-500 max-w-xl mx-auto">
                    {t.uploadPhotoText}
                  </p>
                </div>

                <ImageUploader />

                {ingredients.length > 0 && (
                  <div className="mb-8 flex flex-wrap gap-2 justify-center">
                    {ingredients.map((ing, i) => (
                      <span
                        key={i}
                        className="bg-white border border-slate-200 text-slate-600 px-3 py-1 rounded-full text-sm shadow-sm"
                      >
                        {ing}
                      </span>
                    ))}
                  </div>
                )}

                <VoiceRequest />

                {recipes.length > 0 && (
                  <div
                    ref={recipeSectionRef}
                    className="animate-in slide-in-from-bottom-8 duration-700"
                  >
                    <div className="flex items-center justify-between mb-6">
                      <h2 className="text-2xl font-bold text-slate-800">
                        {t.suggestedRecipes}
                      </h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-12">
                      {recipes.map((recipe) => (
                        <RecipeCard key={recipe.id} recipe={recipe} />
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            {view === AppView.PANTRY && <Pantry />}

            {view === AppView.FAVORITES && (
              <div className="animate-in fade-in duration-500">
                <div className="flex items-center gap-3 mb-8">
                  <button
                    onClick={() => setView(AppView.DASHBOARD)}
                    className="p-2 -ml-2 mr-1 hover:bg-slate-100 rounded-full transition-colors text-slate-500"
                  >
                    <ArrowLeft size={24} />
                  </button>
                  <div className="bg-rose-100 p-2 rounded-lg text-rose-600">
                    <Heart size={24} fill="currentColor" />
                  </div>
                  <h2 className="text-3xl font-bold text-slate-800">
                    {t.mySavedRecipes}
                  </h2>
                </div>

                {favorites.length === 0 ? (
                  <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-slate-200">
                    <Heart size={48} className="mx-auto text-slate-200 mb-4" />
                    <h3 className="text-lg font-medium text-slate-600">
                      {t.noFavorites}
                    </h3>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-12">
                    {favorites.map((recipe) => (
                      <RecipeCard key={recipe.id} recipe={recipe} />
                    ))}
                  </div>
                )}
              </div>
            )}

            {view === AppView.RECIPE_DETAILS && <RecipeDetail />}
          </div>
        </div>
      </div>

      <ShoppingList
        isOpen={isShoppingListOpen}
        onClose={() => setShoppingListOpen(false)}
      />
    </div>
  );
}
