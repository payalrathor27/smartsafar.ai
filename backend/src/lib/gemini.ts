import { GoogleGenerativeAI } from "@google/generative-ai";

const getClient = () => new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
console.log(`[gemini] initialized client with key: ${process.env.GEMINI_API_KEY ? "YES" : "NO"}`);
const promptSuffix = `generate travel data according to the schema and in JSON format,
  return ONLY a valid JSON object and nothing else (no markdown, no code fences).
  Dates given, activity preference and travelling with may influence like 50% while generating plan.`;

const batch1Schema = {
  type: "object",
  properties: {
    abouttheplace: { type: "string", description: "At least 50 words about the place" },
    besttimetovisit: { type: "string", description: "Best time to visit" },
  },
  required: ["abouttheplace", "besttimetovisit"],
};

const batch2Schema = {
  type: "object",
  properties: {
    adventuresactivitiestodo: {
      type: "array",
      items: { type: "string" },
      description: "At least 5 adventure activities",
    },
    localcuisinerecommendations: {
      type: "array",
      items: { type: "string" },
      description: "Local cuisine recommendations",
    },
    packingchecklist: {
      type: "array",
      items: { type: "string" },
      description: "Packing checklist items",
    },
  },
  required: ["adventuresactivitiestodo", "localcuisinerecommendations", "packingchecklist"],
};

const batch3Schema = {
  type: "object",
  properties: {
    itinerary: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          activities: {
            type: "object",
            properties: {
              morning: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    itineraryItem: { type: "string" },
                    briefDescription: { type: "string" },
                  },
                },
              },
              afternoon: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    itineraryItem: { type: "string" },
                    briefDescription: { type: "string" },
                  },
                },
              },
              evening: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    itineraryItem: { type: "string" },
                    briefDescription: { type: "string" },
                  },
                },
              },
            },
          },
        },
      },
    },
    topplacestovisit: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          coordinates: {
            type: "object",
            properties: {
              lat: { type: "number" },
              lng: { type: "number" },
            },
          },
        },
      },
    },
  },
  required: ["itinerary", "topplacestovisit"],
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const callGemini = async (prompt: string, schema: object, description: string, maxRetries = 3): Promise<any> => {
  const genAI = getClient();
  console.log(process.env.GEMINI_API_KEY );
  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: schema as any,
    },
    systemInstruction: `You are a helpful travel assistant. ${description}. Return only valid JSON matching the schema.`,
  });

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const result = await model.generateContent(prompt);
      const text = result.response.text();
      console.log(`[gemini] raw response: ${text}`);
      return JSON.parse(text);
    } catch (err: any) {
      if (err?.status === 429) {
        // Check if daily quota is exhausted – not recoverable by waiting
        const violations: any[] = err?.errorDetails?.find(
          (d: any) => d["@type"]?.includes("QuotaFailure")
        )?.violations ?? [];
        const dailyExhausted = violations.some((v: any) =>
          v?.quotaId?.includes("PerDay")
        );

        if (dailyExhausted) {
          console.error(`[gemini] daily quota exhausted – not retrying. Use a different API key or wait until tomorrow.`);
          throw new Error("GEMINI_DAILY_QUOTA_EXCEEDED");
        }

        if (attempt < maxRetries) {
          const retryInfo = err?.errorDetails?.find((d: any) =>
            d["@type"]?.includes("RetryInfo")
          );
          const rawDelay = retryInfo?.retryDelay ?? "60s";
          const delaySec = parseFloat(rawDelay) || 60;
          const delayMs = delaySec * 1000 + 2000;
          console.warn(`[gemini] 429 rate limit – waiting ${Math.ceil(delaySec)}s before retry (attempt ${attempt}/${maxRetries})`);
          await sleep(delayMs);
        } else {
          throw err;
        }
      } else {
        throw err;
      }
    }
  }
};

type GeminiInputType = {
  userPrompt: string;
  activityPreferences?: string[];
  fromDate?: number;
  toDate?: number;
  companion?: string;
};

const buildPrompt = ({ userPrompt, activityPreferences, companion, fromDate, toDate }: GeminiInputType) => {
  let prompt = `${userPrompt}`;
  if (fromDate && toDate) prompt += `, from date-${fromDate} to date-${toDate}`;
  if (companion) prompt += `, travelling with-${companion}`;
  if (activityPreferences?.length) prompt += `, activity preferences-${activityPreferences.join(",")}`;
  return `${prompt}, ${promptSuffix}`;
};

export const generateBatch1 = (promptText: string) =>
  callGemini(`${promptText}, ${promptSuffix}`, batch1Schema, "Generate about the place and best time to visit");

export const generateBatch2 = (input: GeminiInputType) =>
  callGemini(buildPrompt(input), batch2Schema, "Generate adventure activities, cuisine and packing checklist");

export const generateBatch3 = (input: GeminiInputType) =>
  callGemini(buildPrompt(input), batch3Schema, "Generate itinerary and top places to visit");

export const getWeather = async (place: string): Promise<any> => {
  const apiKey = process.env.OPENWEATHER_API_KEY;
  if (!apiKey) throw new Error("OPENWEATHER_API_KEY not set");

  const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(place)}&appid=${apiKey}&units=metric`;
  const res = await fetch(url);
  const data = await res.json();
  console.log(data)
  return data;
};
