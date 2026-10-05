import { Suspense } from "react";
import IndicatorsPage from "@/routes/indicators";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Bot Indicators & Conditions | ChronosX Admin",
  description: "Manage technical indicators, signal conditions, and dynamic parameters for Custom Bot Builder",
};

export default function IndicatorsAppPage() {
  return (
    <Suspense fallback={<div style={{ padding: 24, color: "#94a3b8" }}>Loading Bot Indicators...</div>}>
      <IndicatorsPage />
    </Suspense>
  );
}
