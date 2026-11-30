import { normalizeDetectedModels } from "./capability-detector";

// Active OpenAI image IDs published by CloseAI's model marketplace.
const imageModels = [
  "gpt-image-2.6-flare", "gpt-image-2.6-sunburst",
  "gpt-image-2.5-sunburst", "gpt-image-2.5-flare",
  "gpt-image-2-2026-04-21", "gpt-image-2",
  "gpt-image-1.5", "gpt-image-1.5-2025-12-16", "gpt-image-1-mini",
  "dall-e-3", "dall-e-2",
];

export function isCloseAiBaseUrl(baseUrl: string) {
  const url = URL.parse(baseUrl);
  return url?.origin === "https://api.openai-proxy.org" && /^\/(?:v1\/?)?$/.test(url.pathname) && !url.search && !url.hash;
}

export function closeAiDallEProfile(baseUrl: string, model: string) {
  if (!isCloseAiBaseUrl(baseUrl)) return;
  if (model === "dall-e-2") return { sizes: ["1024x1024", "512x512", "256x256"], qualities: ["auto"], maxReferences: 1, maxPrompt: 1000 };
  if (model === "dall-e-3") return { sizes: ["1024x1024", "1024x1792", "1792x1024"], qualities: ["auto", "medium", "high"], maxReferences: 0, maxPrompt: 4000 };
}

export function withCloseAiImageCatalog<T extends { modelId: string }>(baseUrl: string, models: T[]) {
  if (!isCloseAiBaseUrl(baseUrl)) return models;
  const existing = new Map(models.map(model => [model.modelId, model]));
  existing.delete("gpt-image-1");
  const additions = normalizeDetectedModels(imageModels
    .filter(id => !existing.has(id))
    .map(id => ({ id, type: "image" })));
  return [
    ...existing.values(),
    ...additions.map(model => ({
      ...model,
      capabilities: { ...model.capabilities, __closeAiCatalogOnly: true },
    })),
  ];
}
