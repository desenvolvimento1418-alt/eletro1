import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { ClipboardCheck, Wrench } from "lucide-react";
import {
  ChecklistInput,
  ChecklistAnswer,
} from "@/lib/takeoff/takeoff-types";
import { ServiceEntry } from "@/lib/takeoff/service-entries";
import { ServiceEntriesEditor } from "./ServiceEntriesEditor";

interface Props {
  services: ServiceEntry[];
  checklist: ChecklistInput;
  onServicesChange: (v: ServiceEntry[]) => void;
  onChecklistChange: (v: ChecklistInput) => void;
}


const CHECKS: { key: keyof ChecklistInput; label: string; hint?: string }[] = [
  { key: "hasDR", label: "Imóvel já possui DR (IDR) instalado e adequado?" },
  { key: "hasDPS", label: "Imóvel já possui DPS (proteção contra surtos) adequado?" },
  { key: "boardAdequate", label: "Quadro elétrico atual está adequado?" },
  { key: "hasGrounding", label: "Possui aterramento adequado?" },
  { key: "circuitsIdentified", label: "Circuitos identificados/anotados?" },
  { key: "cablesHeating", label: "Sinais de sobrecarga / cabos aquecendo?" },
  { key: "oldWiring", label: "Fiação antiga sem aterramento?" },
  { key: "needsAdequacy", label: "Necessita adequação urgente NBR 5410?" },
];

export function ProjectServiceChecklistCard({
  services,
  checklist,
  onServicesChange,
  onChecklistChange,
}: Props) {
  const set = (key: keyof ChecklistInput, val: ChecklistAnswer) => {
    onChecklistChange({ ...checklist, [key]: val });
  };

  return (
    <Card>
      <CardHeader className="pb-3 bg-muted/20 border-b">
        <CardTitle className="text-base font-bold flex items-center gap-2">
          <ClipboardCheck className="h-4 w-4 text-primary" /> Serviços & Checklist da Obra
        </CardTitle>
        <CardDescription className="text-xs">
          Adicione todos os serviços da obra. Cada serviço tem perguntas próprias e gera seus materiais e mão de obra; o checklist evita duplicar DR, DPS, quadro etc. que já existem.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-4 space-y-4">
        <div>
          <Label className="text-xs font-bold flex items-center gap-1.5 mb-2">
            <Wrench className="h-3.5 w-3.5 text-primary" /> Serviços do Levantamento
          </Label>
          <ServiceEntriesEditor services={services} onChange={onServicesChange} />
        </div>


        <div className="space-y-2">
          {CHECKS.map((c) => {
            const val = (checklist[c.key] as ChecklistAnswer | undefined) || "nao";
            return (
              <div
                key={c.key}
                className="p-2.5 rounded-lg border bg-muted/10 flex justify-between items-center gap-3"
              >
                <span className="text-xs font-semibold flex-1">{c.label}</span>
                <div className="flex gap-1">
                  {(["sim", "nao", "obs"] as ChecklistAnswer[]).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => set(c.key, opt)}
                      className={`px-3 py-1 text-[11px] font-bold rounded-md border transition ${
                        val === opt
                          ? opt === "sim"
                            ? "bg-emerald-600 text-white border-emerald-600"
                            : opt === "nao"
                            ? "bg-red-500 text-white border-red-500"
                            : "bg-amber-500 text-white border-amber-500"
                          : "bg-card hover:bg-muted"
                      }`}
                    >
                      {opt === "sim" ? "Sim" : opt === "nao" ? "Não" : "Obs"}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div className="text-[11px] text-muted-foreground italic border-t pt-2">
          Regra geral: o sistema analisa <b>Tipo de serviço + Ambientes + Pontos + Checklist</b> para gerar materiais e serviços realmente necessários — DR/DPS/aterramento/quadro só entram se faltarem no imóvel.
        </div>
      </CardContent>
    </Card>
  );
}
