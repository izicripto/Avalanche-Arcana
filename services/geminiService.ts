import { GoogleGenAI } from "@google/genai";

/**
 * Generates a high-quality pixel art image using Gemini Flash Image.
 * Focused on the requested 32-bit RPG portrait style.
 */
export async function generatePixelArtImage(prompt: string) {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.warn("API_KEY missing for image generation.");
    return null;
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts: [{ text: prompt }] },
      config: {
        imageConfig: {
          aspectRatio: "1:1"
        }
      }
    });

    if (response.candidates && response.candidates[0].content.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
    }
    return null;
  } catch (error) {
    console.error("Image Generation Error:", error);
    return null;
  }
}

/**
 * Narrates a battle action using gemini-3-flash-preview.
 */
export async function getNarratorCommentary(action: string, result: number, isCritical: boolean) {
  const apiKey = process.env.API_KEY;
  if (!apiKey) return "Um golpe formidável ecoa pela arena!";

  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `Você é um mestre de RPG medieval. Narre brevemente (máximo 12 palavras) uma ação de ${action} que causou ${result} de dano. ${isCritical ? 'Foi um acerto crítico!' : ''}`;
    
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: { 
        maxOutputTokens: 60,
        thinkingConfig: { thinkingBudget: 0 } 
      }
    });
    
    return response.text || "O inimigo recua perante sua força!";
  } catch (error) {
    return "Um ataque preciso que desafia o destino!";
  }
}