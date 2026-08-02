import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

/** Transição suave na abertura/fechamento de telas (200–300 ms). */
export function PageTransition({ children, className }: { children: ReactNode; className?: string }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [key, setKey] = useState(pathname);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setKey(pathname);
  }, [pathname]);

  return (
    <div key={key} className={cn("animate-page-in", className)}>
      {children}
    </div>
  );
}
