import { GoogleGenAI, Type } from "@google/genai";
import type { Language } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export const GeminiService = {
  async detectDisease(imageBase64: string, language: Language) {
    const prompt = language === 'ta' 
      ? "இந்த தாவர இலையின் படத்தை ஆராய்ந்து, நோய் பெயர், விளக்கம், காரணங்கள் மற்றும் சிகிச்சை (இயற்கை + ரசாயனம்) ஆகியவற்றைத் தமிழில் வழங்கவும். JSON வடிவில் வழங்கவும்: { diseaseName, explanation, causes, treatment }"
      : "Analyze this plant leaf image and provide the disease name, explanation, causes, and treatment (organic + chemical). Provide in JSON format: { diseaseName, explanation, causes, treatment }";

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        { parts: [{ text: prompt }] },
        { parts: [{ inlineData: { data: imageBase64, mimeType: "image/jpeg" } }] }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            diseaseName: { type: Type.STRING },
            explanation: { type: Type.STRING },
            causes: { type: Type.STRING },
            treatment: { type: Type.STRING }
          },
          required: ["diseaseName", "explanation", "causes", "treatment"]
        }
      }
    });

    return JSON.parse(response.text || "{}");
  },

  async chat(message: string, history: { role: 'user' | 'model', parts: { text: string }[] }[], language: Language) {
    const systemInstruction = language === 'ta'
      ? "நீங்கள் ஒரு விவசாய நிபுணர். விவசாயிகளுக்கு எளிய தமிழில் ஆலோசனை வழங்கவும். உங்கள் பதில்கள் தெளிவாகவும் பயனுள்ளதாகவும் இருக்க வேண்டும்."
      : "You are an agricultural expert. Provide advice to farmers in simple English. Your answers should be clear and helpful.";

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [...history, { role: 'user', parts: [{ text: message }] }],
      config: {
        systemInstruction,
      }
    });

    return response.text;
  },

  async getMarketPrices(language: Language) {
    const prompt = language === 'ta'
      ? "இந்தியாவில் இன்றைய முக்கிய பயிர்களின் (நெல், தக்காளி, வெங்காயம், உருளைக்கிழங்கு, கோதுமை, சோளம், பருத்தி, கரும்பு, மஞ்சள், மிளகாய்) சந்தை விலைகளைத் தேடி வழங்கவும். JSON வடிவில் வழங்கவும்: [{ crop, price, trend: 'up' | 'down' | 'stable' }]"
      : "Search for today's market prices of major crops in India (Paddy, Tomato, Onion, Potato, Wheat, Maize, Cotton, Sugarcane, Turmeric, Chili). Provide in JSON format: [{ crop, price, trend: 'up' | 'down' | 'stable' }]";

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              crop: { type: Type.STRING },
              price: { type: Type.STRING },
              trend: { type: Type.STRING, enum: ['up', 'down', 'stable'] }
            },
            required: ["crop", "price", "trend"]
          }
        }
      }
    });

    const prices = JSON.parse(response.text || "[]");
    const source = response.candidates?.[0]?.groundingMetadata?.groundingChunks?.[0]?.web?.uri;
    
    return prices.map((p: any) => ({ ...p, source }));
  },

  async getWeatherAdvice(language: Language) {
    const prompt = language === 'ta'
      ? "தமிழ்நாட்டின் இன்றைய வானிலை நிலவரத்தைத் தேடி, விவசாயிகளுக்கான ஆலோசனையை வழங்கவும். JSON வடிவில் வழங்கவும்: { condition, temp, advice }"
      : "Search for today's weather in Tamil Nadu, India and provide advice for farmers. Provide in JSON format: { condition, temp, advice }";

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            condition: { type: Type.STRING },
            temp: { type: Type.NUMBER },
            advice: { type: Type.STRING }
          },
          required: ["condition", "temp", "advice"]
        }
      }
    });

    const weather = JSON.parse(response.text || "{}");
    const source = response.candidates?.[0]?.groundingMetadata?.groundingChunks?.[0]?.web?.uri;

    return { ...weather, source };
  }
};
