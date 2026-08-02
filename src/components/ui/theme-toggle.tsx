import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme, type ThemePref } from "@/lib/theme";
import { cn } from "@/lib/utils";

const OPTIONS: { value: ThemePref; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Claro", icon: Sun },
  { value: "dark", label: "Escuro", icon: Moon },
  { value: "system", label: "Sistema", icon: Monitor },
];

/** Alternância de tema: claro, escuro ou automático (sistema). */
export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();

  return (
    <div
      role="radiogroup"
      aria-label="Tema do aplicativo"
      className={cn("inline-flex items-center gap-0.5 rounded-full bg-black/15 p-0.5", className)}
    >
      {OPTIONS.map((o) => {
        const Icon = o.icon;
        const active = theme === o.value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={`Tema ${o.label.toLowerCase()}`}
            title={`Tema ${o.label.toLowerCase()}`}
            onClick={() => setTheme(o.value)}
            className={cn(
              "grid h-8 w-8 place-items-center rounded-full transition-colors duration-200",
              active ? "bg-accent text-accent-foreground" : "text-current/70 hover:text-current",
            )}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}
