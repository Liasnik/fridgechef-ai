"use client";

import React, { useState } from "react";
import { useAppStore } from "../store/useAppStore";
import { DietaryFilter, Language, AppView } from "../types";
import {
  Utensils,
  Leaf,
  Beef,
  WheatOff,
  CheckCircle2,
  ShoppingCart,
  Globe,
  Heart,
  Users,
  Minus,
  Plus,
  Package,
  ChevronDown,
  ChevronUp,
  Check,
  Key,
  Settings,
  Lock,
  ExternalLink,
  HelpCircle,
  ChevronLeft,
} from "lucide-react";
import { translations } from "../utils/translations";

interface SidebarProps {
  onCloseMobileMenu?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ onCloseMobileMenu }) => {
  const {
    selectedFilter,
    setFilter,
    shoppingList,
    language,
    setLanguage,
    setView,
    view,
    setShoppingListOpen,
    servingsCount,
    setServingsCount,
    apiKey,
    setApiKey,
  } = useAppStore();
  const t = translations[language];
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [tempKey, setTempKey] = useState(apiKey);

  const filters = [
    { label: DietaryFilter.ALL, icon: <Utensils size={18} /> },
    { label: DietaryFilter.VEGETARIAN, icon: <Leaf size={18} /> },
    { label: DietaryFilter.VEGAN, icon: <CheckCircle2 size={18} /> },
    { label: DietaryFilter.KETO, icon: <Beef size={18} /> },
    { label: DietaryFilter.GLUTEN_FREE, icon: <WheatOff size={18} /> },
  ];

  const languages = [
    { code: Language.EN, label: "English" },
    { code: Language.UK, label: "Українська" },
    { code: Language.DE, label: "Deutsch" },
    { code: Language.FR, label: "Français" },
    { code: Language.IT, label: "Italiano" },
    { code: Language.ES, label: "Español" },
    { code: Language.ET, label: "Eesti" },
  ];

  const shoppingCount = shoppingList.filter((i) => !i.checked).length;
  const currentLangLabel = languages.find((l) => l.code === language)?.label;

  const handleSaveKey = () => {
    setApiKey(tempKey);
  };

  const handleNavigation = (newView: AppView) => {
    setView(newView);
    onCloseMobileMenu?.();
  };

  const handleOpenShoppingList = () => {
    setShoppingListOpen(true);
    onCloseMobileMenu?.();
  };

  const isSaved = apiKey === tempKey && apiKey.length > 0;

  return (
    <div className="w-64 max-w-[85vw] bg-white border-r border-slate-200 flex-shrink-0 flex flex-col h-full overflow-y-auto relative z-20">
      <div className="p-6 border-b border-slate-100 flex items-center justify-between">
        <div
          className="cursor-pointer"
          onClick={() => handleNavigation(AppView.DASHBOARD)}
        >
          <h1 className="text-xl font-bold bg-gradient-to-r from-emerald-600 to-teal-500 bg-clip-text text-transparent flex items-center gap-2">
            <Utensils className="text-emerald-600" />
            {t.fridgeChef}
          </h1>
          <p className="text-xs text-slate-500 mt-1">{t.aiAssistant}</p>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onCloseMobileMenu?.();
          }}
          className="md:hidden p-2 -mr-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
        >
          <ChevronLeft size={24} />
        </button>
      </div>

      <div className="p-4 space-y-4">
        {/* Settings Section */}
        <div className="border border-slate-100 rounded-lg bg-slate-50/50">
          <button
            onClick={() => setIsSettingsOpen(!isSettingsOpen)}
            className="w-full flex items-center justify-between p-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
          >
            <span className="flex items-center gap-2">
              <Settings size={14} />
              {t.settings}
            </span>
            {isSettingsOpen ? (
              <ChevronUp size={14} />
            ) : (
              <ChevronDown size={14} />
            )}
          </button>

          {isSettingsOpen && (
            <div className="p-3 bg-white border-t border-slate-100 space-y-4 animate-in slide-in-from-top-2">
              {/* Language Selector */}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5 flex items-center gap-1">
                  <Globe size={12} />
                  {t.language}
                </label>
                <div className="relative">
                  <button
                    onClick={() => setIsLangMenuOpen(!isLangMenuOpen)}
                    className="w-full flex items-center justify-between p-2 rounded border border-slate-200 bg-white text-xs text-slate-700 hover:border-emerald-300 transition-colors"
                  >
                    <span className="font-medium truncate">
                      {currentLangLabel}
                    </span>
                    <ChevronDown
                      size={12}
                      className="text-slate-400 flex-shrink-0"
                    />
                  </button>

                  {isLangMenuOpen && (
                    <div className="absolute top-full left-0 w-full mt-1 bg-white border border-slate-200 rounded shadow-lg z-50 max-h-48 overflow-y-auto">
                      {languages.map((lang) => (
                        <button
                          key={lang.code}
                          onClick={() => {
                            setLanguage(lang.code);
                            setIsLangMenuOpen(false);
                          }}
                          className={`w-full text-left px-3 py-2 text-xs hover:bg-slate-50 flex items-center justify-between ${
                            language === lang.code
                              ? "text-emerald-600 font-medium bg-emerald-50/50"
                              : "text-slate-600"
                          }`}
                        >
                          {lang.label}
                          {language === lang.code && (
                            <Check size={10} className="text-emerald-600" />
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* API Key Input */}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5 flex items-center gap-1">
                  <Key size={12} />
                  {t.apiKey}
                </label>
                <div className="flex gap-2 mb-2 w-full">
                  <div className="relative flex-1 min-w-0">
                    <input
                      type="password"
                      value={tempKey}
                      onChange={(e) => setTempKey(e.target.value)}
                      className="w-full text-xs p-2 pr-6 rounded border border-slate-200 bg-white focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                      placeholder={t.enterKey}
                    />
                    <Lock
                      size={10}
                      className="absolute right-2 top-2.5 text-slate-400"
                    />
                  </div>
                  <button
                    onClick={handleSaveKey}
                    disabled={isSaved}
                    className={`px-3 py-1 text-xs rounded font-medium transition-all flex items-center justify-center flex-shrink-0 ${
                      isSaved
                        ? "bg-emerald-100 text-emerald-700 cursor-default"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {isSaved ? <Check size={14} /> : t.save}
                  </button>
                </div>

                <div className="flex items-center justify-between px-1">
                  <a
                    href="https://aistudio.google.com/app/apikey"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[10px] text-blue-500 hover:underline flex items-center gap-1"
                  >
                    {t.getKey}
                    <ExternalLink size={10} />
                  </a>
                  <div className="group relative">
                    <HelpCircle
                      size={12}
                      className="text-slate-400 cursor-help"
                    />
                    <div className="absolute bottom-full right-[-20px] mb-2 w-48 p-2 bg-slate-800 text-white text-[10px] rounded shadow-lg hidden group-hover:block z-50">
                      {t.howToGet}
                      <div className="absolute top-full right-6 -mt-0 border-4 border-transparent border-t-slate-800"></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Navigation Buttons */}
        <div className="space-y-2">
          <button
            onClick={() => handleNavigation(AppView.FAVORITES)}
            className={`w-full flex items-center gap-3 px-3 py-3 text-sm font-medium rounded-lg transition-all border ${
              view === AppView.FAVORITES
                ? "bg-rose-50 text-rose-700 border-rose-100 shadow-sm"
                : "bg-white text-slate-600 border-slate-200 hover:border-rose-200 hover:text-rose-600"
            }`}
          >
            <Heart
              size={18}
              className={view === AppView.FAVORITES ? "fill-rose-700" : ""}
            />
            {t.favorites}
          </button>

          <button
            onClick={() => handleNavigation(AppView.PANTRY)}
            className={`w-full flex items-center gap-3 px-3 py-3 text-sm font-medium rounded-lg transition-all border ${
              view === AppView.PANTRY
                ? "bg-amber-50 text-amber-700 border-amber-100 shadow-sm"
                : "bg-white text-slate-600 border-slate-200 hover:border-amber-200 hover:text-amber-600"
            }`}
          >
            <Package
              size={18}
              className={view === AppView.PANTRY ? "stroke-amber-700" : ""}
            />
            {t.pantry}
          </button>
        </div>
      </div>

      <div className="px-4 flex-1">
        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3 px-2">
          {t.servings}
        </h3>
        <div className="flex items-center justify-between bg-slate-50 p-2 rounded-lg mb-6 border border-slate-100">
          <button
            onClick={() => setServingsCount(Math.max(1, servingsCount - 1))}
            className="w-8 h-8 flex items-center justify-center rounded-md bg-white text-slate-600 shadow-sm hover:text-emerald-600 hover:border-emerald-200 transition-all border border-slate-200"
          >
            <Minus size={14} />
          </button>
          <div className="flex items-center gap-2 font-semibold text-slate-700">
            <Users size={16} className="text-slate-400" />
            <span>{servingsCount}</span>
          </div>
          <button
            onClick={() => setServingsCount(Math.min(20, servingsCount + 1))}
            className="w-8 h-8 flex items-center justify-center rounded-md bg-white text-slate-600 shadow-sm hover:text-emerald-600 hover:border-emerald-200 transition-all border border-slate-200"
          >
            <Plus size={14} />
          </button>
        </div>

        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3 px-2">
          {t.dietaryPreferences}
        </h3>
        <nav className="space-y-1">
          {filters.map((filter) => (
            <button
              key={filter.label}
              onClick={() => {
                setFilter(filter.label);
                if (view !== AppView.DASHBOARD) setView(AppView.DASHBOARD);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-all ${
                selectedFilter === filter.label && view === AppView.DASHBOARD
                  ? "bg-emerald-50 text-emerald-700 shadow-sm"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              {filter.icon}
              {t.filters[filter.label]}
            </button>
          ))}
        </nav>
      </div>

      <div
        className="p-4 border-t border-slate-100 bg-slate-50 cursor-pointer hover:bg-slate-100 transition-colors"
        onClick={handleOpenShoppingList}
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
            <ShoppingCart size={16} />
            {t.shoppingList}
          </h3>
          <span className="bg-emerald-100 text-emerald-700 text-xs font-bold px-2 py-0.5 rounded-full">
            {shoppingCount}
          </span>
        </div>
        <p className="text-xs text-slate-500 mb-2">{t.itemsAdded}</p>
      </div>
    </div>
  );
};
