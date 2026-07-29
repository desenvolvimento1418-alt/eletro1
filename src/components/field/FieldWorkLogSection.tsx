import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar, Plus, FileText, CheckCircle2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { dateBR } from "@/lib/format";

interface FieldWorkLogSectionProps {
  projectId?: string;
}

export function FieldWorkLogSection({ projectId }: FieldWorkLogSectionProps) {
  const qc = useQueryClient();
  const [openNew, setOpenNew] = useState(false);
  const [logDate, setLogDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [serviceDone, setServiceDone] = useState("");
  const [notes, setNotes] = useState("");

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ["field-work-logs", projectId],
    queryFn: async () => {
      if (!projectId) return [];
      const { data, error } = await supabase
        .from("project_history")
        .select("*")
        .eq("project_id", projectId)
        .order("created_at", { ascending: false });

      if (error) return [];
      return data ?? [];
    },
  });

  const addLogMutation = useMutation({
    mutationFn: async () => {
      if (!projectId) throw new Error("Selecione um projeto para adicionar o diário.");
      if (!serviceDone.trim()) throw new Error("Descreva o serviço realizado.");

      const user = (await supabase.auth.getUser()).data.user!;
      const { error } = await supabase.from("project_history").insert({
        user_id: user.id,
        project_id: projectId,
        action: "diario_campo",
        details: `[${logDate}] ${serviceDone.trim()}${notes ? ` — ${notes.trim()}` : ""}`,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["field-work-logs", projectId] });
      toast.success("Registro de Diário de Obra salvo!");
      setServiceDone("");
      setNotes("");
      setOpenNew(false);
    },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteLogMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("project_history").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["field-work-logs", projectId] });
      toast.info("Registro removido.");
    },
  });

  return (
    <Card className="rounded-2xl border-2">
      <CardHeader className="pb-3 border-b bg-muted/20 flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-base flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" /> Diário de Obra em Campo
          </CardTitle>
          <CardDescription className="text-xs">
            Histórico diário do serviço realizado e acompanhamento na visita
          </CardDescription>
        </div>

        <Button size="sm" onClick={() => setOpenNew(!openNew)} className="gap-1 font-bold text-xs">
          <Plus className="h-4 w-4" /> Novo Registro
        </Button>
      </CardHeader>

      <CardContent className="p-4 space-y-4">
        {openNew && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addLogMutation.mutate();
            }}
            className="p-3 bg-primary/5 border border-primary/20 rounded-xl space-y-3 animate-in fade-in"
          >
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-xs font-bold">Data da Atividade</Label>
                <Input
                  type="date"
                  value={logDate}
                  onChange={(e) => setLogDate(e.target.value)}
                  className="h-9 text-xs mt-1 bg-white"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-bold">Serviço Realizado*</Label>
              <Input
                required
                value={serviceDone}
                onChange={(e) => setServiceDone(e.target.value)}
                placeholder="Ex: Passagem de fiação na cozinha e montagem de 4 tomadas 20A..."
                className="h-9 text-xs mt-1 bg-white"
              />
            </div>

            <div>
              <Label className="text-xs font-bold">Observações do Dia</Label>
              <Textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Detalhes adicionais ou materiais pendentes..."
                className="text-xs mt-1 bg-white"
              />
            </div>

            <div className="flex gap-2 justify-end pt-1">
              <Button type="button" variant="outline" size="sm" onClick={() => setOpenNew(false)}>
                Cancelar
              </Button>
              <Button type="submit" size="sm" disabled={addLogMutation.isPending}>
                {addLogMutation.isPending ? "Salvando..." : "Salvar Diário"}
              </Button>
            </div>
          </form>
        )}

        {/* History List */}
        {isLoading ? (
          <p className="text-xs text-muted-foreground text-center py-4">Carregando diário...</p>
        ) : logs.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-6">
            Nenhum registro de diário para este projeto. Clique em "Novo Registro" para adicionar.
          </p>
        ) : (
          <div className="space-y-2">
            {logs.map((log: any) => (
              <div key={log.id} className="p-3 rounded-xl border bg-card flex justify-between items-start gap-2 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-primary flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      {dateBR(log.created_at)}
                    </span>
                  </div>
                  <p className="text-foreground leading-relaxed">{log.details}</p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (confirm("Remover este item do diário?")) {
                      deleteLogMutation.mutate(log.id);
                    }
                  }}
                  className="text-slate-400 hover:text-red-600 p-1 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}