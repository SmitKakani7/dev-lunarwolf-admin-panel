import { Suspense } from "react";
import DepositsPage from "@/routes/deposits";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Crypto Deposits & Payments | ChronosX Admin",
  description: "Monitor and manage Cregis crypto deposits, user subscription payments, and blockchain transactions.",
};

export default function DepositsAppPage() {
  return (
    <Suspense fallback={<div style={{ padding: 24, color: "#9ca3af" }}>Loading Crypto Deposits...</div>}>
      <DepositsPage />
    </Suspense>
  );
}
