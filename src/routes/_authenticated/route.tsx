import { createFileRoute, Outlet, redirect, Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Zap, LayoutDashboard, Users, FolderKanban, Package, Wrench, Layers3, FileText, Settings, LogOut, Menu, X, Calculator, Tag, Smartphone, Repeat, Camera, Bell, CalendarDays, ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import { BudgetRealtimeNotifier } from "@/components/BudgetRealtimeNotifier";
import { useAppMode, clearAppMode } from "@/lib/app-mode";

export const Route = createFileRoute("/_authenticated")({
  beforeLoad: async () => {
    if (typeof window !== "undefined") {
      try {
        const { data, error } = await supabase.auth.getUser();
        if (error || !data.user) throw redirect({ to: "/auth" });
        return { user: data.user };
      } catch (e) {
        if (e && typeof e === "object" && "to" in e) throw e;
        throw redirect({ to: "/auth" });
      }
    }
  },
  component: Shell,
});

const NAV_FULL = [
  { to: "/field-mode", label: "Modo Campo", icon: Smartphone, highlight: true },
  { to: "/dashboard", label: "Painel", icon: LayoutDashboard },
  { to: "/clients", label: "Clientes", icon: Users },
  { to: "/projects", label: "Projetos", icon: FolderKanban },
  { to: "/budgets", label: "Orçamentos", icon: FileText },
  { to: "/schedule", label: "Agenda de Obras", icon: CalendarDays },
  { to: "/service-orders", label: "Ordens de Serviço", icon: ClipboardList },
  { to: "/notifications", label: "Notificações", icon: Bell },
  { to: "/price-tables", label: "Tabela de Preços", icon: Tag },
  { to: "/materials", label: "Materiais", icon: Package },
  { to: "/services", label: "Serviços", icon: Wrench },
  { to: "/compositions", label: "Composições", icon: Layers3 },
  { to: "/calculator", label: "Calculadora", icon: Calculator },
  { to: "/settings", label: "Perfil", icon: Settings },
] as const;

const NAV_FIELD = [
  { to: "/field-mode", label: "Modo Campo", icon: Smartphone, highlight: true },
  { to: "/projects", label: "Levantamentos", icon: FolderKanban },
  { to: "/clients", label: "Clientes", icon: Users },
  { to: "/schedule", label: "Agenda de Obras", icon: CalendarDays },
  { to: "/service-orders", label: "Ordens de Serviço", icon: ClipboardList },
  { to: "/budgets", label: "Orçamentos", icon: FileText },
  { to: "/calculator", label: "Cálculo Materiais", icon: Calculator },
  { to: "/settings", label: "Perfil", icon: Settings },
] as const;

function Shell() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  const mode = useAppMode();
  const nav = mode === "field" ? NAV_FIELD : NAV_FULL;

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        navigate({ to: "/auth", replace: true });
      } else if (mode === null) {
        navigate({ to: "/mode-select", replace: true });
      }
    });
  }, [navigate, mode]);

  const signOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    clearAppMode();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  const switchMode = () => {
    clearAppMode();
    navigate({ to: "/mode-select", replace: true });
  };

  return (
    <div className="flex min-h-screen bg-background">
      <BudgetRealtimeNotifier />
      <aside className="hidden lg:flex w-60 flex-col bg-sidebar text-sidebar-foreground">
        <SidebarInner path={path} nav={nav} mode={mode} onSignOut={signOut} onSwitchMode={switchMode} />
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 bg-sidebar text-sidebar-foreground flex flex-col">
            <SidebarInner path={path} nav={nav} mode={mode} onSignOut={signOut} onSwitchMode={switchMode} onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between bg-sidebar text-sidebar-foreground px-4 py-3">
          <div className="flex items-center gap-2">
            <Zap className="h-5 w-5 fill-accent text-accent" />
            <span className="font-semibold">Eletricista Pro</span>
            {mode && (
              <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-accent/20 text-accent font-bold">
                {mode === "field" ? "Campo" : "Completo"}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            <Button
              size="sm"
              variant="ghost"
              onClick={switchMode}
              className="text-xs h-8 gap-1 text-sidebar-foreground hover:bg-sidebar-accent"
            >
              <Repeat className="h-3.5 w-3.5" /> Modo
            </Button>
            <Button variant="ghost" size="icon" onClick={() => setOpen(true)} className="text-sidebar-foreground hover:bg-sidebar-accent">
              <Menu className="h-5 w-5" />
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function SidebarInner({
  path,
  nav,
  mode,
  onSignOut,
  onSwitchMode,
  onNavigate,
}: {
  path: string;
  nav: ReadonlyArray<{ to: string; label: string; icon: any; highlight?: boolean }>;
  mode: "field" | "full" | null;
  onSignOut: () => void;
  onSwitchMode: () => void;
  onNavigate?: () => void;
}) {
  return (
    <>
      <div className="flex items-center justify-between px-5 py-5 border-b border-sidebar-border">
        <div className="flex items-center gap-2">
          <Zap className="h-6 w-6 fill-accent text-accent" />
          <div>
            <div className="text-sm font-bold leading-tight">Eletricista Pro</div>
            <div className="text-[10px] uppercase tracking-wider opacity-70">
              {mode === "field" ? "Modo Campo" : mode === "full" ? "Projeto Completo" : "MVP"}
            </div>
          </div>
        </div>
        {onNavigate && (
          <button onClick={onNavigate} className="lg:hidden text-sidebar-foreground">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>
      <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
        {nav.map((it) => {
          const Icon = it.icon;
          const active = path === it.to || path.startsWith(it.to + "/");
          const isHighlight = it.highlight;

          return (
            <Link
              key={it.to}
              to={it.to}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                active
                  ? "bg-accent text-accent-foreground font-medium"
                  : isHighlight
                  ? "bg-primary/30 text-amber-300 font-bold border border-primary/50 hover:bg-primary/40"
                  : "hover:bg-sidebar-accent"
              )}
            >
              <Icon className="h-4 w-4" />
              {it.label}
            </Link>
          );
        })}
      </nav>
      <div className="p-3 border-t border-sidebar-border space-y-1">
        <button
          onClick={() => {
            onSwitchMode();
            onNavigate?.();
          }}
          className="w-full flex items-center gap-3 rounded-md px-3 py-2 text-sm hover:bg-sidebar-accent"
        >
          <Repeat className="h-4 w-4" />
          Trocar modo
        </button>
        <button
          onClick={onSignOut}
          className="w-full flex items-center gap-3 rounded-md px-3 py-2 text-sm hover:bg-sidebar-accent"
        >
          <LogOut className="h-4 w-4" />
          Sair
        </button>
      </div>
    </>
  );
}