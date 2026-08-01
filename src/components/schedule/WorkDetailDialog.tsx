import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Calendar,
  Clock,
  MapPin,
  User,
  Wrench,
  Package,
  FileText,
  FolderKanban,
  Trash2,
  Pencil,
  Plus,
} from "lucide-react";
import { brl } from "@/lib/format";
import { WORK_STATUS, fmtDayLong, priorityMeta, timeRange, workStatusMeta } from "@/lib/work-schedule";
import type { WorkStatus } from "@/lib/work-schedule";
import { statusPatch, type WorkScheduleRow } from "@/hooks/useWorkSchedules";
import { WorkPhotosSection } from "@/components/photos/WorkPhotosSection";
import { WorkTimerPanel } from "@/components/schedule/WorkTimerPanel";
import { logWorkEvent } from "@/hooks/useWorkTimer";
import { plannedMinutesFrom } from "@/lib/work-timer";

type ChecklistItem = { text: string; done: boolean };

const readChecklist = (raw: unknown): ChecklistItem[] =>
  Array.isArray(raw)
    ? (raw as ChecklistItem[]).filter((i) => i && typeof i.text === "string")
    : [];

type Props = {
  work: WorkScheduleRow | null;
  onOpenChange: (v: boolean) => void;
  onEdit: (work: WorkScheduleRow) => void;
  onDelete: (id: string) => void;
  onPatch: (id: string, patch: Record<string, unknown>) => void;
};

