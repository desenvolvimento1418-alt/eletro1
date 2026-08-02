import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Inbox, Loader2, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Variant = "empty" | "error" | "loading" | "success" | "offline";

const PRESETS: Record<Variant, { icon: typeof Inbox; tone: string }> = {
  empty: { icon: Inbox, tone: "bg-muted text-muted-foreground" },
  error: { icon: AlertTriangle, tone: "bg-destructive/10 text-destructive" },
  loading: { icon: Loader2, tone: "bg-primary/10 text-primary" },
  success: { icon: CheckCircle2, tone: "bg-success/10 text-success" },
  offline: { icon: WifiOff, tone: "bg-warning/15 text-warning-foreground" },
};

export function StateView({
  variant = "empty",
  title,
  description,
  actionLabel,
  onAction,
  secondary,
  icon,
  className,
}: {
  variant?: Variant;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  secondary?: ReactNode;
  icon?: typeof Inbox;
  className?: string;
}) {
  const preset = PRESETS[variant];
  const Icon = icon ?? preset.icon;

  return (
    <div
      role={variant === "error" ? "alert" : undefined}
      aria-busy={variant === "loading" || undefined}
      className={cn(
        "animate-fade-in flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-card/50 px-5 py-10 text-center",
        className,
      )}
    >
      <span className={cn("grid h-14 w-14 place-items-center rounded-full", preset.tone)}>
        <Icon className={cn("h-7 w-7", variant === "loading" && "animate-spin")} aria-hidden="true" />
      </span>
      <div className="space-y-1">
        <p className="text-base font-semibold text-foreground">{title}</p>
        {description && <p className="mx-auto max-w-sm text-sm text-muted-foreground">{description}</p>}
      </div>
      {actionLabel && onAction && (
        <Button onClick={onAction} className="mt-1">
          {actionLabel}
        </Button>
      )}
      {secondary}
    </div>
  );
}

export function EmptyState(props: Omit<Parameters<typeof StateView>[0], "variant">) {
  return <StateView variant="empty" {...props} />;
}

export function ErrorState({
  onRetry,
  ...props
}: Omit<Parameters<typeof StateView>[0], "variant" | "onAction" | "actionLabel"> & { onRetry?: () => void }) {
  return (
    <StateView
      variant="error"
      actionLabel={onRetry ? "Tentar novamente" : undefined}
      onAction={onRetry}
      {...props}
    />
  );
}
