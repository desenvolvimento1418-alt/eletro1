import type { ComponentProps, ReactNode } from "react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Botão de ação flutuante (FAB) posicionado acima da bottom navigation,
 * ao alcance do polegar. No desktop fica no canto inferior direito.
 */
export function Fab({
  label,
  icon,
  className,
  ...props
}: ComponentProps<"button"> & { label: string; icon?: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "press-effect fixed bottom-[calc(6.25rem+env(safe-area-inset-bottom))] right-4 z-40",
        "inline-flex h-14 items-center gap-2 rounded-full bg-accent px-5 text-accent-foreground shadow-xl",
        "ring-offset-background transition-transform duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        "animate-scale-in md:bottom-8 md:right-8",
        className,
      )}
      {...props}
    >
      {icon ?? <Plus className="h-6 w-6" aria-hidden="true" />}
      <span className="hidden text-sm font-semibold sm:inline">{label}</span>
    </button>
  );
}
