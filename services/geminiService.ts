import { GoogleGenAI } from "@google/genai";

/**
 * Generates a high-quality pixel art image using Gemini Flash Image.
 */
export async function generatePixelArtImage(prompt: string) {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.warn("API_KEY missing for image generation. Using placeholder.");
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

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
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
  if (!apiKey) return "Um golpe formidável que ecoa pelos confins da arena!";

  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `Você é um mestre de RPG medieval. Narre brevemente (máximo 15 palavras) uma ação de ${action} que resultou em ${result} de dano. ${isCritical ? 'Foi um acerto crítico!' : ''}`;
    
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: { 
        maxOutputTokens: 100,
        thinkingConfig: { thinkingBudget: 0 } 
      }
    });
    
    return response.text || "O impacto do seu golpe faz a terra tremer!";
  } catch (error) {
    return "Um ataque preciso que desafia o destino!";
  }
}

export async function getCardLore(name: string, rarity: string) {
  const apiKey = process.env.API_KEY;
  if (!apiKey) return "Uma lenda esquecida renasce na Subnet.";

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Crie uma lore épica de 1 frase para uma carta de RPG chamada '${name}' de raridade '${rarity}'.`,
      config: { 
        maxOutputTokens: 100,
        thinkingConfig: { thinkingBudget: 0 }
      }
    });
    return response.text || "Forjada nas chamas da rede Avalanche.";
  } catch (error) {
    return "Uma relíquia de tempos antigos protegida pela blockchain.";
  }
}