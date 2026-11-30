import { z } from "zod";
import type { PromptReview } from "../prompt-review";
import type { UpstreamImageTask } from "@/lib/ai/provider-client";
import type { TaskTiming } from "@/lib/tasks/timing";
import type { RequestTiming } from "../timing";
import { sourceViewSchema, type ProductIdentity } from "./product-identity";
import { editorialSchema } from "./editorial";

export const V5_VERSION = "detail-creative-v5.4";
export const factSchema = z.object({ id: z.string(), label: z.string(), value: z.string(), sourceId: z.string(), use: z.enum(["appearance", "specification", "operation", "contents", "principle"]) });
export const briefSchema = z.object({
  identity: z.string().min(1), category: z.string(), subcategory: z.string(), targetUsers: z.array(z.string()), benefits: z.array(z.string()),
  facts: z.array(factSchema).max(60), visualConstraints: z.array(z.string()).max(20), forbiddenClaims: z.array(z.string()).max(20),
  missingFields: z.array(z.object({ id: z.string(), question: z.string() })).max(8),
  sourceViews:z.array(sourceViewSchema).max(8).optional(),
});
export type ProductBrief = z.infer<typeof briefSchema>;
export const visualTypes = ["product", "scene", "macro", "diagram", "comparison", "steps", "specifications", "accessories"] as const;
export const pageSchema = z.object({
  index: z.number().int().nonnegative(), kind: z.enum(["HERO", "DETAIL"]), role: z.string(), buyerQuestion: z.string(), conclusion: z.string(),
  factIds: z.array(z.string()), visualType: z.enum(visualTypes), layout: z.enum(["top", "left", "right", "bottom", "split", "grid"]),
  mainVisual: z.string(), supportingModules: z.array(z.string()).max(6), substitutionReason: z.string(),
  editorial:editorialSchema.optional(),
});
export const strategySchema = z.object({
  narrative: z.string(), visualSystem: z.object({ identity: z.string(), palette: z.array(z.string()).min(2).max(6), lighting: z.string(), materials: z.string(), typography: z.string(), signature: z.string() }),
  pages: z.array(pageSchema).min(1).max(30),
});
export type CreativeStrategy = z.infer<typeof strategySchema>;
const color = z.string().regex(/^#[\da-fA-F]{6}$/);
export const textBlockSchema = z.object({
  id: z.string(), role: z.enum(["headline", "label", "body", "specification", "step", "footnote"]),
  text: z.string().max(600), factIds: z.array(z.string()), step: z.number().int().min(1).max(20).nullable(),
  x: z.number().min(0).max(100), y: z.number().min(0).max(100), width: z.number().min(5).max(100), height: z.number().min(2).max(100),
  fontSize: z.number().min(14).max(64), color, background: color.nullable(), align: z.enum(["left", "center", "right"]),
  fontWeight: z.enum(["normal", "medium", "bold"]).optional(),
  verticalAlign: z.enum(["top", "middle", "bottom"]).optional(),
  padding: z.number().min(0).max(32).optional(), radius: z.number().min(0).max(40).optional(),
});
export type TextBlock = z.infer<typeof textBlockSchema>;
export const copyBlockSchema=textBlockSchema.pick({id:true,role:true,text:true,factIds:true,step:true});
const imageRectSchema = z.object({x:z.number().min(0).max(100),y:z.number().min(0).max(100),width:z.number().positive().max(100),height:z.number().positive().max(100)});
export const directionSchema = z.object({
  referencePolicy: z.literal("product-and-approved-sample").optional(),
  imageLayout:z.object({background:color,panels:z.array(z.object({id:z.string(),source:imageRectSchema,target:imageRectSchema,radius:z.number().min(0).max(40),fit:z.enum(["contain","cover"]).optional()})).min(1).max(12)}).optional(),
  index: z.number().int().nonnegative(), subject: z.string(), camera: z.string(), productScale: z.string(), composition: z.string(),
  scene: z.string(), lighting: z.string(), materials: z.string(), readingOrder: z.string(), supportingModules: z.array(z.string()).max(6),
  textBlocks: z.array(textBlockSchema).max(16), avoid: z.array(z.string()).max(12),
  copyBlocks:z.array(copyBlockSchema).max(20).optional(),
  contentUnits: z.array(z.object({ id: z.string(), buyerQuestion: z.string(), answer: z.string(), visual: z.string(), factIds: z.array(z.string()), textBlockIds: z.array(z.string()) })).max(8).optional(),
});
export type PageDirection = z.infer<typeof directionSchema> & { planningSource?: "strategy" };
export type ResearchModule = {
  id: string; caseId: string; sourcePages: string[]; role: string; buyerQuestion: string; conclusion: string; mainVisual: string;
  supportingModules: string[]; composition: string; camera: string; productScale: string; typography: string; lighting: string;
  eligibility: string; reversePrompt: string; forbiddenTransfers: string[];
};
export type ResearchCase = { id: string; name: string; category: string; url: string; directory: string; pages: Array<{ file: string; kind: string; order: number }>; pageObservations: Array<{file:string;role:string;scope:string}>; observation: string; modules: ResearchModule[]; reviewStatus: "reviewed" | "inventory_only" };
export type ResearchSnapshot = { experience?:ReturnType<typeof import("./experience").experienceSnapshot>; version: string; templateVersion: string; narrativeCase: { id: string; name: string; reason: string } | null; narrativeModules?:ResearchModule[]; pages: Array<{ index: number; reason: string; modules: ResearchModule[] }>; templates?: {shared:string;industry:string;demonstration:string;override:string}; industry?: ReturnType<typeof import("./industry").industryPolicy>; legacy?: Array<{id:string;source:string;scope:string;transfer:string;gate:string}> };
export type V5Request = { state: "unsubmitted" | "running" | "completed" | "uncertain" | "rejected" | "reconciled"; requestId: string; error?: string; resultSource?: { url: string; mimeType?: string | null }; upstreamTask?: UpstreamImageTask };
export type V5Checkpoint = {
  workflowVersion: 5; version: string; stage: string; revision: number;
  libraryVersions?: { research: string; template: string; categoryProfile: string; retailComposition?: 1 | 2 | 3 };
  pageContentVersion?: string;
  pageContentRequirements?: Record<string, import("./page-content").PageContentRequirement>;
  sourceAssets?: { product: string[]; style: string[] };
  productIdentity?:ProductIdentity;
  interactionMode?:"simple";
  renderMode?:"image-model";
  supplemental?:{revision:number;assetIds:string[];result?:{facts:z.infer<typeof factSchema>[];answers:Array<{id:string;answer:string;sourceIds:string[];evidence:string}>}};
  productionAuthorization?:{at:string;confirmationId:string;reviewPrompts:boolean};
  sampleFeedback?:{revision:number;indexes:number[];text:string;result?:PageDirection[];appliedAt?:string};
  stageApprovals?:{strategy?:string;design?:string};
  brief?: ProductBrief; answers: Array<{ id: string; answer: string }>; inputConfirmed?: boolean;
  research?: ResearchSnapshot; strategy?: CreativeStrategy; directions: Record<string, PageDirection>;
  planningDirection?: string;
  promptReview?: PromptReview;
  samples: { indexes: number[]; approvedAt?: string; confirmationId?: string; revision: number };
  images: Array<{ sectionId: string; title: string; index: number; state: "pending" | "generating" | "generated" | "uncertain"; correctionCount: number; rawAssetId?: string; assetId?: string; error?: string; referenceAssetIds?: string[] }>;
  requests: Record<string, V5Request>; attempts: Record<string, number>; retryAuthorized: string[]; recoverImagesOnly?: boolean;
  taskTiming?: TaskTiming; requestTimings: Record<string, RequestTiming>;
  lastError?: { stage: string; code: string; message: string; retryable: boolean };
  mutations?: Record<string, string>;
  history?: Array<{ revision: number; research?: ResearchSnapshot; strategy?: CreativeStrategy; pageContentRequirements?: V5Checkpoint["pageContentRequirements"]; directions: Record<string, PageDirection>; promptReview?: PromptReview; images: V5Checkpoint["images"]; samples: V5Checkpoint["samples"] }>;
};
