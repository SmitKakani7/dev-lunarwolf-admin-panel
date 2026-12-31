import { Suspense } from "react";
import SystemUsersPage from "@/routes/system-users";

export const dynamic = "force-dynamic";

export default function SystemUsersRoutePage() {
  return (
    <Suspense fallback={<div>Loading system users...</div>}>
      <SystemUsersPage />
    </Suspense>
  );
}
