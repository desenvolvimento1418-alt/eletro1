import { useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Home, FolderKanban, Plus, CalendarDays, User, MoreHorizontal,
  Calculator, Tag, Users, Layers3, Package, Wrench, FileText,
  ClipboardList, Bell, Smartphone, Repeat, LogOut, Settings, Zap,
  CircleDollarSign, Search,
} from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { AppearanceControls } from "@/components/nav/AppearanceControls";
import { ThemeToggle } from "@/components/ui/theme-toggle";

const TABS = [
  { to: "/dashboard", label: "Início", icon: Home },
  { to: "/projects", label: "Projetos", icon: FolderKanban },
  { to: "/schedule", label: "Agenda", icon: CalendarDays },
  { to: "/settings", label: "Perfil", icon: User },
] as const;

const CREATE_ACTIONS = [
  { to: "/projects", label: "Novo Projeto", icon: FolderKanban },
  { to: "/field-mode", label: "Novo Levantamento", icon: Smartphone },
  { to: "/clients", label: "Novo Cliente", icon: Users },
  { to: "/budgets", label: "Novo Orçamento", icon: FileText },
  { to: "/service-orders", label: "Nova Ordem de Serviço", icon: ClipboardList },
  { to: "/schedule", label: "Nova Visita Técnica", icon: CalendarDays },
] as const;

const MORE_ITEMS = [
  { to: "/work-hub", label: "Central da Obra", icon: Zap },
  { to: "/finance", label: "Financeiro", icon: CircleDollarSign },
  { to: "/finance-audit", label: "Auditoria Financeira", icon: Search },
  { to: "/calculator", label: "Calculadora NBR", icon: Calculator },
  { to: "/price-tables", label: "Tabela de Preços", icon: Tag },
  { to: "/services", label: "Tabela de Serviços", icon: Wrench },
  { to: "/materials", label: "Materiais", icon: Package },
  { to: "/compositions", label: "Composições", icon: Layers3 },
  { to: "/clients", label: "Clientes", icon: Users },
  { to: "/budgets", label: "Orçamentos", icon: FileText },
  { to: "/service-orders", label: "Ordens de Serviço", icon: ClipboardList },
  { to: "/notifications", label: "Notificações", icon: Bell },
  { to: "/field-mode", label: "Modo Campo", icon: Smartphone },
  { to: "/settings", label: "Configurações", icon: Settings },
] as const;

function isActive(path: string, to: string) {
  return path === to || path.startsWith(to + "/");
}

export function AppTopBar({
  mode,
  onSwitchMode,
  onSignOut,
}: {
  mode: "field" | "full" | null;
  onSwitchMode: () => void;
  onSignOut: () => void;
}) {
  const [open, setOpen] = useState(false);
  const path = useRouterState({ select: (s) => s.location.pathname });

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-3 bg-sidebar px-4 py-3 text-sidebar-foreground">
      <div className="flex min-w-0 items-center gap-2">
        <Zap className="h-5 w-5 shrink-0 fill-accent text-accent" />
        <span className="truncate font-semibold">Eletricista Pro</span>
        {mode && (
          <span className="shrink-0 rounded bg-accent/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent">
            {mode === "field" ? "Campo" : "Completo"}
          </span>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <ThemeToggle className="hidden sm:inline-flex" />
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger className="press-effect flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm hover:bg-sidebar-accent">
          <MoreHorizontal className="h-5 w-5" />
          <span className="hidden sm:inline">Mais</span>
        </SheetTrigger>
        <SheetContent side="right" className="w-[300px] overflow-y-auto sm:w-[360px]">
          <SheetHeader>
            <SheetTitle>Mais opções</SheetTitle>
          </SheetHeader>
          <div className="mt-4 space-y-1 pb-8">
            <div className="mb-3">
              <AppearanceControls />
            </div>
            {MORE_ITEMS.map((it) => {
              const Icon = it.icon;
              return (
                <Link
                  key={it.label}
                  to={it.to}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm",
                    isActive(path, it.to) ? "bg-accent text-accent-foreground font-medium" : "hover:bg-muted",
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {it.label}
                </Link>
              );
            })}
            <div className="my-2 h-px bg-border" />
            <button
              onClick={() => { setOpen(false); onSwitchMode(); }}
              className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm hover:bg-muted"
            >
              <Repeat className="h-4 w-4" /> Trocar modo
            </button>
            <button
              onClick={() => { setOpen(false); onSignOut(); }}
              className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm text-destructive hover:bg-muted"
            >
              <LogOut className="h-4 w-4" /> Sair
            </button>
          </div>
        </SheetContent>
      </Sheet>
      </div>
    </header>
  );
}

export function AppBottomNav() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const [createOpen, setCreateOpen] = useState(false);

  const go = (to: string) => {
    setCreateOpen(false);
    navigate({ to });
  };

  return (
    <>
      {createOpen && (
        <div className="fixed inset-0 z-40 bg-black/50 animate-fade-in" onClick={() => setCreateOpen(false)}>
          <div
            className="absolute inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] mx-auto w-full max-w-md px-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="animate-slide-up overflow-hidden rounded-2xl border border-border bg-card shadow-xl">
              {CREATE_ACTIONS.map((a) => {
                const Icon = a.icon;
                return (
                  <button
                    key={a.label}
                    onClick={() => go(a.to)}
                    className="press-effect flex w-full items-center gap-3 border-b border-border px-4 py-3.5 text-left text-sm last:border-b-0 hover:bg-muted"
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                      <Icon className="h-4 w-4" />
                    </span>
                    {a.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-sidebar-border bg-sidebar pb-[env(safe-area-inset-bottom)] text-sidebar-foreground">
        <div className="mx-auto grid w-full max-w-2xl grid-cols-5 items-end">
          {TABS.slice(0, 2).map((t) => (
            <NavTab key={t.to} {...t} active={isActive(path, t.to)} />
          ))}

          <div className="flex items-center justify-center">
            <button
              aria-label="Criar novo"
              onClick={() => setCreateOpen((v) => !v)}
              className={cn(
                "press-effect -mt-6 grid h-14 w-14 place-items-center rounded-full bg-accent text-accent-foreground shadow-lg transition-transform duration-200",
                createOpen && "rotate-45",
              )}
            >
              <Plus className="h-7 w-7" />
            </button>
          </div>

          {TABS.slice(2).map((t) => (
            <NavTab key={t.to} {...t} active={isActive(path, t.to)} />
          ))}
        </div>
      </nav>
    </>
  );
}

function NavTab({
  to,
  label,
  icon: Icon,
  active,
}: {
  to: string;
  label: string;
  icon: typeof Home;
  active: boolean;
}) {
  return (
    <Link
      to={to}
      className={cn(
        "press-effect flex flex-col items-center gap-0.5 px-1 py-2.5 text-[11px] transition-colors",
        active ? "text-accent font-semibold" : "text-sidebar-foreground/70 hover:text-sidebar-foreground",
      )}
    >
      <Icon className={cn("h-5 w-5", active && "fill-accent/20")} />
      <span className="truncate">{label}</span>
    </Link>
  );
}
