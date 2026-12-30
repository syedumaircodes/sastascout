import { Suspense } from "react";

import { RecallsWorkflow } from "@/components/recalls-workflow";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata = { title: "Recall monitoring · SastaScout" };

export default function RecallsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <RecallsWorkflow />
    </Suspense>
  );
}
