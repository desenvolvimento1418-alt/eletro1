import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { dateTimeBR } from "@/lib/format";
import { OCCURRENCE_KINDS, occurrenceMeta, stripClosureTag } from "@/lib/work-hub";

type Props = {
  occurrences: any[];
  defaultResponsible?: string | null;
  onSave: (v: { id?: string; kind: string; description: string; responsible?: string | null }) => void;
  onDelete: (id: string) => void;
};

/** Registro de acontecimentos da obra (alterações, pendências, imprevistos). */
export function OccurrencesTab({ occurrences, defaultResponsible, onSave, onDelete }: Props) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [kind, setKind] = useState<string>(OCCURRENCE_KINDS[0].value);
  const [description, setDescription] = useState("");
  const [responsible, setResponsible] = useState(defaultResponsible ?? "");

  const start = (occ?: any) => {
    setEditing(occ ?? null);
    setKind(occ?.kind ?? OCCURRENCE_KINDS[0].value);
    setDescription(occ?.description ?? "");
    setResponsible(occ?.responsible ?? defaultResponsible ?? "");
    setOpen(true);
  };

  const submit = () => {
    if (!description.trim()) return;
    onSave({ id: editing?.id, kind, description: description.trim(), responsible: responsible.trim() || null });
    setOpen(false);
  };

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
        <div>
          <CardTitle className="text-base">📝 Ocorrências</CardTitle>
          <CardDescription>Tudo que aconteceu durante a obra, com data, hora e responsável.</CardDescription>
        </div>
        <Button size="sm" onClick={() => start()}>
          <Plus className="h-4 w-4" /> Registrar
        </Button>
      </CardHeader>
      <CardContent className="space-y-2">
        {occurrences.length === 0 && (
          <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">Nenhuma ocorrência registrada.</p>
        )}
        {occurrences.map((o) => {
          const meta = occurrenceMeta(o.kind);
          return (
            <div key={o.id} className="flex flex-wrap items-start gap-3 rounded-md border p-3">
              <span className="text-lg leading-none">{meta.emoji}</span>
              <div className="min-w-[180px] flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className={meta.className}>{meta.label}</Badge>
                  <span className="text-xs text-muted-foreground">{dateTimeBR(o.occurred_at)}</span>
                  {o.responsible && <span className="text-xs text-muted-foreground">• {o.responsible}</span>}
                </div>
                <p className="whitespace-pre-wrap text-sm">{stripClosureTag(o.description)}</p>
              </div>
              <div className="flex gap-1">
                <Button size="icon" variant="ghost" onClick={() => start(o)}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button size="icon" variant="ghost" onClick={() => onDelete(o.id)}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </div>
          );
        })}
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Editar ocorrência" : "Nova ocorrência"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Tipo</Label>
              <Select value={kind} onValueChange={setKind}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {OCCURRENCE_KINDS.map((k) => (
                    <SelectItem key={k.value} value={k.value}>
                      {k.emoji} {k.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Descrição</Label>
              <Textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Responsável</Label>
              <Input value={responsible} onChange={(e) => setResponsible(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={submit}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
