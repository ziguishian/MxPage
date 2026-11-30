import Link from "next/link";
import { CloudUpload, FileText, Layers, Image as ImageIcon, Download } from "lucide-react";
import { flowHref, flowSteps, type FlowStep } from "@/lib/detail-runs/v5/flow";

const icons = { upload: CloudUpload, product: FileText, preview: Layers, style: ImageIcon, results: Download };

export function FlowSteps({ step, current = step, projectId }: { step: FlowStep; current?: FlowStep; projectId?: string }) {
  const reachable = flowSteps.findIndex(item => item.id === current);
  return <nav aria-label="详情页生成步骤"><ol className="flow-steps">
    {flowSteps.map(({ id, label }, index) => {
      const Icon = icons[id];
      const content = <><Icon size={18} aria-hidden="true"/><span>{label}</span></>;
      return <li key={id} aria-current={id === step ? "step" : undefined}>
        {projectId && id !== step && id !== "upload" && index <= reachable
          ? <Link href={flowHref(projectId, id)}>{content}</Link>
          : <span>{content}</span>}
      </li>;
    })}
  </ol></nav>;
}
