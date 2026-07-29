export type AppMode = "field" | "full";

const KEY = "aep_app_mode";

export function getAppMode(): AppMode | null {
  if (typeof window === "undefined") return null;
  const v = window.localStorage.getItem(KEY);
  return v === "field" || v === "full" ? v : null;
}

export function setAppMode(mode: AppMode) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, mode);
  window.dispatchEvent(new Event("aep-mode-change"));
}

export function clearAppMode() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(KEY);
  window.dispatchEvent(new Event("aep-mode-change"));
}

import { useEffect, useState } from "react";

export function useAppMode(): AppMode | null {
  const [mode, setMode] = useState<AppMode | null>(() => getAppMode());
  useEffect(() => {
    const sync = () => setMode(getAppMode());
    window.addEventListener("aep-mode-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("aep-mode-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return mode;
}
