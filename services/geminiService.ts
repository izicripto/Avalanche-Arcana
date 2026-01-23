import { GoogleGenAI } from "@google/genai";

/**
 * Narrates a battle action using gemini-3-flash-preview.
 */
export async function getNarratorCommentary(action: string, result: number, isCritical: boolean) {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
    const prompt = `Você é um mestre de RPG medieval. Narre brevemente (máximo 15 palavras) uma ação de ${action} que resultou em ${result} de dano. ${isCritical ? 'Foi um acerto crítico!' : ''}`;
    
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: { 
        maxOutputTokens: 50,
        thinkingConfig: { thinkingBudget: 0 } // Batalha rápida, não precisa de muito "thinking"
      }
    });
    
    return response.text || "Um golpe formidável ecoa pela arena!";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Um golpe formidável ecoa pela arena!";
  }
}

/**
 * Creates a lore for an RPG card using gemini-3-flash-preview.
 */
export async function getCardLore(name: string, rarity: string) {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Crie uma lore épica de 1 frase para uma carta de RPG chamada '${name}' de raridade '${rarity}'.`,
      config: { 
        maxOutputTokens: 50,
        thinkingConfig: { thinkingBudget: 25 }
      }
    });
    return response.text || "Forjada nas chamas da rede Avalanche.";
  } catch (error) {
    return "Forjada nas chamas da rede Avalanche.";
  }
}