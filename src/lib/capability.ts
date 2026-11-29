export interface CapabilitySignals {
  reducedMotion: boolean;
  saveData: boolean;
  deviceMemory?: number;
  hardwareConcurrency?: number;
  webgl2: boolean;
  contextLost: boolean;
}

interface NavigatorWithHints extends Navigator {
  connection?: { saveData?: boolean };
  deviceMemory?: number;
}

/**
 * Detects browser rendering and network capability signals for 3D/360° fallback decisions.
 */
export function detectCapabilitySignals(contextLost = false): CapabilitySignals {
  if (typeof window === "undefined") {
    return {
      reducedMotion: false,
      saveData: false,
      webgl2: false,
      contextLost,
    };
  }

  const nav = navigator as NavigatorWithHints;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const saveData = Boolean(nav.connection?.saveData);
  const deviceMemory = typeof nav.deviceMemory === "number" ? nav.deviceMemory : undefined;
  const hardwareConcurrency =
    typeof nav.hardwareConcurrency === "number" ? nav.hardwareConcurrency : undefined;

  let webgl2 = false;
  try {
    const canvas = document.createElement("canvas");
    webgl2 = Boolean(canvas.getContext("webgl2"));
  } catch {
    webgl2 = false;
  }

  return {
    reducedMotion,
    saveData,
    deviceMemory,
    hardwareConcurrency,
    webgl2,
    contextLost,
  };
}
