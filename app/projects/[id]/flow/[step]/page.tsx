import { notFound, redirect } from "next/navigation";
import { getProjectDetail } from "@/lib/services/project-service";
import { getDetailRun } from "@/lib/detail-runs/service";
import { DetailFlowWorkspace } from "@/components/editor/detail-flow-workspace";
import { canonicalFlowStep, flowHref } from "@/lib/detail-runs/v5/flow";
import type { V5Checkpoint } from "@/lib/detail-runs/v5/contracts";
import { ConfigureProject } from "@/components/projects/configure-project";
import { isTranslationProject, translationEntryHref } from "@/lib/utils/project-entry";
export const dynamic="force-dynamic";
export default async function Page({params}:{params:{id:string;step:string}}){
  const step=canonicalFlowStep(params.step);
  if(!step)notFound();
  if(step==="upload")redirect("/");
  if(step!==params.step)redirect(flowHref(params.id,step));
  const [project,run]=await Promise.all([getProjectDetail(params.id),getDetailRun(params.id)]);
  if(!project)notFound();
  if(isTranslationProject(project))redirect(translationEntryHref(project));
  if(!run && !project.sections.length){
    if(step!=="product")redirect(flowHref(params.id,"product"));
    return <ConfigureProject project={JSON.parse(JSON.stringify(project))} simpleFlow/>;
  }
  if(!run || !(run.checkpoint as unknown as V5Checkpoint).productIdentity)redirect(`/projects/${params.id}/editor`);
  return <DetailFlowWorkspace initialProject={JSON.parse(JSON.stringify(project))} initialRun={JSON.parse(JSON.stringify(run))} step={step}/>;
}
