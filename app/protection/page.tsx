import { Suspense } from "react";

import { ProtectionWorkflow } from "@/components/protection-workflow";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata = { title: "Purchase protection · SastaScout" };

export default function ProtectionPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <ProtectionWorkflow />
    </Suspense>
  );
}
