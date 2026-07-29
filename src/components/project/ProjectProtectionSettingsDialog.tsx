import { useState } from "react";
import { Dialog, DialogContent, DialogHeader } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Shield, Layers, Plug, Lightbulb, FileText, ChevronDown, Check, ArrowLeft } from "lucide-react";
import { toast } from "sonner";

interface ProjectProtectionSettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectName?: string;
  onSave?: (settings: ProtectionSettings) => void;
}

export interface ProtectionSettings {
  drLevel: string;
  circuitOrg: string;
  equipmentHandling: string;
  lightingDivision: string;
  reportFormat: string;
}

export function ProjectProtectionSettingsDialog({
  open,
  onOpenChange,
  onSave,
}: ProjectProtectionSettingsDialogProps) {
  const [expanded, setExpanded] = useState<string | null>(null);

  const [settings, setSettings] = useState<ProtectionSettings>({
    drLevel: "Econômico",
    circuitOrg: "Equilibrado",
    equipmentHandling: "Automático",
    lightingDivision: "Mais econômico",
    reportFormat: "Equilibrado",
  });

  const toggleExpand = (key: string) => {
    setExpanded(expanded === key ? null : key);
  };

  const handleFinish = () => {
    if (onSave) onSave(settings);
    toast.success("Configurações de proteção atualizadas com sucesso!");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-0 overflow-hidden bg-slate-50 border-none rounded-3xl max-h-[92vh] flex flex-col">
        {/* Top bar step navigation */}
        <div className="p-4 bg-white border-b flex items-center justify-between">
          <button
            onClick={() => onOpenChange(false)}
            className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 hover:bg-slate-200"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <span className="font-bold text-slate-800 text-lg">Proteção</span>
          <span className="text-xs text-slate-400 font-medium">6 de 7</span>
        </div>

        {/* Step dots indicator */}
        <div className="px-6 pt-3 pb-1 bg-white">
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mb-3">
            <div className="bg-blue-600 h-full w-[85%]" />
          </div>
          <div className="flex items-center justify-between max-w-xs mx-auto text-xs">
            <span className="h-5 w-5 rounded-full bg-emerald-500 text-white flex items-center justify-center"><Check className="h-3 w-3 stroke-[3]" /></span>
            <span className="h-5 w-5 rounded-full bg-emerald-500 text-white flex items-center justify-center"><Check className="h-3 w-3 stroke-[3]" /></span>
            <span className="h-5 w-5 rounded-full bg-emerald-500 text-white flex items-center justify-center"><Check className="h-3 w-3 stroke-[3]" /></span>
            <span className="h-5 w-5 rounded-full bg-emerald-500 text-white flex items-center justify-center"><Check className="h-3 w-3 stroke-[3]" /></span>
            <span className="h-5 w-5 rounded-full bg-emerald-500 text-white flex items-center justify-center"><Check className="h-3 w-3 stroke-[3]" /></span>
            <span className="h-5 w-5 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-[10px]">6</span>
            <span className="h-5 w-5 rounded-full bg-slate-200 text-slate-500 font-medium flex items-center justify-center text-[10px]">7</span>
          </div>
        </div>

        {/* Content body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              Configurações de proteção
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Os valores recomendados já estão aplicados. Toque para ajustar.
            </p>
          </div>

          <div className="space-y-3 pt-1">
            {/* 1. Nível de proteção (DR) */}
            <SettingCard
              icon={<Shield className="h-5 w-5 text-blue-600" />}
              iconBg="bg-blue-100/70"
              title="Nível de proteção (DR)"
              value={settings.drLevel}
              isOpen={expanded === "dr"}
              onToggle={() => toggleExpand("dr")}
              options={[
                { label: "Econômico", desc: "1 IDR Geral no Quadro Principal" },
                { label: "Norma NBR 5410", desc: "IDR nas áreas molhadas e externas" },
                { label: "Alta Segurança", desc: "IDR por grupo de circuitos" },
              ]}
              onSelect={(val) => setSettings({ ...settings, drLevel: val })}
            />

            {/* 2. Como organizar os circuitos? */}
            <SettingCard
              icon={<Layers className="h-5 w-5 text-blue-600" />}
              iconBg="bg-blue-100/70"
              title="Como organizar os circuitos?"
              value={settings.circuitOrg}
              isOpen={expanded === "circuit"}
              onToggle={() => toggleExpand("circuit")}
              options={[
                { label: "Equilibrado", desc: "Divisão por carga e proximidade" },
                { label: "Por cômodo", desc: "Circuitos independentes por ambiente" },
                { label: "Por tipo de carga", desc: "Separação estrita Iluminação vs Tomadas" },
              ]}
              onSelect={(val) => setSettings({ ...settings, circuitOrg: val })}
            />

            {/* 3. Como tratar equipamentos? */}
            <SettingCard
              icon={<Plug className="h-5 w-5 text-blue-600" />}
              iconBg="bg-blue-100/70"
              title="Como tratar equipamentos?"
              value={settings.equipmentHandling}
              isOpen={expanded === "equip"}
              onToggle={() => toggleExpand("equip")}
              options={[
                { label: "Automático", desc: "Circuito dedicado para cargas > 1500W" },
                { label: "Dedicar todos", desc: "TUE individual para cada eletrodoméstico" },
                { label: "Agrupar leves", desc: "Agrupa equipamentos de baixa potência" },
              ]}
              onSelect={(val) => setSettings({ ...settings, equipmentHandling: val })}
            />

            {/* 4. Como dividir a iluminação? */}
            <SettingCard
              icon={<Lightbulb className="h-5 w-5 text-blue-600" />}
              iconBg="bg-blue-100/70"
              title="Como dividir a iluminação?"
              value={settings.lightingDivision}
              isOpen={expanded === "light"}
              onToggle={() => toggleExpand("light")}
              options={[
                { label: "Mais econômico", desc: "1 Circuito geral de iluminação" },
                { label: "Dividido por zona", desc: "Separação Social x Íntimo" },
                { label: "Por pavimento", desc: "1 Circuito por andar ou área" },
              ]}
              onSelect={(val) => setSettings({ ...settings, lightingDivision: val })}
            />

            {/* 5. Formato do relatório */}
            <SettingCard
              icon={<FileText className="h-5 w-5 text-blue-600" />}
              iconBg="bg-blue-100/70"
              title="Formato do relatório"
              value={settings.reportFormat}
              isOpen={expanded === "report"}
              onToggle={() => toggleExpand("report")}
              options={[
                { label: "Equilibrado", desc: "Resumo executivo + Memorial unifilar" },
                { label: "Simplificado", desc: "Apenas lista de compras e valores" },
                { label: "Completo NBR", desc: "Memorial descritivo detalhado" },
              ]}
              onSelect={(val) => setSettings({ ...settings, reportFormat: val })}
            />
          </div>
        </div>

        {/* Footer buttons */}
        <div className="p-4 bg-white border-t flex gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="flex-1 rounded-full h-12 border-slate-300 font-semibold text-slate-700"
          >
            Voltar
          </Button>
          <Button
            type="button"
            onClick={handleFinish}
            className="flex-1 rounded-full h-12 bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-md shadow-blue-500/20"
          >
            Concluir configurações
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function SettingCard({
  icon,
  iconBg,
  title,
  value,
  isOpen,
  onToggle,
  options,
  onSelect,
}: {
  icon: React.ReactNode;
  iconBg: string;
  title: string;
  value: string;
  isOpen: boolean;
  onToggle: () => void;
  options: { label: string; desc: string }[];
  onSelect: (val: string) => void;
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden transition">
      <div
        onClick={onToggle}
        className="p-3.5 flex items-center justify-between cursor-pointer select-none"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className={`h-11 w-11 rounded-full ${iconBg} flex items-center justify-center shrink-0`}>
            {icon}
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-slate-900 text-sm leading-snug">{title}</h3>
            <p className="text-xs text-slate-500 font-medium truncate">{value}</p>
          </div>
        </div>
        <ChevronDown
          className={`h-5 w-5 text-slate-400 shrink-0 transition-transform duration-200 ${
            isOpen ? "rotate-180 text-blue-600" : ""
          }`}
        />
      </div>

      {isOpen && (
        <div className="px-3.5 pb-3.5 pt-1 border-t border-slate-100 bg-slate-50/50 space-y-1.5">
          {options.map((opt) => {
            const selected = value === opt.label;
            return (
              <div
                key={opt.label}
                onClick={() => {
                  onSelect(opt.label);
                  onToggle();
                }}
                className={`p-2.5 rounded-xl border text-xs flex items-center justify-between cursor-pointer transition ${
                  selected
                    ? "bg-blue-50 border-blue-500 text-blue-900 font-semibold"
                    : "bg-white border-slate-200 hover:bg-slate-100 text-slate-700"
                }`}
              >
                <div>
                  <div className="font-bold">{opt.label}</div>
                  <div className="text-[11px] text-slate-500 font-normal">{opt.desc}</div>
                </div>
                {selected && <Check className="h-4 w-4 text-blue-600" />}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}