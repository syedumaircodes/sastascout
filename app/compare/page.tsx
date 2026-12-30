import { Suspense } from "react";

import { CompareWorkflow } from "@/components/compare-workflow";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata = { title: "Compare offers · SastaScout" };

export default function ComparePage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <CompareWorkflow />
    </Suspense>
  );
}
