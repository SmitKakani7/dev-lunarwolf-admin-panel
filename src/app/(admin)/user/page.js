import { Suspense } from "react";
import UsersPage from "@/routes/users";

export const dynamic = "force-dynamic";

export default function UserPage() {
  return (
    <Suspense fallback={<div>Loading users...</div>}>
      <UsersPage />
    </Suspense>
  );
}