export function WorkDetailDialog({ work, onOpenChange, onEdit, onDelete, onPatch }: Props) {
  const [newTask, setNewTask] = useState("");
  const open = !!work;

  const { data: items = [] } = useQuery({
    queryKey: ["work-budget-items", work?.budget_id],
    enabled: !!work?.budget_id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("budget_items")
        .select("id, item_kind, description, unit, quantity, unit_price, total")
        .eq("budget_id", work!.budget_id!)
        .order("sort_order");
      if (error) throw error;
      return data ?? [];
    },
  });

  if (!work) return null;

  const meta = workStatusMeta(work.status);
  const prio = priorityMeta(work.priority);
  const services = items.filter((i) => i.item_kind !== "material");
  const materials = items.filter((i) => i.item_kind === "material");
  const checklist = readChecklist(work.checklist);

  const saveChecklist = (next: ChecklistItem[]) => onPatch(work.id, { checklist: next });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2">
            {work.title}
            <span className={`text-xs px-2 py-0.5 rounded font-semibold ${meta.badge}`}>
              {meta.icon} {meta.label}
            </span>
            <span className={`text-xs px-2 py-0.5 rounded font-semibold ${prio.badge}`}>{prio.label}</span>
          </DialogTitle>
          <DialogDescription>Detalhes da obra agendada e dados sincronizados do projeto.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Ações rápidas */}
          <div className="flex flex-wrap gap-2 items-center">
            <Select
              value={String(work.status)}
              onValueChange={(v) => {
                onPatch(work.id, statusPatch(v as WorkStatus));
                void logWorkEvent(work.id, "status", {
                  note: workStatusMeta(v).label,
                });
              }}
            >
              <SelectTrigger className="w-[200px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {WORK_STATUS.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.icon} {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button size="sm" asChild>
              <Link to="/work-hub/$id" params={{ id: work.id }} search={{ kind: "work" as const }}>
                🏗 Central da Obra
              </Link>
            </Button>
            <Button variant="outline" size="sm" onClick={() => onEdit(work)}>
              <Pencil className="h-4 w-4 mr-1" /> Editar
            </Button>
            {work.project_id && (
              <Button size="sm" asChild>
                <Link to="/projects/$id" params={{ id: work.project_id }}>
                  <FolderKanban className="h-4 w-4 mr-1" /> Abrir Projeto
                </Link>
              </Button>
            )}
            {work.budget_id && (
              <Button variant="outline" size="sm" asChild>
                <Link to="/budgets/$id" params={{ id: work.budget_id }}>
                  <FileText className="h-4 w-4 mr-1" /> Orçamento
                </Link>
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              className="text-destructive"
              onClick={() => onDelete(work.id)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>

          {/* Dados principais */}
          <Card>
            <CardContent className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <Info icon={<Calendar className="h-4 w-4" />} label="Data" value={fmtDayLong(work.scheduled_date)} />
              <Info icon={<Clock className="h-4 w-4" />} label="Horário" value={timeRange(work.start_time, work.end_time)} />
              <Info icon={<User className="h-4 w-4" />} label="Cliente" value={work.client?.name ?? "—"} />
              <Info icon={<User className="h-4 w-4" />} label="Responsável" value={work.assignee ?? "—"} />
              <Info
                icon={<MapPin className="h-4 w-4" />}
                label="Endereço"
                value={work.address || work.project?.address || work.client?.address || "—"}
              />
              <Info
                icon={<Wrench className="h-4 w-4" />}
                label="Tipo de serviço"
                value={work.service_type || work.project?.service_type || "—"}
              />
              {work.client?.phone && (
                <Info icon={<User className="h-4 w-4" />} label="Telefone" value={work.client.phone} />
              )}
              {work.budget && (
                <Info
                  icon={<FileText className="h-4 w-4" />}
                  label={`Orçamento (V${work.budget.version})`}
                  value={brl(work.budget.grand_total)}
                />
              )}
            </CardContent>
          </Card>

          {/* Serviços e materiais */}
          {(services.length > 0 || materials.length > 0) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <ItemList title="Serviços contratados" icon={<Wrench className="h-4 w-4" />} rows={services} />
              <ItemList title="Materiais" icon={<Package className="h-4 w-4" />} rows={materials} />
            </div>
          )}

          {/* Observações */}
          {work.notes && (
            <Card>
              <CardContent className="p-4">
                <p className="text-xs font-bold mb-1">Observações</p>
                <p className="text-sm whitespace-pre-wrap text-muted-foreground">{work.notes}</p>
              </CardContent>
            </Card>
          )}

          {/* Checklist */}
          <Card>
            <CardContent className="p-4 space-y-2">
              <p className="text-xs font-bold">Checklist da obra</p>
              {checklist.length === 0 && (
                <p className="text-xs text-muted-foreground">Nenhuma tarefa. Adicione abaixo.</p>
              )}
              {checklist.map((item, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <Checkbox
                    checked={item.done}
                    onCheckedChange={(v) =>
                      saveChecklist(checklist.map((c, i) => (i === idx ? { ...c, done: !!v } : c)))
                    }
                  />
                  <span className={`text-sm flex-1 ${item.done ? "line-through text-muted-foreground" : ""}`}>
                    {item.text}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => saveChecklist(checklist.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
              <div className="flex gap-2 pt-1">
                <Input
                  value={newTask}
                  onChange={(e) => setNewTask(e.target.value)}
                  placeholder="Nova tarefa…"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && newTask.trim()) {
                      saveChecklist([...checklist, { text: newTask.trim().slice(0, 200), done: false }]);
                      setNewTask("");
                    }
                  }}
                />
                <Button
                  variant="outline"
                  onClick={() => {
                    if (!newTask.trim()) return;
                    saveChecklist([...checklist, { text: newTask.trim().slice(0, 200), done: false }]);
                    setNewTask("");
                  }}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>

          <Separator />

          {/* Cronômetro da obra */}
          <WorkTimerPanel
            workId={work.id}
            plannedMinutes={
              (work as { planned_minutes?: number | null }).planned_minutes ??
              plannedMinutesFrom(work.start_time, work.end_time)
            }
          />


          {/* Fotos da vistoria */}
          <WorkPhotosSection
            projectId={work.project_id ?? undefined}
            clientId={work.client_id ?? undefined}
            budgetId={work.budget_id ?? undefined}
            onPhotoUploaded={(caption) =>
              void logWorkEvent(work.id, "photo", { note: caption })
            }
            title="Fotos da vistoria"
            description="Registros vinculados a este projeto/orçamento."
            allowUpload
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Info({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex gap-2">
      <span className="text-muted-foreground mt-0.5">{icon}</span>
      <div className="min-w-0">
        <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="font-medium break-words">{value}</p>
      </div>
    </div>
  );
}

function ItemList({
  title,
  icon,
  rows,
}: {
  title: string;
  icon: React.ReactNode;
  rows: { id: string; description: string; unit: string; quantity: number; total: number }[];
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-xs font-bold mb-2 flex items-center gap-1">
          {icon} {title}
        </p>
        {rows.length === 0 ? (
          <p className="text-xs text-muted-foreground">Nenhum item.</p>
        ) : (
          <ul className="space-y-1 max-h-56 overflow-y-auto">
            {rows.map((r) => (
              <li key={r.id} className="flex justify-between gap-2 text-xs border-b border-border/50 pb-1">
                <span className="flex-1 break-words">{r.description}</span>
                <span className="text-muted-foreground whitespace-nowrap">
                  {r.quantity} {r.unit}
                </span>
                <span className="font-medium whitespace-nowrap">{brl(r.total)}</span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
