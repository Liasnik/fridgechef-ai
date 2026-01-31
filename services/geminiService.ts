import { Recipe, DietaryFilter, Language } from "../types";
import { Type } from "@google/genai";
import { useAppStore } from "../store/useAppStore";

// Singleton AudioContext
let sharedAudioContext: AudioContext | null = null;

const getAudioContext = () => {
  if (typeof window === "undefined") return null;
  if (!sharedAudioContext) {
    const AudioContextClass =
      (window as any).AudioContext || (window as any).webkitAudioContext;
    sharedAudioContext = new AudioContextClass({ sampleRate: 24000 });
  }
  return sharedAudioContext;
};

// Helper to decode Raw PCM data (Int16) from Gemini
const decodePCM = (
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number = 24000,
  numChannels: number = 1,
): AudioBuffer => {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
};

async function callApi(action: string, payload: any) {
  const userApiKey = useAppStore.getState().apiKey;

  const response = await fetch("/api/gemini", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, payload, userApiKey }),
  });

  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error || "Failed to call Gemini API");
  }
  return response.json();
}

export const identifyIngredients = async (
  base64Image: string,
  mimeType: string,
  language: Language,
): Promise<string[]> => {
  return callApi("identify", { base64Image, mimeType, language });
};

export const transcribeUserQuery = async (
  base64Audio: string,
  mimeType: string,
  language: Language,
): Promise<string> => {
  const prompt = `Task: Transcribe the audio exactly as spoken. Language Target: ${language}. STRICT RULES: 1. Output ONLY the raw spoken text. 2. Do NOT act as a conversational agent. 3. If silent, return "[[NO_SPEECH]]"`;
  const result = await callApi("transcribe", { base64Audio, mimeType, prompt });
  const text = result.text?.trim() || "";
  if (text.includes("[[NO_SPEECH]]") || text.length === 0) return "";
  return text;
};

export const extractShoppingItemsFromAudio = async (
  base64Audio: string,
  mimeType: string,
  language: Language,
): Promise<string> => {
  const prompt = `Task: Listen to the audio and extract a list of food items or grocery products mentioned. Language Target: ${language}. STRICT RULES: 1. Return a list of items separated by COMMAS. 2. Ignore filler words.`;
  const result = await callApi("extract", { base64Audio, mimeType, prompt });
  return result.text?.trim() || "";
};

export const generateRecipes = async (
  ingredients: string[],
  filter: DietaryFilter,
  language: Language,
  servings: number = 2,
  expiringIngredients: string[] = [],
): Promise<Recipe[]> => {
  const filterInstruction =
    filter !== DietaryFilter.ALL
      ? `The recipes MUST be strictly ${filter}.`
      : "";
  const priorityInstruction =
    expiringIngredients.length > 0
      ? `IMPORTANT: You MUST prioritize using: ${expiringIngredients.join(", ")}.`
      : "";

  const prompt = `Suggest 4 recipes in ${language} for ${servings} servings. Ingredients: ${ingredients.join(", ")}. ${priorityInstruction} ${filterInstruction} Return valid JSON.`;

  const config = {
    responseMimeType: "application/json",
    responseSchema: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          difficulty: { type: Type.STRING },
          prepTimeMinutes: { type: Type.NUMBER },
          calories: { type: Type.NUMBER },
          servings: { type: Type.NUMBER },
          dietaryTags: { type: Type.ARRAY, items: { type: Type.STRING } },
          instructions: { type: Type.ARRAY, items: { type: Type.STRING } },
          ingredients: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                inFridge: { type: Type.BOOLEAN },
              },
              required: ["name", "inFridge"],
            },
          },
        },
        required: [
          "id",
          "title",
          "description",
          "difficulty",
          "prepTimeMinutes",
          "calories",
          "servings",
          "ingredients",
          "instructions",
          "dietaryTags",
        ],
      },
    },
  };

  return callApi("generateRecipes", { prompt, config });
};

export const generateRecipesFromPrompt = async (
  userPrompt: string,
  filter: DietaryFilter,
  language: Language,
  servings: number = 2,
): Promise<Recipe[]> => {
  const filterInstruction =
    filter !== DietaryFilter.ALL
      ? `The recipes MUST be strictly ${filter}.`
      : "";
  const prompt = `User request: "${userPrompt}". Suggest 4 recipes in ${language} for ${servings} servings. ${filterInstruction} Return valid JSON.`;

  // Config same as above
  const config = {
    responseMimeType: "application/json",
    responseSchema: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          difficulty: { type: Type.STRING },
          prepTimeMinutes: { type: Type.NUMBER },
          calories: { type: Type.NUMBER },
          servings: { type: Type.NUMBER },
          dietaryTags: { type: Type.ARRAY, items: { type: Type.STRING } },
          instructions: { type: Type.ARRAY, items: { type: Type.STRING } },
          ingredients: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                inFridge: { type: Type.BOOLEAN },
              },
              required: ["name", "inFridge"],
            },
          },
        },
        required: [
          "id",
          "title",
          "description",
          "difficulty",
          "prepTimeMinutes",
          "calories",
          "servings",
          "ingredients",
          "instructions",
          "dietaryTags",
        ],
      },
    },
  };

  return callApi("generateRecipes", { prompt, config });
};

export const speakText = async (text: string): Promise<AudioBuffer> => {
  const result = await callApi("tts", { text });
  const base64Audio = result.audioData;
  if (!base64Audio) throw new Error("No audio data returned");

  const audioContext = getAudioContext();
  if (!audioContext) throw new Error("AudioContext not available");

  const binaryString = atob(base64Audio);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  return decodePCM(bytes, audioContext, 24000, 1);
};

export const playAudioBuffer = async (
  buffer: AudioBuffer,
): Promise<AudioBufferSourceNode> => {
  const audioContext = getAudioContext();
  if (!audioContext) throw new Error("AudioContext not available");

  if (audioContext.state === "suspended") {
    await audioContext.resume();
  }

  const source = audioContext.createBufferSource();
  source.buffer = buffer;
  source.connect(audioContext.destination);
  source.start(0);
  return source;
};
