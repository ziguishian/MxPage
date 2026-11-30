import { notFound, redirect } from "next/navigation";
import { getProjectDetail } from "@/lib/services/project-service";
import { isTranslationProject, translationEntryHref } from "@/lib/utils/project-entry";
export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: { id: string } }) {
  const project = await getProjectDetail(params.id);
  if (!project) notFound();
  if (isTranslationProject(project)) redirect(translationEntryHref(project));
  if (project.sections.some(section => section.currentImageAssetId)) redirect(`/projects/${params.id}/editor`);
  redirect(`/projects/${params.id}/flow/product`);
}
