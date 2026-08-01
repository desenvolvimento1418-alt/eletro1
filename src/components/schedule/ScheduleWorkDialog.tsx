import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { WORK_PRIORITY, WORK_STATUS, todayISO } from "@/lib/work-schedule";
import type { WorkScheduleRow } from "@/hooks/useWorkSchedules";

export type SchedulePrefill = {
  title?: string;
  project_id?: string | null;
  budget_id?: string | null;
  client_id?: string | null;
  service_type?: string | null;
  address?: string | null;
};

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  /** Registro existente para edição */
  work?: WorkScheduleRow | null;
  /** Dados vindos do orçamento/projeto ao criar */
  prefill?: SchedulePrefill;
};

const emptyForm = {
  title: "Obra",
  scheduled_date: todayISO(),
  start_time: "08:00",
  end_time: "17:00",
  priority: "media",
  assignee: "",
  status: "agendada",
  notes: "",
  service_type: "",
  address: "",
};

export function ScheduleWorkDialog({ open, onOpenChange, work, prefill }: Props) {
  const qc = useQueryClient();
  const [form, setForm] = useState({ ...emptyForm });

  useEffect(() => {
    if (!open) return;
    if (work) {
      setForm({
        title: work.title ?? "Obra",
        scheduled_date: work.scheduled_date,
        start_time: work.start_time?.slice(0, 5) ?? "",
        end_time: work.end_time?.slice(0, 5) ?? "",
        priority: String(work.priority ?? "media"),
        assignee: work.assignee ?? "",
        status: String(work.status ?? "agendada"),
        notes: work.notes ?? "",
        service_type: work.service_type ?? "",
        address: work.address ?? "",
      });
    } else {
      setForm({
        ...emptyForm,
        title: prefill?.title ?? "Obra",
        service_type: prefill?.service_type ?? "",
        address: prefill?.address ?? "",
      });
    }
  }, [open, work, prefill]);

  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const save = useMutation({
    mutationFn: async () => {
      if (!form.scheduled_date) throw new Error("Informe a data da execução");
      const payload = {
        title: form.title.trim().slice(0, 200) || "Obra",
        scheduled_date: form.scheduled_date,
        start_time: form.start_time || null,
        end_time: form.end_time || null,
        priority: form.priority,
        assignee: form.assignee.trim().slice(0, 200) || null,
        status: form.status,
        notes: form.notes.trim().slice(0, 2000) || null,
        service_type: form.service_type || null,
        address: form.address.trim().slice(0, 400) || null,
      };

      if (work) {
        const { error } = await supabase.from("work_schedules").update(payload).eq("id", work.id);
        if (error) throw error;
        return;
      }

      const { data: auth } = await supabase.auth.getUser();
      const uid = auth.user?.id;
      if (!uid) throw new Error("Sessão expirada. Entre novamente.");

      const { error } = await supabase.from("work_schedules").insert({
        ...payload,
        user_id: uid,
        project_id: prefill?.project_id ?? null,
        budget_id: prefill?.budget_id ?? null,
        client_id: prefill?.client_id ?? null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["work-schedules"] });
      toast.success(work ? "Agendamento atualizado" : "Obra agendada com sucesso");
      onOpenChange(false);
    },
    onError: (e: unknown) => toast.error((e as Error).message),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{work ? "Editar agendamento" : "Agendar obra"}</DialogTitle>
          <DialogDescription>
            Defina data, horário e responsável. A obra aparece automaticamente na Agenda de Obras.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1">
            <Label>Identificação da obra</Label>
            <Input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="Ex.: Instalação — Ap. 402" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <Label>Data da execução</Label>
              <Input type="date" value={form.scheduled_date} onChange={(e) => set("scheduled_date", e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Início</Label>
              <Input type="time" value={form.start_time} onChange={(e) => set("start_time", e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Previsão de término</Label>
              <Input type="time" value={form.end_time} onChange={(e) => set("end_time", e.target.value)} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Prioridade</Label>
              <Select value={form.priority} onValueChange={(v) => set("priority", v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {WORK_PRIORITY.map((p) => (
                    <SelectItem key={p.value} value={p.value}>
                      {p.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => set("status", v)}>
                <SelectTrigger>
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
            </div>
          </div>

          <div className="space-y-1">
            <Label>Responsável pela execução</Label>
            <Input
              value={form.assignee}
              onChange={(e) => set("assignee", e.target.value)}
              placeholder="Ex.: João (equipe A)"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Tipo de serviço</Label>
              <Input
                value={form.service_type}
                onChange={(e) => set("service_type", e.target.value)}
                placeholder="Ex.: Instalação nova"
              />
            </div>
            <div className="space-y-1">
              <Label>Endereço</Label>
              <Input
                value={form.address}
                onChange={(e) => set("address", e.target.value)}
                placeholder="Endereço da obra"
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label>Observações</Label>
            <Textarea rows={3} value={form.notes} onChange={(e) => set("notes", e.target.value)} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={() => save.mutate()} disabled={save.isPending}>
            {save.isPending ? "Salvando…" : work ? "Salvar alterações" : "Agendar obra"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
