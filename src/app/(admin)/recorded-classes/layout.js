import { Suspense } from "react";
import { PageSkeleton } from "@/routes/recorded-classes/shared/ui";

export const metadata = { title: "Education" };

export default function RecordedClassesLayout({ children }) {
  return <Suspense fallback={<PageSkeleton />}>{children}</Suspense>;
}
