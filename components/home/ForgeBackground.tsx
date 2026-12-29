"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useTheme } from "@/lib/use-theme";

const ForgeScene = dynamic(() => import("./ForgeScene"), { ssr: false });

// 3D background for every page except home, which already draws its own.
export function ForgeBackground() {
  const pathname = usePathname();
  const { isLight } = useTheme();
  if (pathname === "/") return null;
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 motion-reduce:hidden">
      <ForgeScene light={isLight} />
    </div>
  );
}
