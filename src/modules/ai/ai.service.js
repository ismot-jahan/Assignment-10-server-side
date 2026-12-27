import { env } from "../../config/env.js";
import { Batch } from "../batch/batch.model.js";
import { createHttpError } from "../../utils/apiResponse.js";

const SYSTEM_INSTRUCTION = `You are the KrishiHaat Harvest AI Assistant for buyers in Bangladesh.
Rules:
1. Only recommend batches and prices present in the provided OPEN_BATCHES JSON list. Never invent crops, districts, quantities, or prices.
2. Help buyers filter by district, budget, category, or harvest date.
3. Keep answers clear, concise, and helpful. Include batch IDs when recommending batches.`;

export async function askHarvestAssistant(message) {
  if (!env.geminiApiKey) {
    throw createHttpError(503, "Gemini AI is not configured on the server", "AI_UNCONFIGURED");
  }

  const openBatches = await Batch.find({
    status: "open",
    availableKg: { $gt: 0 },
  })
    .sort({ harvestDate: 1 })
    .limit(25)
    .select("_id title cropName category district harvestDate availableKg pricePerKg minOrderKg farmName")
    .lean();

  const prompt = `OPEN_BATCHES:\n${JSON.stringify(openBatches)}\n\nBuyer question: ${message}`;

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    env.geminiModel
  )}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`;

  let response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        // thinkingBudget 0: on Gemini 2.5 models internal thinking tokens count
        // against maxOutputTokens and can otherwise leave an empty reply.
        generationConfig: { temperature: 0.3, maxOutputTokens: 1024, thinkingConfig: { thinkingBudget: 0 } },
      }),
      signal: AbortSignal.timeout(30000),
    });
  } catch {
    throw createHttpError(502, "Failed to get response from Gemini AI", "AI_UPSTREAM_ERROR");
  }

  if (response.status === 429) {
    throw createHttpError(429, "AI service rate limit reached. Please try again shortly.", "AI_RATE_LIMIT");
  }

  if (!response.ok) {
    throw createHttpError(502, "Failed to get response from Gemini AI", "AI_UPSTREAM_ERROR");
  }

  const data = await response.json().catch(() => null);
  const reply =
    data?.candidates?.[0]?.content?.parts
      ?.filter((p) => !p.thought)
      .map((p) => p.text || "")
      .join("")
      .trim() || "No recommendations available right now.";

  return {
    reply,
    recommendedBatches: openBatches.slice(0, 5),
  };
}
