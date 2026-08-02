import { useRef, useState, type ReactNode } from "react";
import { Loader2, ArrowDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { haptic } from "@/lib/feedback";

const THRESHOLD = 72;

/** Arrastar para atualizar listas (somente toque). */
export function PullToRefresh({
  onRefresh,
  children,
  className,
}: {
  onRefresh: () => Promise<unknown> | void;
  children: ReactNode;
  className?: string;
}) {
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef<number | null>(null);

  const onTouchStart = (e: React.TouchEvent) => {
    if (refreshing) return;
    const scroller = document.scrollingElement ?? document.documentElement;
    if (scroller.scrollTop > 4) return;
    startY.current = e.touches[0].clientY;
  };

  const onTouchMove = (e: React.TouchEvent) => {
    if (startY.current === null) return;
    const diff = e.touches[0].clientY - startY.current;
    if (diff > 0) setPull(Math.min(110, diff * 0.5));
  };

  const onTouchEnd = async () => {
    const reached = pull >= THRESHOLD;
    startY.current = null;
    setPull(0);
    if (!reached || refreshing) return;
    haptic(14);
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  const visible = pull > 4 || refreshing;

  return (
    <div
      className={cn("relative", className)}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onTouchCancel={onTouchEnd}
    >
      <div
        className="pointer-events-none flex items-center justify-center overflow-hidden transition-[height] duration-200"
        style={{ height: refreshing ? 44 : pull }}
        aria-hidden={!visible}
      >
        {visible && (
          <span className="grid h-9 w-9 place-items-center rounded-full bg-card text-primary shadow-md">
            {refreshing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowDown
                className={cn("h-4 w-4 transition-transform duration-200", pull >= THRESHOLD && "rotate-180")}
              />
            )}
          </span>
        )}
      </div>
      <div style={{ transform: `translateY(${refreshing ? 0 : pull * 0.15}px)` }}>{children}</div>
    </div>
  );
}
