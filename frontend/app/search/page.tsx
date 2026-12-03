import { Suspense } from "react";
import { ResultsView } from "@/components/ResultsView";

export default function SearchPage() {
  return (
    <Suspense>
      <ResultsView />
    </Suspense>
  );
}
