import { NextRequest } from "next/server";
import { controlDetailRun } from "@/lib/detail-runs/service";
import { withProviderCredentials, readProviderCredentialsFromRequest } from "@/lib/services/provider-runtime";
import { fail, handleRouteError, ok } from "@/lib/utils/route";
export async function POST(request: NextRequest, { params }: { params: { id: string; runId: string; action: string } }) {
  const allowed = ["answers","suggestions","resume","cancel","save-prompts","confirm-prompts","approve-samples","revise-samples","sample-feedback","save-layout","revise-plan","generate-identity","revise-identity","approve-identity","approve-strategy","save-direction","approve-design"];
  if (!allowed.includes(params.action)) return fail("NOT_FOUND", "Unknown action", null, 404);
  const action = params.action as import("@/lib/detail-runs/service-v5").V5Action;
  try { return await withProviderCredentials(request, async () => ok(await controlDetailRun(params.id, params.runId, action, await request.json(), readProviderCredentialsFromRequest(request)))); }
  catch (error) { return handleRouteError(error); }
}
