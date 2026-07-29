import { createFileRoute, useNavigate, redirect } from "@tanstack/react-router";
import { Zap, HardHat, LayoutDashboard, ChevronRight } from "lucide-react";
import { setAppMode } from "@/lib/app-mode";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/mode-select")({
  beforeLoad: async () => {
    if (typeof window !== "undefined") {
      const { data } = await supabase.auth.getSession();
      if (!data.session) throw redirect({ to: "/auth" });
    }
  },
  head: () => ({
    meta: [
      { title: "Escolha o modo — Ajuda Eletricista Pro" },
      { name: "description", content: "Escolha entre Modo Campo ou Projeto Completo." },
    ],
  }),
  component: ModeSelectPage,
});

function ModeSelectPage() {
  const navigate = useNavigate();

  const choose = (mode: "field" | "full") => {
    setAppMode(mode);
    navigate({ to: mode === "field" ? "/field-mode" : "/dashboard", replace: true });
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center py-8 bg-background">
      <div className="text-center mb-8 max-w-lg">
        <div className="inline-flex items-center gap-2 mb-4">
          <Zap className="h-8 w-8 text-amber-400 fill-amber-400" />
          <span className="text-2xl font-black tracking-tight">Ajuda Eletricista Pro</span>
        </div>
        <h1 className="text-3xl font-black tracking-tight text-foreground">
          Como deseja utilizar o sistema?
        </h1>
        <p className="text-sm text-muted-foreground mt-2">
          Você pode alternar entre os modos a qualquer momento. Os dados são os mesmos.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 w-full max-w-3xl px-4">
        <button
          onClick={() => choose("field")}
          className="group text-left rounded-3xl p-6 bg-gradient-to-br from-primary to-blue-900 text-primary-foreground shadow-xl hover:scale-[1.02] transition min-h-[240px] flex flex-col justify-between"
        >
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 text-xs font-bold mb-4">
              <HardHat className="h-3.5 w-3.5" /> RÁPIDO
            </div>
            <div className="text-2xl font-black flex items-center gap-2">
              ⚡ Modo Campo
            </div>
            <p className="text-sm opacity-90 mt-2">
              Interface simplificada para levantamentos rápidos em obra.
            </p>
            <ul className="text-xs mt-4 space-y-1 opacity-90">
              <li>• Novo levantamento</li>
              <li>• Ambientes e pontos</li>
              <li>• Fotos e checklist</li>
              <li>• Cálculo de materiais</li>
              <li>• Orçamento rápido</li>
            </ul>
          </div>
          <div className="flex items-center justify-end gap-1 text-sm font-bold text-amber-300 mt-4 group-hover:translate-x-1 transition">
            Entrar no Modo Campo <ChevronRight className="h-4 w-4" />
          </div>
        </button>

        <button
          onClick={() => choose("full")}
          className="group text-left rounded-3xl p-6 bg-card border-2 border-border text-foreground shadow-md hover:border-primary hover:scale-[1.02] transition min-h-[240px] flex flex-col justify-between"
        >
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold mb-4">
              <LayoutDashboard className="h-3.5 w-3.5" /> COMPLETO
            </div>
            <div className="text-2xl font-black flex items-center gap-2">
              🏗 Projeto Completo
            </div>
            <p className="text-sm text-muted-foreground mt-2">
              Acesso ao sistema completo com todas as configurações avançadas.
            </p>
            <ul className="text-xs mt-4 space-y-1 text-muted-foreground">
              <li>• Todas as configurações</li>
              <li>• Composições e catálogos</li>
              <li>• Tabelas de preço</li>
              <li>• Projeto detalhado</li>
              <li>• Relatórios completos</li>
            </ul>
          </div>
          <div className="flex items-center justify-end gap-1 text-sm font-bold text-primary mt-4 group-hover:translate-x-1 transition">
            Entrar no Projeto Completo <ChevronRight className="h-4 w-4" />
          </div>
        </button>
      </div>
    </div>
  );
}
