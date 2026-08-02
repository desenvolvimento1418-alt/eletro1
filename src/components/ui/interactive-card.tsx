import { useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { haptic } from "@/lib/feedback";

export type QuickAction = {
  label: string;
  icon?: ReactNode;
  onSelect: () => void;
  destructive?: boolean;
};

/**
 * Card interativo: toque abre detalhes, pressionar e segurar abre ações rápidas,
 * deslizar para o lado revela editar/excluir (somente em telas de toque).
 */
export function InteractiveCard({
  children,
  onOpen,
  actions = [],
  onSwipeLeft,
  onSwipeRight,
  className,
  ariaLabel,
}: {
  children: ReactNode;
  onOpen?: () => void;
  actions?: QuickAction[];
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  className?: string;
  ariaLabel?: string;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [dx, setDx] = useState(0);
  const start = useRef<{ x: number; y: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const moved = useRef(false);

  const clearTimer = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    start.current = { x: t.clientX, y: t.clientY };
    moved.current = false;
    if (actions.length) {
      timer.current = setTimeout(() => {
        haptic(18);
        setMenuOpen(true);
      }, 480);
    }
  };

  const onTouchMove = (e: React.TouchEvent) => {
    if (!start.current) return;
    const t = e.touches[0];
    const diffX = t.clientX - start.current.x;
    const diffY = t.clientY - start.current.y;
    if (Math.abs(diffX) > 8 || Math.abs(diffY) > 8) {
      moved.current = true;
      clearTimer();
    }
    if (Math.abs(diffX) > Math.abs(diffY) && (onSwipeLeft || onSwipeRight)) {
      setDx(Math.max(-96, Math.min(96, diffX)));
    }
  };

  const onTouchEnd = () => {
    clearTimer();
    if (dx <= -72 && onSwipeLeft) {
      haptic(14);
      onSwipeLeft();
    } else if (dx >= 72 && onSwipeRight) {
      haptic(14);
      onSwipeRight();
    }
    setDx(0);
    start.current = null;
  };

  return (
    <div className="relative">
      {(onSwipeRight || onSwipeLeft) && dx !== 0 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-between rounded-2xl px-5 text-xs font-semibold">
          <span className={cn("text-primary", dx <= 0 && "opacity-0")}>Editar</span>
          <span className={cn("text-destructive", dx >= 0 && "opacity-0")}>Excluir</span>
        </div>
      )}

      <div
        role={onOpen ? "button" : undefined}
        tabIndex={onOpen ? 0 : undefined}
        aria-label={ariaLabel}
        onClick={() => {
          if (!moved.current) onOpen?.();
        }}
        onKeyDown={(e) => {
          if (onOpen && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            onOpen();
          }
        }}
        onContextMenu={(e) => {
          if (actions.length) {
            e.preventDefault();
            setMenuOpen(true);
          }
        }}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onTouchCancel={onTouchEnd}
        style={dx ? { transform: `translateX(${dx}px)` } : undefined}
        className={cn(
          "press-effect relative rounded-2xl border border-border bg-card transition-[transform,box-shadow] duration-200",
          onOpen && "cursor-pointer hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          className,
        )}
      >
        {children}
      </div>

      {menuOpen && actions.length > 0 && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/50 animate-fade-in"
          onClick={() => setMenuOpen(false)}
        >
          <div
            className="mx-auto mb-[calc(5.5rem+env(safe-area-inset-bottom))] w-full max-w-md px-4 animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xl">
              {actions.map((a) => (
                <button
                  key={a.label}
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    a.onSelect();
                  }}
                  className={cn(
                    "flex w-full items-center gap-3 border-b border-border px-4 py-3.5 text-left text-sm last:border-b-0 hover:bg-muted",
                    a.destructive && "text-destructive",
                  )}
                >
                  {a.icon}
                  {a.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
