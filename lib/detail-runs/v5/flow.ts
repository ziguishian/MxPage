import type { V5Checkpoint } from "./contracts";
export const legacyBatchMismatch = "本批分镜数量或编号不匹配";
export const flowSteps = [{id:"upload",label:"上传素材"},{id:"product",label:"核对资料"},{id:"preview",label:"逐页策划"},{id:"style",label:"风格校样"},{id:"results",label:"导出成品"}] as const;
export type FlowStep = typeof flowSteps[number]["id"];
export type ProductionStage="facts"|"identity"|"strategy"|"design"|"prompts"|"samples"|"generation"|"results";
export const newWaitingStatuses = ["WAITING_IDENTITY","WAITING_STRATEGY","WAITING_DESIGN"];
export function activeFlowStep(cp:V5Checkpoint):FlowStep {
  if(!cp.inputConfirmed)return "product";
  if(!cp.productIdentity?.approvedAt || !cp.promptReview?.approvedAt)return "preview";
  if(!cp.samples.approvedAt)return "style";
  return "results";
}
export function canonicalFlowStep(value:string):FlowStep|undefined {
  if(flowSteps.some(s=>s.id===value))return value as FlowStep;
  return ({facts:"product",identity:"preview",strategy:"preview",design:"preview",prompts:"preview",samples:"style",generation:"results"} as Record<string,FlowStep>)[value];
}
export function flowHref(projectId:string,step:FlowStep){return step==="upload"?"/":`/projects/${projectId}/flow/${step}`;}
