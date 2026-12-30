import { Suspense } from "react";

import { ReturnsWorkflow } from "@/components/returns-workflow";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata = { title: "Return intelligence · SastaScout" };

export default function ReturnsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <ReturnsWorkflow />
    </Suspense>
  );
}
