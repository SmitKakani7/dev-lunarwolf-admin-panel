import { Suspense } from "react";
import SubscriptionPlansPage from "@/routes/subscription-plans";

export const dynamic = "force-dynamic";

export default function SubscriptionPlansAppPage() {
  return (
    <Suspense fallback={<div style={{ padding: 24 }}>Loading Subscription Plans...</div>}>
      <SubscriptionPlansPage />
    </Suspense>
  );
}
