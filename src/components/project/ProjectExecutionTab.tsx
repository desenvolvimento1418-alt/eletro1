import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Wrench, MessageCircle, ClipboardCheck, PlayCircle, Trophy } from "lucide-react";
import { toast } from "sonner";
import { ProjectPhotoGallery } from "@/components/project/ProjectPhotoGallery";

interface ExecutionStep {
  id: string;
  title: string;
  description: string;
  category: string;
}

const DEFAULT_STEPS: ExecutionStep[] = [
  {
    id: "step_1",
    title: "1. Marcação e Infraestrutura Bruta",
    description: "Marcação de pontos nas paredes, rasgos, assentamento de caixas 4x2/4x4 e eletrodutos.",
    category: "Infraestrutura",
  },
  {
    id: "step_2",
    title: "2. Passagem da Fiação e Condutores",
    description: "Infiltração e passagem de cabos nos conduítes (Fase, Neutro, Terra e Retornos conforme NBR 5410).",
    category: "Fiação",
  },
  {
    id: "step_3",
    title: "3. Montagem do Quadro de Distribuição (QDF)",
    description: "Instalação do barramento, disjuntores DIN, DPS, IDR (DR) e identificação/anotação dos circuitos.",
    category: "Quadros",
  },
  {
    id: "step_4",
    title: "4. Instalação dos Módulos e Acabamentos",
    description: "Montagem de tomadas TUG/TUE, espelhos, interruptores simples/paralelos.",
    category: "Acabamento",
  },
  {
    id: "step_5",
    title: "5. Instalação da Iluminação",
    description: "Fixação e conexão de plafons, painéis LED, pendentes, spots e refletores.",
    category: "Iluminação",
  },
  {
    id: "step_6",
    title: "6. Testes, Medições e Entrega da Obra",
    description: "Teste de tensão nos pontos, teste do botão do DR, verificação de polaridade e limpeza final.",
    category: "Finalização",
  },
];

interface ProjectExecutionTabProps {
  project: any;
}

