import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2, Wrench, Minus } from "lucide-react";
import { ServiceType, SERVICE_TYPE_LABELS } from "@/lib/takeoff/takeoff-types";
import {
  ServiceEntry,
  makeServiceEntry,
  serviceEntryLabel,
} from "@/lib/takeoff/service-entries";
import { ServiceSpec } from "@/lib/takeoff/service-spec-types";
import { ServiceSpecQuestions } from "./ServiceSpecQuestions";

interface Props {
  services: ServiceEntry[];
  onChange: (services: ServiceEntry[]) => void;
  compact?: boolean;
}

export function ServiceEntriesEditor({ services, onChange, compact }: Props) {
  const list = services.length > 0 ? services : [makeServiceEntry()];

  const patch = (id: string, partial: Partial<ServiceEntry>) =>
    onChange(list.map((s) => (s.id === id ? { ...s, ...partial } : s)));

  const remove = (id: string) => {
    const next = list.filter((s) => s.id !== id);
    onChange(next.length > 0 ? next : [makeServiceEntry()]);
  };

  const add = () => onChange([...list, makeServiceEntry()]);

  return (
    <div className="space-y-3">
      {list.map((entry, idx) => (
        <div
          key={entry.id}
          className="rounded-xl border bg-card p-3 space-y-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-[11px] font-black">
                {idx + 1}
              </span>
              <span className="text-xs font-bold truncate">
                {serviceEntryLabel(entry)}
              </span>
            </div>
            {list.length > 1 && (
              <button
                type="button"
                onClick={() => remove(entry.id)}
                aria-label="Excluir serviço"
                className="text-destructive hover:opacity-70 shrink-0"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className={compact ? "space-y-2" : "grid gap-2 sm:grid-cols-[1fr_auto]"}>
            <div>
              <Label className="text-[11px] font-bold mb-1 block">Tipo de serviço</Label>
              <Select
                value={entry.serviceType}
                onValueChange={(v) =>
                  patch(entry.id, { serviceType: v as ServiceType, spec: {} })
                }
              >
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(SERVICE_TYPE_LABELS) as ServiceType[]).map((k) => (
                    <SelectItem key={k} value={k}>
                      {SERVICE_TYPE_LABELS[k]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-[11px] font-bold mb-1 block">Quantidade</Label>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  className="h-9 w-9 shrink-0"
                  onClick={() =>
                    patch(entry.id, { quantity: Math.max(1, entry.quantity - 1) })
                  }
                  aria-label="Diminuir quantidade"
                >
                  <Minus className="h-3.5 w-3.5" />
                </Button>
                <Input
                  type="number"
                  min={1}
                  value={entry.quantity}
                  onChange={(e) =>
                    patch(entry.id, {
                      quantity: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className="h-9 w-16 text-center text-sm"
                />
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  className="h-9 w-9 shrink-0"
                  onClick={() => patch(entry.id, { quantity: entry.quantity + 1 })}
                  aria-label="Aumentar quantidade"
                >
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </div>

          <ServiceSpecQuestions
            serviceType={entry.serviceType}
            spec={entry.spec ?? {}}
            onChange={(spec: ServiceSpec) => patch(entry.id, { spec })}
          />
        </div>
      ))}

      <Button
        type="button"
        variant="outline"
        onClick={add}
        className="w-full h-10 text-xs font-bold gap-2 border-dashed"
      >
        <Plus className="h-4 w-4" /> Adicionar serviço
      </Button>

      <p className="text-[11px] text-muted-foreground italic flex items-start gap-1.5">
        <Wrench className="h-3 w-3 mt-0.5 shrink-0" />
        Cada serviço tem suas próprias perguntas técnicas, materiais e mão de obra.
        Materiais e orçamento são recalculados automaticamente a cada alteração.
      </p>
    </div>
  );
}
