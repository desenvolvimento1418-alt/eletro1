import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Check, X, AlertTriangle, ShieldCheck, Zap } from "lucide-react";

export interface ChecklistState {
  supplyType: "monofasico" | "bifasico" | "trifasico";
  hasDR: "sim" | "nao" | "obs";
  drNotes?: string;
  hasDPS: "sim" | "nao" | "obs";
  dpsNotes?: string;
  circuitsIdentified: "sim" | "nao" | "obs";
  busbarAdequate: "sim" | "nao" | "obs";
  cablesHeating: "sim" | "nao" | "obs";
  oldWiring: "sim" | "nao" | "obs";
  needsAdequacy: "sim" | "nao" | "obs";
  generalNotes?: string;
}

interface FieldChecklistSectionProps {
  initialState?: Partial<ChecklistState>;
  onChange?: (state: ChecklistState) => void;
}

const DEFAULT_CHECKLIST: ChecklistState = {
  supplyType: "monofasico",
  hasDR: "nao",
  hasDPS: "nao",
  circuitsIdentified: "nao",
  busbarAdequate: "sim",
  cablesHeating: "nao",
  oldWiring: "sim",
  needsAdequacy: "sim",
  generalNotes: "",
};

export function FieldChecklistSection({ initialState, onChange }: FieldChecklistSectionProps) {
  const [state, setState] = useState<ChecklistState>({
    ...DEFAULT_CHECKLIST,
    ...initialState,
  });

  useEffect(() => {
    if (onChange) {
      onChange(state);
    }
  }, [state, onChange]);

  const setItem = (key: keyof ChecklistState, val: any) => {
    setState((prev) => ({ ...prev, [key]: val }));
  };

  return (
    <div className="space-y-4">
      {/* Fornecimento / Entrada */}
      <Card className="border-2 rounded-2xl">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-sm font-bold flex items-center gap-2 text-primary">
            <Zap className="h-4 w-4 text-primary" /> Entrada de Energia
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-1">
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: "monofasico", label: "Monofásico" },
              { id: "bifasico", label: "Bifásico" },
              { id: "trifasico", label: "Trifásico" },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setItem("supplyType", st.id)}
                className={`py-3 px-2 rounded-xl text-xs font-bold border transition cursor-pointer flex flex-col items-center justify-center ${
                  state.supplyType === st.id
                    ? "bg-primary text-primary-foreground border-primary shadow-sm"
                    : "bg-card hover:bg-muted text-foreground border-slate-200"
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Checklist Quadro e Segurança */}
      <Card className="border-2 rounded-2xl">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-sm font-bold flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600" /> Inspeção do Quadro Elétrico (QDF)
          </CardTitle>
          <CardDescription className="text-xs">
            Responda toque a toque durante a vistoria
          </CardDescription>
        </CardHeader>

        <CardContent className="p-4 pt-2 space-y-3">
          <CheckRow
            title="Possui Disjuntor DR (30mA)?"
            value={state.hasDR}
            onChange={(val) => setItem("hasDR", val)}
          />

          <CheckRow
            title="Possui DPS contra Surtos/Raios?"
            value={state.hasDPS}
            onChange={(val) => setItem("hasDPS", val)}
          />

          <CheckRow
            title="Circuitos Identificados/Anotados?"
            value={state.circuitsIdentified}
            onChange={(val) => setItem("circuitsIdentified", val)}
          />

          <CheckRow
            title="Barramento Padrão Adequado?"
            value={state.busbarAdequate}
            onChange={(val) => setItem("busbarAdequate", val)}
          />
        </CardContent>
      </Card>

      {/* Checklist Fiação e Riscos */}
      <Card className="border-2 rounded-2xl">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-sm font-bold flex items-center gap-2 text-amber-600">
            <AlertTriangle className="h-4 w-4" /> Diagnóstico de Instalação Existente
          </CardTitle>
        </CardHeader>

        <CardContent className="p-4 pt-2 space-y-3">
          <CheckRow
            title="Sinais de Sobrecarga / Cabos Aquecendo?"
            value={state.cablesHeating}
            onChange={(val) => setItem("cablesHeating", val)}
            alertOnYes
          />

          <CheckRow
            title="Fiação Antiga / Rigida sem Aterramento?"
            value={state.oldWiring}
            onChange={(val) => setItem("oldWiring", val)}
            alertOnYes
          />

          <CheckRow
            title="Necessita Adequação Urgente NBR 5410?"
            value={state.needsAdequacy}
            onChange={(val) => setItem("needsAdequacy", val)}
            alertOnYes
          />

          <div className="pt-2">
            <label className="text-xs font-bold text-foreground block mb-1">
              Observações Técnicas da Visita
            </label>
            <Input
              value={state.generalNotes || ""}
              onChange={(e) => setItem("generalNotes", e.target.value)}
              placeholder="Ex: Fiação de pano antiga no sótão. Falta cabo terra no chuveiro."
              className="text-xs rounded-xl h-10"
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function CheckRow({
  title,
  value,
  onChange,
  alertOnYes = false,
}: {
  title: string;
  value: "sim" | "nao" | "obs";
  onChange: (val: "sim" | "nao" | "obs") => void;
  alertOnYes?: boolean;
}) {
  return (
    <div className="p-2.5 rounded-xl border bg-muted/20 space-y-2">
      <div className="flex justify-between items-center text-xs">
        <span className="font-semibold text-foreground leading-snug">{title}</span>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={() => onChange("sim")}
          className={`py-2 px-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer ${
            value === "sim"
              ? alertOnYes
                ? "bg-red-500 text-white shadow-xs"
                : "bg-emerald-600 text-white shadow-xs"
              : "bg-white border hover:bg-slate-50 text-slate-700"
          }`}
        >
          <Check className="h-3.5 w-3.5 stroke-[3]" /> Sim
        </button>

        <button
          type="button"
          onClick={() => onChange("nao")}
          className={`py-2 px-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer ${
            value === "nao"
              ? !alertOnYes
                ? "bg-red-500 text-white shadow-xs"
                : "bg-emerald-600 text-white shadow-xs"
              : "bg-white border hover:bg-slate-50 text-slate-700"
          }`}
        >
          <X className="h-3.5 w-3.5 stroke-[3]" /> Não
        </button>

        <button
          type="button"
          onClick={() => onChange("obs")}
          className={`py-2 px-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer ${
            value === "obs"
              ? "bg-amber-500 text-white shadow-xs"
              : "bg-white border hover:bg-slate-50 text-slate-700"
          }`}
        >
          <AlertTriangle className="h-3.5 w-3.5" /> Obs.
        </button>
      </div>
    </div>
  );
}