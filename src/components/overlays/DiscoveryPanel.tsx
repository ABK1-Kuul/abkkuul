import type { ReactNode } from "react";

interface DiscoveryPanelProps {
  id: string;
  /** The 3D object this panel describes. */
  focus: string;
  /** Section to show after closing a panel opened from a shared link. */
  home: string;
  children: ReactNode;
}

