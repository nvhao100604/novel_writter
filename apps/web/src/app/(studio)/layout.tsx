import type { ReactNode } from "react";
import { StudioGuard } from "@/components/studio/studio-guard";

export default function StudioLayout({ children }: { children: ReactNode }) {
  return <StudioGuard>{children}</StudioGuard>;
}
