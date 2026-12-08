"use client";

import { useEffect } from "react";
import { startPanelNavigation } from "./panelNavigation";

/** Makes the discovery panels follow the URL. Works without WebGL. */
export function PanelController() {
  useEffect(() => startPanelNavigation(), []);
  return null;
}