export function ProjectExecutionTab({ project }: ProjectExecutionTabProps) {
  const storageKey = `project_execution_steps_${project.id}`;
  const notesKey = `project_execution_notes_${project.id}`;

  const [completedSteps, setCompletedSteps] = useState<Record<string, boolean>>({ step_1: true });
  const [fieldNotes, setNotes] = useState<string>("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedSteps = localStorage.getItem(storageKey);
      if (savedSteps) {
        try {
          setCompletedSteps(JSON.parse(savedSteps));
        } catch {}
      }
      const savedNotes = localStorage.getItem(notesKey);
      if (savedNotes) {
        setNotes(savedNotes);
      }
    }
  }, [storageKey, notesKey]);

  const toggleStep = (stepId: string) => {
    setCompletedSteps((prev) => {
      const next = { ...prev, [stepId]: !prev[stepId] };
      if (typeof window !== "undefined") {
        localStorage.setItem(storageKey, JSON.stringify(next));
      }
      return next;
    });
  };

  const handleNotesChange = (val: string) => {
    setNotes(val);
    if (typeof window !== "undefined") {
      localStorage.setItem(notesKey, val);
    }
  };

  const totalSteps = DEFAULT_STEPS.length;
  const doneCount = Object.values(completedSteps).filter(Boolean).length;
  const progressPercent = Math.round((doneCount / totalSteps) * 100);

  const buildStatusReportText = () => {
    let txt = `🛠️ *ACOMPANHAMENTO DE EXECUÇÃO DA OBRA* 🛠️\n`;
    txt += `Obra: *${project.name}*\n`;
    txt += `Progresso Geral: *${progressPercent}% concluído* (${doneCount}/${totalSteps} etapas)\n\n`;
    txt += `*STATUS DAS ETAPAS:*\n`;

    DEFAULT_STEPS.forEach((step) => {
      const isDone = completedSteps[step.id];
      txt += `${isDone ? "✅ [CONCLUÍDO]" : "⏳ [EM ANDAMENTO]"}: ${step.title}\n`;
    });

    if (fieldNotes.trim()) {
      txt += `\n*NOTAS DE CAMPO / REGISTRO:* \n${fieldNotes}\n`;
    }

    return txt;
  };

  const copyStatusReport = () => {
    navigator.clipboard.writeText(buildStatusReportText());
    toast.success("Relatório de progresso copiado para a área de transferência!");
  };

  const sendWhatsappStatus = () => {
    const text = buildStatusReportText();
    const phone =
      project.clients?.whatsapp?.replace(/\D/g, "") || project.clients?.phone?.replace(/\D/g, "") || "";
    const url = phone
      ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank");
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center flex-wrap gap-2 no-print">
        <div>
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Wrench className="h-5 w-5 text-primary" /> Diário de Campo & Execução de Obra
          </h2>
          <p className="text-xs text-muted-foreground">
            Acompanhe o passo a passo da instalação elétrica em campo e envie atualizações ao cliente.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={copyStatusReport}>
            <ClipboardCheck className="h-4 w-4" /> Copiar Progresso
          </Button>
          <Button size="sm" onClick={sendWhatsappStatus}>
            <MessageCircle className="h-4 w-4" /> Atualizar Cliente (WhatsApp)
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {/* Checklist de Etapas */}
        <Card className="md:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center justify-between">
              <span>Etapas de Instalação</span>
              <span className="text-xs font-semibold text-primary">{doneCount} de {totalSteps} concluídas</span>
            </CardTitle>
            <Progress value={progressPercent} className="h-2 mt-2" />
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2">
              {DEFAULT_STEPS.map((step) => {
                const checked = !!completedSteps[step.id];
                return (
                  <div
                    key={step.id}
                    onClick={() => toggleStep(step.id)}
                    className={`p-3 rounded-lg border transition cursor-pointer flex items-start space-x-3 ${
                      checked
                        ? "bg-success/5 border-success/30"
                        : "bg-card hover:border-primary/50"
                    }`}
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={() => toggleStep(step.id)}
                      className="mt-1"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center">
                        <span
                          className={`font-semibold text-sm ${
                            checked ? "line-through text-muted-foreground" : "text-foreground"
                          }`}
                        >
                          {step.title}
                        </span>
                        <span className="text-[10px] font-medium bg-secondary px-2 py-0.5 rounded text-secondary-foreground">
                          {step.category}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{step.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-2">
              <Label className="text-xs font-semibold">Anotações do Eletricista em Obra</Label>
              <Textarea
                rows={3}
                value={fieldNotes}
                onChange={(e) => handleNotesChange(e.target.value)}
                placeholder="Ex.: Tubulação da cozinha estava obstruída; adicionado conduíte externo. Passagem finalizada em 14/10."
                className="text-xs mt-1"
              />
            </div>
          </CardContent>
        </Card>

        {/* Resumo do Progresso */}
        <Card className="bg-primary/5 border-primary/20 flex flex-col justify-between">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <PlayCircle className="h-5 w-5 text-primary" /> Status da Obra
            </CardTitle>
            <CardDescription>Resumo em tempo real do avanço técnico</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 flex-1 flex flex-col justify-between">
            <div className="text-center py-6 space-y-2">
              <div className="text-5xl font-black text-primary">{progressPercent}%</div>
              <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                {progressPercent === 100 ? (
                  <span className="text-success flex items-center justify-center gap-1">
                    <Trophy className="h-4 w-4 text-amber-500 fill-amber-500" /> Obra 100% Concluída!
                  </span>
                ) : (
                  <span>Em Execução em Campo</span>
                )}
              </div>
            </div>

            <div className="space-y-2 border-t pt-4 text-xs text-muted-foreground">
              <div className="flex justify-between">
                <span>Cliente:</span>
                <span className="font-semibold text-foreground">{project.clients?.name || "—"}</span>
              </div>
              <div className="flex justify-between">
                <span>Endereço:</span>
                <span className="font-semibold text-foreground truncate max-w-[150px]">
                  {project.address || "Não informado"}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Padrão Elétrico:</span>
                <span className="font-semibold text-foreground">
                  {project.supply_type} · {project.voltage}V
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Registro Fotográfico da Obra */}
      <ProjectPhotoGallery
        projectId={project.id}
        stepKey="execucao"
        title="Galeria Fotográfica da Obra"
        description="Registre imagens de Antes, Durante e Depois para prestar contas e comprovar a qualidade ao cliente."
      />
    </div>
  );
}