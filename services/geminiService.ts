
import { GoogleGenAI } from "@google/genai";

// Always use const ai = new GoogleGenAI({apiKey: process.env.API_KEY});
// Must use a named parameter and direct environment variable access.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Narrates a battle action using gemini-3-flash-preview.
 */
export async function getNarratorCommentary(action: string, result: number, isCritical: boolean) {
  try {
    const prompt = `Você é um mestre de RPG medieval. Narre brevemente (máximo 15 palavras) uma ação de ${action} que resultou em ${result} de dano. ${isCritical ? 'Foi um acerto crítico!' : ''}`;
    // Use ai.models.generateContent with model and prompt.
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: { 
        maxOutputTokens: 50,
        // Set both maxOutputTokens and thinkingConfig.thinkingBudget at the same time.
        thinkingConfig: { thinkingBudget: 25 }
      }
    });
    // Use .text property directly (not a method).
    return response.text || "Um golpe formidável ecoa pela arena!";
  } catch (error) {
    return "Um golpe formidável ecoa pela arena!";
  }
}

/**
 * Creates a lore for an RPG card using gemini-3-flash-preview.
 */
export async function getCardLore(name: string, rarity: string) {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Crie uma lore épica de 1 frase para uma carta de RPG chamada '${name}' de raridade '${rarity}'.`,
      config: { 
        maxOutputTokens: 50,
        // Set both maxOutputTokens and thinkingConfig.thinkingBudget at the same time.
        thinkingConfig: { thinkingBudget: 25 }
      }
    });
    // Use .text property directly.
    return response.text || "Forjada nas chamas da rede Avalanche.";
  } catch (error) {
    return "Forjada nas chamas da rede Avalanche.";
  }
}
