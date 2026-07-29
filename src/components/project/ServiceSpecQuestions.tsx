import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ServiceType } from "@/lib/takeoff/takeoff-types";
import {
  ServiceSpec,
  EQUIPMENT_LABELS,
  EquipmentType,
  EquipmentInstallMode,
  YesNoUnknown,
  EquipmentNeed,
  EQUIPMENT_NEED_LABELS,
  PanelSwapReason,
  PANEL_SWAP_REASON_LABELS,
  PanelFeature,
  PANEL_FEATURE_LABELS,
  ReformScope,
  ReformNeed,
  REFORM_NEED_LABELS,
  MaintenanceProblem,
  MAINTENANCE_PROBLEM_LABELS,
} from "@/lib/takeoff/service-spec-types";
import { ChecklistAnswer } from "@/lib/takeoff/takeoff-types";

interface Props {
  serviceType: ServiceType;
  spec: ServiceSpec;
  onChange: (spec: ServiceSpec) => void;
}

function ChipRow<T extends string>({
  value,
  onSelect,
  options,
}: {
  value: T | undefined;
  onSelect: (v: T) => void;
  options: { key: T; label: string }[];
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          onClick={() => onSelect(o.key)}
          className={`px-3 py-1 text-[11px] font-bold rounded-md border transition ${
            value === o.key
              ? "bg-primary text-primary-foreground border-primary"
              : "bg-card hover:bg-muted"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function CheckboxList<T extends string>({
  values,
  onToggle,
  options,
}: {
  values: T[] | undefined;
  onToggle: (v: T) => void;
  options: { key: T; label: string }[];
}) {
  const set = new Set(values ?? []);
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
      {options.map((o) => {
        const active = set.has(o.key);
        return (
          <button
            key={o.key}
            type="button"
            onClick={() => onToggle(o.key)}
            className={`px-3 py-2 text-[11px] font-semibold rounded-md border text-left transition ${
              active ? "bg-primary/10 border-primary text-primary" : "bg-card hover:bg-muted"
            }`}
          >
            {active ? "☑" : "☐"} {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function ServiceSpecQuestions({ serviceType, spec, onChange }: Props) {
  const patch = (partial: Partial<ServiceSpec>) => onChange({ ...spec, ...partial });

  if (serviceType === "instalacao_equipamentos") {
    const s = spec.equipmentInstall ?? {};
    const setEq = (partial: Partial<typeof s>) =>
      patch({ equipmentInstall: { ...s, ...partial } });
    const toggleNeed = (n: EquipmentNeed) => {
      const arr = new Set(s.needs ?? []);
      arr.has(n) ? arr.delete(n) : arr.add(n);
      setEq({ needs: Array.from(arr) });
    };
    return (
      <div className="space-y-3 rounded-lg border bg-muted/10 p-3">
        <div className="text-xs font-bold text-primary">Perguntas técnicas — Instalação de equipamento</div>

        <div>
          <Label className="text-[11px] font-bold mb-1 block">Qual equipamento será instalado?</Label>
          <Select value={s.equipment} onValueChange={(v) => setEq({ equipment: v as EquipmentType })}>
            <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Selecionar…" /></SelectTrigger>
            <SelectContent>
              {(Object.keys(EQUIPMENT_LABELS) as EquipmentType[]).map((k) => (
                <SelectItem key={k} value={k}>{EQUIPMENT_LABELS[k]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {s.equipment === "outro" && (
            <Input
              className="mt-1.5 h-9 text-sm"
              placeholder="Descrever equipamento"
              value={s.equipmentOther ?? ""}
              onChange={(e) => setEq({ equipmentOther: e.target.value })}
            />
          )}
        </div>

        <div>
          <Label className="text-[11px] font-bold mb-1 block">É instalação nova ou troca?</Label>
          <ChipRow<EquipmentInstallMode>
            value={s.mode}
            onSelect={(v) => setEq({ mode: v })}
            options={[
              { key: "novo", label: "Instalação nova" },
              { key: "substituicao", label: "Substituição" },
            ]}
          />
        </div>

        <div>
          <Label className="text-[11px] font-bold mb-1 block">Já existe circuito exclusivo?</Label>
          <ChipRow<YesNoUnknown>
            value={s.hasCircuit}
            onSelect={(v) => setEq({ hasCircuit: v })}
            options={[
              { key: "sim", label: "Sim" },
              { key: "nao", label: "Não" },
              { key: "nao_sabe", label: "Não sabe" },
            ]}
          />
        </div>

        <div>
          <Label className="text-[11px] font-bold mb-1 block">Já existe disjuntor adequado?</Label>
          <ChipRow<ChecklistAnswer>
            value={s.hasBreaker}
            onSelect={(v) => setEq({ hasBreaker: v })}
            options={[
              { key: "sim", label: "Sim" },
              { key: "nao", label: "Não" },
            ]}
          />
        </div>

        <div>
          <Label className="text-[11px] font-bold mb-1 block">Já existe cabo adequado?</Label>
          <ChipRow<ChecklistAnswer>
            value={s.hasCable}
            onSelect={(v) => setEq({ hasCable: v })}
            options={[
              { key: "sim", label: "Sim" },
              { key: "nao", label: "Não" },
            ]}
          />
        </div>

        <div>
          <Label className="text-[11px] font-bold mb-1 block">Será necessário:</Label>
          <CheckboxList<EquipmentNeed>
            values={s.needs}
            onToggle={toggleNeed}
            options={(Object.keys(EQUIPMENT_NEED_LABELS) as EquipmentNeed[]).map((k) => ({
              key: k, label: EQUIPMENT_NEED_LABELS[k],
            }))}
          />
        </div>
      </div>
    );
  }

  if (serviceType === "troca_quadro") {
    const s = spec.panelSwap ?? {};
    const setPn = (partial: Partial<typeof s>) => patch({ panelSwap: { ...s, ...partial } });
    const toggleFeat = (f: PanelFeature) => {
      const arr = new Set(s.features ?? []);
      arr.has(f) ? arr.delete(f) : arr.add(f);
      setPn({ features: Array.from(arr) });
    };
    return (
      <div className="space-y-3 rounded-lg border bg-muted/10 p-3">
        <div className="text-xs font-bold text-primary">Perguntas técnicas — Troca de quadro</div>

        <div>
          <Label className="text-[11px] font-bold mb-1 block">Motivo da troca:</Label>
          <ChipRow<PanelSwapReason>
            value={s.reason}
            onSelect={(v) => setPn({ reason: v })}
            options={(Object.keys(PANEL_SWAP_REASON_LABELS) as PanelSwapReason[]).map((k) => ({
              key: k, label: PANEL_SWAP_REASON_LABELS[k],
            }))}
          />
        </div>

        <div>
          <Label className="text-[11px] font-bold mb-1 block">O novo quadro terá:</Label>
          <CheckboxList<PanelFeature>
            values={s.features}
            onToggle={toggleFeat}
            options={(Object.keys(PANEL_FEATURE_LABELS) as PanelFeature[]).map((k) => ({
              key: k, label: PANEL_FEATURE_LABELS[k],
            }))}
          />
        </div>
      </div>
    );
  }

  if (serviceType === "reforma") {
    const s = spec.reform ?? {};
    const setRf = (partial: Partial<typeof s>) => patch({ reform: { ...s, ...partial } });
    const toggleNeed = (n: ReformNeed) => {
      const arr = new Set(s.needs ?? []);
      arr.has(n) ? arr.delete(n) : arr.add(n);
      setRf({ needs: Array.from(arr) });
    };
    return (
      <div className="space-y-3 rounded-lg border bg-muted/10 p-3">
        <div className="text-xs font-bold text-primary">Perguntas técnicas — Reforma</div>

        <div>
          <Label className="text-[11px] font-bold mb-1 block">Escopo da reforma:</Label>
          <ChipRow<ReformScope>
            value={s.scope}
            onSelect={(v) => setRf({ scope: v })}
            options={[
              { key: "parcial", label: "Parcial" },
              { key: "completa", label: "Completa" },
            ]}
          />
        </div>

        <div>
          <Label className="text-[11px] font-bold mb-1 block">Será necessário:</Label>
          <CheckboxList<ReformNeed>
            values={s.needs}
            onToggle={toggleNeed}
            options={(Object.keys(REFORM_NEED_LABELS) as ReformNeed[]).map((k) => ({
              key: k, label: REFORM_NEED_LABELS[k],
            }))}
          />
        </div>
      </div>
    );
  }

  if (serviceType === "manutencao") {
    const s = spec.maintenance ?? {};
    return (
      <div className="space-y-3 rounded-lg border bg-muted/10 p-3">
        <div className="text-xs font-bold text-primary">Perguntas técnicas — Manutenção</div>
        <div>
          <Label className="text-[11px] font-bold mb-1 block">Problema encontrado:</Label>
          <ChipRow<MaintenanceProblem>
            value={s.problem}
            onSelect={(v) => patch({ maintenance: { problem: v } })}
            options={(Object.keys(MAINTENANCE_PROBLEM_LABELS) as MaintenanceProblem[]).map((k) => ({
              key: k, label: MAINTENANCE_PROBLEM_LABELS[k],
            }))}
          />
        </div>
      </div>
    );
  }

  return null;
}
