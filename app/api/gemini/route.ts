import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type, Modality } from "@google/genai";

const MODEL_NAMES = {
  FLASH_3: "gemini-3-flash-preview",
  FLASH_2_5: "gemini-2.5-flash",
  FLASH_LITE: "gemini-2.5-flash-lite-preview",
};

// Server-side usage tracker
const serverUsageTracker: Record<
  string,
  {
    dayCount: number;
    lastDayReset: number;
    minuteCount: number;
    lastMinuteReset: number;
  }
> = {};

const getUsage = (model: string) => {
  const now = Date.now();
  const midnight = new Date().setHours(0, 0, 0, 0);

  if (!serverUsageTracker[model]) {
    serverUsageTracker[model] = {
      dayCount: 0,
      lastDayReset: midnight,
      minuteCount: 0,
      lastMinuteReset: now,
    };
  }

  const data = serverUsageTracker[model];

  if (data.lastDayReset < midnight) {
    data.dayCount = 0;
    data.lastDayReset = midnight;
  }

  if (now - data.lastMinuteReset > 60000) {
    data.minuteCount = 0;
    data.lastMinuteReset = now;
  }

  return data;
};

const incrementUsage = (model: string) => {
  const data = getUsage(model);
  data.minuteCount++;
  data.dayCount++;
};

const getOptimalModel = (excludedModels: string[]) => {
  const models = [
    MODEL_NAMES.FLASH_3,
    MODEL_NAMES.FLASH_2_5,
    MODEL_NAMES.FLASH_LITE,
  ];
  const available = models.filter((m) => !excludedModels.includes(m));

  const LIMITS: Record<string, { rpm: number; rpd: number }> = {
    [MODEL_NAMES.FLASH_3]: { rpm: 5, rpd: 20 },
    [MODEL_NAMES.FLASH_2_5]: { rpm: 5, rpd: 20 },
    [MODEL_NAMES.FLASH_LITE]: { rpm: 10, rpd: 50 },
  };

  for (const model of available) {
    const usage = getUsage(model);
    const limit = LIMITS[model];
    if (usage.minuteCount < limit.rpm && usage.dayCount < limit.rpd) {
      return model;
    }
  }
  return available[0] || MODEL_NAMES.FLASH_3;
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, payload, userApiKey } = body;

    // Prioritize user-provided key, fallback to server environment variable
    const apiKey = userApiKey || process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "API Key is missing. Please provide one in Settings or contact the administrator.",
        },
        { status: 401 },
      );
    }

    const genAI = new GoogleGenAI({ apiKey });

    if (action === "identify") {
      const { base64Image, mimeType, language } = payload;
      const result = await callGemini(genAI, {
        contents: {
          parts: [
            { inlineData: { mimeType, data: base64Image } },
            {
              text: `Identify all visible food ingredients in this fridge or pantry image. Return a clean, simple list of ingredient names. Ignore non-food items. The response MUST be in ${language} language.`,
            },
          ],
        },
        config: {
          responseMimeType: "application/json",
          responseSchema: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
      });
      return NextResponse.json(JSON.parse(result.text || "[]"));
    }

    if (action === "generateRecipes") {
      const { prompt, config } = payload;
      const result = await callGemini(genAI, {
        contents: prompt,
        config: config,
      });
      return NextResponse.json(JSON.parse(result.text || "[]"));
    }

    if (action === "transcribe" || action === "extract") {
      const { base64Audio, mimeType, prompt } = payload;
      const result = await callGemini(genAI, {
        contents: {
          parts: [
            { inlineData: { mimeType, data: base64Audio } },
            { text: prompt },
          ],
        },
      });
      return NextResponse.json({ text: result.text || "" });
    }

    if (action === "tts") {
      const { text } = payload;
      const result = await genAI.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: "Kore" },
            },
          },
        },
      });

      const audioData =
        result.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      return NextResponse.json({ audioData });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error: any) {
    console.error("API Route Error:", error);
    return NextResponse.json(
      { error: error.message || "Internal Server Error" },
      { status: 500 },
    );
  }
}

async function callGemini(genAI: GoogleGenAI, data: any) {
  const excludedModels: string[] = [];
  let lastError: any;

  for (let i = 0; i < 3; i++) {
    const modelName = getOptimalModel(excludedModels);
    try {
      const result = await genAI.models.generateContent({
        model: modelName,
        contents: data.contents.parts || [{ text: data.contents }],
        config: data.config,
      });
      incrementUsage(modelName);
      return result;
    } catch (error: any) {
      if (
        error.message?.includes("503") ||
        error.message?.includes("overloaded")
      ) {
        excludedModels.push(modelName);
        lastError = error;
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}
