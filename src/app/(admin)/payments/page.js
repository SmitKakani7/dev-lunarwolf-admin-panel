import { Suspense } from "react";
import DepositsPage from "@/routes/deposits";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Payments & Crypto Deposits | ChronosX Admin",
  description: "Monitor and manage Cregis crypto deposits, user subscription payments, and blockchain transactions.",
};

export default function PaymentsAppPage() {
  return (
    <Suspense fallback={<div style={{ padding: 24, color: "#9ca3af" }}>Loading Payments & Deposits...</div>}>
      <DepositsPage />
    </Suspense>
  );
}
