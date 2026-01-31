export interface Ingredient {
  name: string;
  inFridge: boolean;
}

export interface PantryItem {
  id: string;
  name: string;
  quantity: string;
  expiryDate: string; // ISO Date YYYY-MM-DD
}

export interface Recipe {
  id: string;
  title: string;
  description: string;
  difficulty: "Easy" | "Medium" | "Hard";
  prepTimeMinutes: number;
  calories: number;
  servings: number;
  ingredients: Ingredient[];
  instructions: string[];
  dietaryTags: string[];
}

export interface ShoppingItem {
  id: string;
  name: string;
  checked: boolean;
  linkedPantryItemId?: string; // ID of the item created in Pantry when checked
}

export enum AppView {
  DASHBOARD = "DASHBOARD",
  RECIPE_DETAILS = "RECIPE_DETAILS",
  COOKING_MODE = "COOKING_MODE",
  FAVORITES = "FAVORITES",
  PANTRY = "PANTRY",
}

export enum DietaryFilter {
  ALL = "All",
  VEGETARIAN = "Vegetarian",
  VEGAN = "Vegan",
  KETO = "Keto",
  GLUTEN_FREE = "Gluten-Free",
  PALEO = "Paleo",
}

export enum Language {
  EN = "English",
  UK = "Ukrainian",
  DE = "German",
  FR = "French",
  IT = "Italian",
  ES = "Spanish",
  ET = "Estonian",
}
