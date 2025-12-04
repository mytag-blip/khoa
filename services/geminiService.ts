import { GoogleGenAI } from "@google/genai";
import { LANGUAGES } from "../constants";

// Initialize Gemini API
// Note: API Key must be provided in the environment variable.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const getModel = () => 'gemini-2.5-flash';

const getTargetLanguageName = (code: string): string => {
  const lang = LANGUAGES.find(l => l.code === code);
  return lang ? lang.name : 'English';
};

export const translateText = async (
  text: string,
  targetLangCode: string
): Promise<string> => {
  const targetLang = getTargetLanguageName(targetLangCode);
  
  try {
    const prompt = `Translate the following text into ${targetLang}. Only provide the translated text without extra explanations or quotation marks unless they are part of the text.\n\nText:\n${text}`;

    const response = await ai.models.generateContent({
      model: getModel(),
      contents: prompt,
    });

    return response.text || "Không có kết quả dịch.";
  } catch (error) {
    console.error("Translation error:", error);
    throw new Error("Lỗi khi kết nối với Gemini API.");
  }
};

export const translateImage = async (
  base64Image: string,
  targetLangCode: string,
  mimeType: string
): Promise<{ translatedText: string; originalText?: string }> => {
  const targetLang = getTargetLanguageName(targetLangCode);

  try {
    // We ask Gemini to extract the original text AND translate it.
    // This gives a better UX so the user sees what was detected.
    const prompt = `
      Please perform two tasks:
      1. Transcribe the text found in this image exactly as it appears.
      2. Translate that text into ${targetLang}.
      
      Format your response strictly as JSON with the following keys:
      {
        "original": "The transcribed text...",
        "translated": "The translated text..."
      }
      Do not use markdown code blocks for the JSON. Just return the raw JSON string.
    `;

    const response = await ai.models.generateContent({
      model: getModel(),
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Image
            }
          },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json"
      }
    });

    const jsonText = response.text;
    if (!jsonText) throw new Error("Không nhận được phản hồi từ AI.");

    const result = JSON.parse(jsonText);
    return {
      translatedText: result.translated,
      originalText: result.original
    };

  } catch (error) {
    console.error("Image translation error:", error);
    // Fallback if JSON parsing fails or model refuses JSON
    return { translatedText: "Không thể dịch hình ảnh này. Vui lòng thử lại." };
  }
};