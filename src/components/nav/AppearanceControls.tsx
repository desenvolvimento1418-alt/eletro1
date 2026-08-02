import { useEffect, useState } from "react";
import { Minus, Plus, Type } from "lucide-react";
import { ThemeToggle } from "@/components/ui/theme-toggle";

const KEY = "app-font-scale";
const STEPS = [0.9, 1, 1.1, 1.25];

function applyScale(scale: number) {
  document.documentElement.style.setProperty("--font-scale", String(scale));
}

/** Aparência: tema (claro/escuro/sistema) e tamanho da fonte. */
export function AppearanceControls() {
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const stored = Number(window.localStorage.getItem(KEY));
    const value = STEPS.includes(stored) ? stored : 1;
    setScale(value);
    applyScale(value);
  }, []);

  const change = (dir: -1 | 1) => {
    const idx = Math.min(STEPS.length - 1, Math.max(0, STEPS.indexOf(scale) + dir));
    const next = STEPS[idx];
    setScale(next);
    applyScale(next);
    try {
      window.localStorage.setItem(KEY, String(next));
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="space-y-3 rounded-xl border border-border p-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium">Tema</span>
        <ThemeToggle className="bg-muted" />
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-sm font-medium">
          <Type className="h-4 w-4" aria-hidden="true" /> Tamanho da fonte
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Diminuir tamanho da fonte"
            onClick={() => change(-1)}
            className="press-effect grid h-9 w-9 place-items-center rounded-full bg-muted"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="w-12 text-center text-xs tabular-nums text-muted-foreground">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            aria-label="Aumentar tamanho da fonte"
            onClick={() => change(1)}
            className="press-effect grid h-9 w-9 place-items-center rounded-full bg-muted"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
