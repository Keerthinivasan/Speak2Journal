import { GoogleGenAI, Type } from "@google/genai";
import { JournalAnalysis } from "../types";

// Initialize the client lazily to avoid startup crashes if API key is missing
let aiClient: GoogleGenAI | null = null;

const getAiClient = () => {
  if (!aiClient) {
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
      console.warn("API Key is missing! AI features will not work.");
      // We don't throw here to allow the app to load, but analysis will fail later
      return null;
    }
    aiClient = new GoogleGenAI({ apiKey });
  }
  return aiClient;
};

export const analyzeJournalEntry = async (text: string): Promise<JournalAnalysis> => {
  if (!text || text.trim().length === 0) {
    throw new Error("No text provided for analysis.");
  }

  try {
    const ai = getAiClient();
    if (!ai) {
      throw new Error("Gemini API Key is missing. Please check your configuration.");
    }

    const model = "gemini-2.5-flash";

    const response = await ai.models.generateContent({
      model: model,
      contents: `
        Analyze the following raw transcribed journal entry. 
        1. Create a concise, engaging title.
        2. Rewrite the content to be grammatically correct, coherent, and professional while retaining the original voice ("refinedContent").
        3. Extract up to 5 relevant tags.
        4. Determine the overall mood (one word, e.g., Happy, Stressed, Productive, Reflective).
        5. Assign a sentiment score from 0 (very negative) to 100 (very positive).
        6. Extract any action items or to-dos implied in the text.

        Raw Text: "${text}"
      `,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            refinedContent: { type: Type.STRING },
            tags: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            mood: { type: Type.STRING },
            sentimentScore: { type: Type.INTEGER },
            actionItems: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ["title", "refinedContent", "tags", "mood", "sentimentScore", "actionItems"]
        }
      }
    });

    const jsonText = response.text;
    if (!jsonText) {
      throw new Error("Empty response from Gemini.");
    }

    return JSON.parse(jsonText) as JournalAnalysis;

  } catch (error) {
    console.error("Gemini Analysis Failed:", error);
    // Fallback if API fails (prevents app crash)
    return {
      title: "Untitled Entry",
      refinedContent: text,
      tags: ["Unprocessed"],
      mood: "Neutral",
      sentimentScore: 50,
      actionItems: []
    };
  }
};