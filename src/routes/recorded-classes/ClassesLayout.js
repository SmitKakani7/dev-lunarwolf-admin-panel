"use client";

import { useEffect, useState } from "react";
import { useHasPermission } from "@/hooks/useHasPermission";
import { Loading } from "./ui";
import arena from "@/routes/lunar-arena/arena.module.scss";

/** Page frame. Waits for the permissions, so a refused user never triggers a request. */
export default function ClassesLayout({ children }) {
  const allowed = useHasPermission("recorded_classes");
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return <main className={arena.arena}>{mounted && allowed ? children : <Loading label="Loading recorded classes" />}</main>;
}
