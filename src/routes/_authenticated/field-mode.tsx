import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Zap, Camera, Calculator, FileText, ChevronRight, FolderKanban, Plus, Layers, ArrowLeft } from "lucide-react";
import { dateBR, STATUS_LABELS } from "@/lib/format";
import { FieldSurveyWizard } from "@/components/field/FieldSurveyWizard";

export const Route = createFileRoute("/_authenticated/field-mode")({
  head: () => ({ meta: [{ title: "Modo Campo — Ajuda Eletricista Pro" }] }),
  component: FieldModePage,
});

function FieldModePage() {
  const navigate = useNavigate();
  const [activeAction, setActiveStepAction] = useState<null | number>(null);

  const recentSurveys = useQuery({
    queryKey: ["field-recent-surveys"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("projects")
        .select("*, clients(name, phone)")
        .order("created_at", { ascending: false })
        .limit(6);

      if (error) return [];
      return data ?? [];
    },
  });

  return (
    <div className="space-y-5 max-w-xl mx-auto">
      {/* Top Title Bar */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black flex items-center gap-2 text-foreground tracking-tight">
            <Zap className="h-6 w-6 text-amber-500 fill-amber-500" /> Modo Campo
          </h1>
          <p className="text-xs text-muted-foreground">
            Levantamentos, fotos e orçamentos ultra-rápidos para visitas de obra
          </p>
        </div>

        {activeAction !== null && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setActiveStepAction(null)}
            className="text-xs font-bold gap-1"
          >
            <ArrowLeft className="h-4 w-4" /> Voltar ao Início
          </Button>
        )}
      </div>

      {activeAction === null ? (
        <>
          {/* 4 BOTOES PRINCIPAIS MOBILE DE AÇÃO RÁPIDA */}
          <div className="grid grid-cols-2 gap-3">
            {/* Tile 1: Novo Levantamento */}
            <button
              type="button"
              onClick={() => setActiveStepAction(1)}
              className="p-5 rounded-3xl bg-gradient-to-br from-primary to-blue-900 text-primary-foreground flex flex-col items-center justify-center text-center space-y-2 shadow-lg shadow-primary/20 hover:scale-[1.02] transition cursor-pointer min-h-[130px]"
            >
              <Zap className="h-8 w-8 text-amber-400 fill-amber-400" />
              <span className="font-extrabold text-sm leading-snug">⚡ Novo Levantamento</span>
            </button>

            {/* Tile 2: Fotos da Obra */}
            <button
              type="button"
              onClick={() => setActiveStepAction(3)}
              className="p-5 rounded-3xl bg-card border-2 border-slate-200/90 text-foreground flex flex-col items-center justify-center text-center space-y-2 shadow-xs hover:border-primary transition cursor-pointer min-h-[130px]"
            >
              <Camera className="h-8 w-8 text-primary" />
              <span className="font-extrabold text-sm leading-snug">📷 Fotos da Obra</span>
            </button>

            {/* Tile 3: Calcular Material */}
            <button
              type="button"
              onClick={() => setActiveStepAction(5)}
              className="p-5 rounded-3xl bg-card border-2 border-slate-200/90 text-foreground flex flex-col items-center justify-center text-center space-y-2 shadow-xs hover:border-primary transition cursor-pointer min-h-[130px]"
            >
              <Calculator className="h-8 w-8 text-emerald-600" />
              <span className="font-extrabold text-sm leading-snug">🧮 Calcular Material</span>
            </button>

            {/* Tile 4: Gerar Orçamento */}
            <button
              type="button"
              onClick={() => setActiveStepAction(6)}
              className="p-5 rounded-3xl bg-card border-2 border-slate-200/90 text-foreground flex flex-col items-center justify-center text-center space-y-2 shadow-xs hover:border-primary transition cursor-pointer min-h-[130px]"
            >
              <FileText className="h-8 w-8 text-amber-600" />
              <span className="font-extrabold text-sm leading-snug">📄 Gerar Orçamento</span>
            </button>
          </div>

          {/* Obras / Levantamentos Recentes */}
          <div className="space-y-2 pt-2">
            <div className="flex justify-between items-center text-xs px-1">
              <span className="font-bold text-foreground flex items-center gap-1.5">
                <FolderKanban className="h-4 w-4 text-primary" /> Obras / Visitas Recentes
              </span>
              <Button variant="link" size="sm" onClick={() => navigate({ to: "/projects" })} className="text-xs p-0 h-auto">
                Ver todos
              </Button>
            </div>

            <div className="space-y-2">
              {(recentSurveys.data ?? []).length === 0 ? (
                <Card className="rounded-2xl">
                  <CardContent className="p-6 text-center text-xs text-muted-foreground">
                    Nenhum levantamento registrado. Toque em "⚡ Novo Levantamento" acima.
                  </CardContent>
                </Card>
              ) : (
                (recentSurveys.data ?? []).map((p: any) => (
                  <Card
                    key={p.id}
                    onClick={() => navigate({ to: "/projects/$id", params: { id: p.id } })}
                    className="rounded-2xl hover:border-primary transition cursor-pointer shadow-xs"
                  >
                    <CardContent className="p-3.5 flex justify-between items-center gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-sm truncate">{p.name}</div>
                        <div className="text-xs text-muted-foreground truncate">
                          {p.clients?.name || "Sem cliente"} · {dateBR(p.created_at)}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-secondary">
                          {STATUS_LABELS[p.status] ?? p.status}
                        </span>
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </div>
        </>
      ) : (
        /* Render Active Wizard Step Component */
        <FieldSurveyWizard initialStep={activeAction} />
      )}
    </div>
  );
}