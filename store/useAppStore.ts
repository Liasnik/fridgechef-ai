import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  AppView,
  DietaryFilter,
  Recipe,
  ShoppingItem,
  Language,
  PantryItem,
} from "../types";

interface AppState {
  view: AppView;
  previousView: AppView;
  language: Language;
  ingredients: string[];
  recipes: Recipe[];
  favorites: Recipe[];
  shoppingList: ShoppingItem[];
  pantry: PantryItem[];
  currentRecipe: Recipe | null;
  currentImage: string | null;
  selectedFilter: DietaryFilter;
  servingsCount: number;
  isAnalyzing: boolean;
  isGeneratingRecipes: boolean;
  isShoppingListOpen: boolean;
  error: string | null;
  apiKey: string;
  hasSeenWelcome: boolean;

  // Actions
  setView: (view: AppView) => void;
  setLanguage: (lang: Language) => void;
  setIngredients: (ingredients: string[]) => void;
  setRecipes: (recipes: Recipe[]) => void;
  setCurrentRecipe: (recipe: Recipe | null) => void;
  setCurrentImage: (image: string | null) => void;
  setFilter: (filter: DietaryFilter) => void;
  setServingsCount: (count: number) => void;
  setAnalyzing: (isAnalyzing: boolean) => void;
  setGeneratingRecipes: (isGenerating: boolean) => void;
  setShoppingListOpen: (isOpen: boolean) => void;
  addToShoppingList: (item: string) => void;
  toggleShoppingItem: (id: string) => void;
  removeFromShoppingList: (id: string) => void;
  toggleIngredientInShoppingList: (name: string) => void;
  toggleFavorite: (recipe: Recipe) => void;
  setApiKey: (key: string) => void;
  setHasSeenWelcome: (hasSeen: boolean) => void;

  // Pantry Actions
  addToPantry: (item: Omit<PantryItem, "id">) => void;
  updatePantryItem: (id: string, updates: Partial<PantryItem>) => void;
  removeFromPantry: (id: string) => void;

  setError: (error: string | null) => void;
  reset: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      view: AppView.DASHBOARD,
      previousView: AppView.DASHBOARD,
      language: Language.UK,
      ingredients: [],
      recipes: [],
      favorites: [],
      shoppingList: [],
      pantry: [],
      currentRecipe: null,
      currentImage: null,
      selectedFilter: DietaryFilter.ALL,
      servingsCount: 2,
      isAnalyzing: false,
      isGeneratingRecipes: false,
      isShoppingListOpen: false,
      error: null,
      apiKey: "",
      hasSeenWelcome: false,

      setView: (view) =>
        set((state) => {
          const previousView =
            view === AppView.RECIPE_DETAILS ? state.previousView : state.view;
          return {
            view,
            previousView:
              view === AppView.RECIPE_DETAILS
                ? previousView
                : state.previousView,
          };
        }),
      setLanguage: (language) => set({ language }),
      setIngredients: (ingredients) => set({ ingredients }),
      setRecipes: (recipes) => set({ recipes }),
      setCurrentRecipe: (recipe) => set({ currentRecipe: recipe }),
      setCurrentImage: (image) => set({ currentImage: image }),
      setFilter: (filter) => set({ selectedFilter: filter }),
      setServingsCount: (count) => set({ servingsCount: count }),
      setAnalyzing: (isAnalyzing) => set({ isAnalyzing }),
      setGeneratingRecipes: (isGenerating) =>
        set({ isGeneratingRecipes: isGenerating }),
      setShoppingListOpen: (isOpen) => set({ isShoppingListOpen: isOpen }),

      addToShoppingList: (item) =>
        set((state) => {
          if (
            state.shoppingList.some(
              (i) => i.name.toLowerCase() === item.toLowerCase(),
            )
          ) {
            return state;
          }
          return {
            shoppingList: [
              ...state.shoppingList,
              {
                id: Math.random().toString(36).substr(2, 9),
                name: item,
                checked: false,
              },
            ],
          };
        }),

      toggleShoppingItem: (id) =>
        set((state) => {
          const itemToToggle = state.shoppingList.find((i) => i.id === id);

          if (!itemToToggle) return state;

          const isNowChecked = !itemToToggle.checked;
          let updatedPantry = [...state.pantry];
          let linkedPantryId = itemToToggle.linkedPantryItemId;

          if (isNowChecked) {
            const newPantryId = Math.random().toString(36).substr(2, 9);
            updatedPantry.push({
              id: newPantryId,
              name: itemToToggle.name,
              quantity: "",
              expiryDate: "",
            });
            linkedPantryId = newPantryId;
          } else {
            if (linkedPantryId) {
              updatedPantry = updatedPantry.filter(
                (p) => p.id !== linkedPantryId,
              );
              linkedPantryId = undefined;
            }
          }

          return {
            shoppingList: state.shoppingList.map((item) =>
              item.id === id
                ? {
                    ...item,
                    checked: isNowChecked,
                    linkedPantryItemId: linkedPantryId,
                  }
                : item,
            ),
            pantry: updatedPantry,
          };
        }),

      removeFromShoppingList: (id) =>
        set((state) => ({
          shoppingList: state.shoppingList.filter((item) => item.id !== id),
        })),

      toggleIngredientInShoppingList: (name) =>
        set((state) => {
          const existingItem = state.shoppingList.find(
            (i) => i.name.toLowerCase() === name.toLowerCase(),
          );
          if (existingItem) {
            return {
              shoppingList: state.shoppingList.filter(
                (i) => i.id !== existingItem.id,
              ),
            };
          }
          return {
            shoppingList: [
              ...state.shoppingList,
              {
                id: Math.random().toString(36).substr(2, 9),
                name: name,
                checked: false,
              },
            ],
          };
        }),

      toggleFavorite: (recipe) =>
        set((state) => {
          const isFavorite = state.favorites.some((r) => r.id === recipe.id);
          if (isFavorite) {
            return {
              favorites: state.favorites.filter((r) => r.id !== recipe.id),
            };
          }
          return { favorites: [...state.favorites, recipe] };
        }),

      addToPantry: (item) =>
        set((state) => ({
          pantry: [
            ...state.pantry,
            { ...item, id: Math.random().toString(36).substr(2, 9) },
          ],
        })),

      updatePantryItem: (id, updates) =>
        set((state) => ({
          pantry: state.pantry.map((item) =>
            item.id === id ? { ...item, ...updates } : item,
          ),
        })),

      removeFromPantry: (id) =>
        set((state) => ({
          pantry: state.pantry.filter((item) => item.id !== id),
        })),

      setApiKey: (key) => {
        console.log(
          "[Store] Setting API Key:",
          key ? "PRESENT (length: " + key.length + ")" : "EMPTY",
        );
        set({ apiKey: key });
      },

      setHasSeenWelcome: (hasSeen) => set({ hasSeenWelcome: hasSeen }),

      setError: (error) => set({ error }),

      reset: () =>
        set({
          ingredients: [],
          recipes: [],
          currentRecipe: null,
          currentImage: null,
          view: AppView.DASHBOARD,
          error: null,
        }),
    }),
    {
      name: "fridge-chef-storage",
      partialize: (state) => ({
        pantry: state.pantry,
        shoppingList: state.shoppingList,
        favorites: state.favorites,
        language: state.language,
        apiKey: state.apiKey,
        hasSeenWelcome: state.hasSeenWelcome,
        recipes: state.recipes,
        ingredients: state.ingredients,
        currentImage: state.currentImage,
        servingsCount: state.servingsCount,
        selectedFilter: state.selectedFilter,
      }),
    },
  ),
);
